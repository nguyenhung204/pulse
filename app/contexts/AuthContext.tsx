import { Session, User } from '@supabase/supabase-js';
import * as WebBrowser from 'expo-web-browser';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { supabase } from '../lib/supabase';
import { Connection, Profile } from '../types/database';

WebBrowser.maybeCompleteAuthSession();

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  activeConnection: Connection | null;
  session: Session | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signUp: (email: string, password: string) => Promise<{ error: any }>;
  signInWithGoogle: (idToken: string) => Promise<{ error: any }>;
  signInWithProvider: (provider: 'google') => Promise<{ error: any }>;
  signOut: () => Promise<void>;
  refreshConnection: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [activeConnection, setActiveConnection] = useState<Connection | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        loadProfile(session.user.id);
      } else {
        setLoading(false);
      }
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        
        if (session?.user) {
          await loadProfile(session.user.id);
        } else {
          setProfile(null);
          setActiveConnection(null);
          setLoading(false);
        }
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  const loadProfile = async (userId: string) => {
    try {
      console.log('Loading profile for userId:', userId);
      
      // Load or create profile
      const { data: existingProfile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      console.log('Existing profile:', existingProfile);
      console.log('Profile error:', profileError);

      if (existingProfile) {
        setProfile(existingProfile);
      } else {
        // Create profile if it doesn't exist
        // Get user email from the auth session
        const { data: authData } = await supabase.auth.getUser();
        const userEmail = authData.user?.email;
        console.log('Creating new profile for user email:', userEmail);
        
        if (userEmail) {
          const normalizedEmail = userEmail.trim().toLowerCase();
          console.log('Creating profile with email:', normalizedEmail);
          
          const { data: newProfile, error: insertError } = await supabase
            .from('profiles')
            .insert({
              id: userId,
              email: normalizedEmail,
            } as any)
            .select()
            .single();
          
          console.log('Profile creation result:', newProfile, insertError);
          
          if (newProfile) {
            setProfile(newProfile);
          } else {
            console.error('Failed to create profile:', insertError);
          }
        } else {
          console.error('No email found for user');
        }
      }

      // Load active connection
      await loadActiveConnection(userId);
    } catch (error) {
      console.error('Error loading profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadActiveConnection = async (userId: string) => {
    try {
      const { data: connection } = await supabase
        .from('connections')
        .select('*')
        .or(`user1_id.eq.${userId},user2_id.eq.${userId}`)
        .eq('status', 'active')
        .single();

      setActiveConnection(connection);
    } catch (error) {
      // No active connection found, which is fine
      setActiveConnection(null);
    }
  };

  const refreshConnection = async () => {
    if (user) {
      await loadActiveConnection(user.id);
    }
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { error };
  };

  const signUp = async (email: string, password: string) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
    });
    return { error };
  };

  const signInWithGoogle = async (idToken: string) => {
    const { error } = await supabase.auth.signInWithIdToken({
      provider: 'google',
      token: idToken,
    });
    return { error };
  };

  const signInWithProvider = async (provider: 'google') => {
    try {
      // Sử dụng deep link scheme có sẵn từ app.json
      const redirectTo = 'editimage://auth';

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: provider,
        options: {
          redirectTo,
          skipBrowserRedirect: Platform.OS !== 'web',
        },
      });
      
      if (error) {
        return { error };
      }

      // Chỉ xử lý OAuth flow trên mobile
      if (Platform.OS !== 'web' && data.url) {
        const result = await WebBrowser.openAuthSessionAsync(
          data.url,
          redirectTo
        );

        if (result.type === 'success' && result.url) {
          // Parse URL để lấy tokens
          const url = new URL(result.url);
          const params = new URLSearchParams(url.hash.substring(1));
          
          const accessToken = params.get('access_token');
          const refreshToken = params.get('refresh_token');

          if (accessToken) {
            const { error: sessionError } = await supabase.auth.setSession({
              access_token: accessToken,
              refresh_token: refreshToken || '',
            });
            return { error: sessionError };
          }
        }
      }

      return { error: null };
    } catch (error) {
      console.error('Google auth error:', error);
      return { error };
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  const value = {
    user,
    profile,
    activeConnection,
    session,
    loading,
    signIn,
    signUp,
    signInWithGoogle,
    signInWithProvider,
    signOut,
    refreshConnection,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};