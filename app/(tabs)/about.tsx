import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';

export default function AboutScreen() {
  const { user, profile, activeConnection, signOut, refreshConnection } = useAuth();
  const [friendEmail, setFriendEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [pendingConnections, setPendingConnections] = useState<any[]>([]);

  useEffect(() => {
    if (user) {
      loadPendingConnections();
    }
  }, [user]);

  const loadPendingConnections = async () => {
    if (!user) return;
    
    try {
      const { data: pending } = await supabase
        .from('connections')
        .select(`
          *,
          sender:profiles!connections_user1_id_fkey(email),
          receiver:profiles!connections_user2_id_fkey(email)
        `)
        .eq('status', 'pending')
        .eq('user2_id', user.id); // Requests sent TO this user
      
      console.log('Pending connections:', pending);
      setPendingConnections(pending || []);
    } catch (error) {
      console.error('Error loading pending connections:', error);
    }
  };

  const handleApproveConnection = async (connectionId: string) => {
    setLoading(true);
    try {
      // Delete and recreate with active status
      const { error: deleteError } = await supabase
        .from('connections')
        .delete()
        .eq('id', connectionId);

      if (deleteError) {
        Alert.alert('Error', 'Failed to approve connection');
        return;
      }

      // Get the connection details first
      const pendingConn = pendingConnections.find(c => c.id === connectionId);
      if (!pendingConn) {
        Alert.alert('Error', 'Connection not found');
        return;
      }

      // Create new active connection
      const { error: createError } = await supabase
        .from('connections')
        .insert([{
          user1_id: pendingConn.user1_id,
          user2_id: pendingConn.user2_id,
          status: 'active',
        }] as any);

      if (createError) {
        Alert.alert('Error', 'Failed to approve connection');
        return;
      }

      Alert.alert('Success', 'Connection approved!');
      await loadPendingConnections();
      await refreshConnection();
    } catch (error) {
      Alert.alert('Error', 'Failed to approve connection');
    } finally {
      setLoading(false);
    }
  };

  const handleRejectConnection = async (connectionId: string) => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from('connections')
        .delete()
        .eq('id', connectionId);

      if (error) {
        Alert.alert('Error', 'Failed to reject connection');
      } else {
        Alert.alert('Success', 'Connection rejected');
        await loadPendingConnections();
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to reject connection');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateProfile = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const normalizedEmail = user.email?.trim().toLowerCase();
      console.log('Force creating profile with email:', normalizedEmail);
      
      const { data: newProfile, error } = await supabase
        .from('profiles')
        .insert({
          id: user.id,
          email: normalizedEmail,
        } as any)
        .select()
        .single();
      
      console.log('Force profile creation result:', newProfile, error);
      
      if (error) {
        Alert.alert('Error', `Failed to create profile: ${error.message}`);
      } else {
        Alert.alert('Success', 'Profile created successfully!');
        await refreshConnection();
      }
    } catch (error) {
      console.error('Force profile creation error:', error);
      Alert.alert('Error', 'Failed to create profile');
    } finally {
      setLoading(false);
    }
  };

  const handleCheckProfiles = async () => {
    try {
      const { data: allProfiles, error } = await supabase
        .from('profiles')
        .select('*');
      
      console.log('All profiles in database:', allProfiles);
      console.log('Profiles query error:', error);
      
      Alert.alert('Debug', `Found ${allProfiles?.length || 0} profiles in database. Check console for details.`);
    } catch (error) {
      console.error('Error checking profiles:', error);
    }
  };

  const handleSendConnectionRequest = async () => {
    if (!friendEmail.trim()) {
      Alert.alert('Error', 'Please enter your friend\'s email');
      return;
    }

    if (friendEmail.trim().toLowerCase() === user?.email?.toLowerCase()) {
      Alert.alert('Error', 'You cannot connect to yourself');
      return;
    }

    setLoading(true);
    try {
      // Find friend by email
      const { data: friendProfile, error: friendError } = await supabase
        .from('profiles')
        .select('*')
        .eq('email', friendEmail.trim().toLowerCase())
        .single();

      console.log('Searching for email:', friendEmail.trim().toLowerCase());
      console.log('Friend profile result:', friendProfile);
      console.log('Friend error:', friendError);

      if (friendError || !friendProfile) {
        // Let's also check what profiles exist
        const { data: allProfiles } = await supabase
          .from('profiles')
          .select('email')
          .limit(10);
        
        console.log('Available profiles:', allProfiles);
        
        Alert.alert('Error', `Friend not found. Make sure they have signed up.\n\nSearched for: ${friendEmail.trim().toLowerCase()}`);
        return;
      }

      // Check if connection already exists
      const { data: existingConnection, error: connectionError } = await supabase
        .from('connections')
        .select('*')
        .or(`and(user1_id.eq.${user!.id},user2_id.eq.${(friendProfile as any).id}),and(user1_id.eq.${(friendProfile as any).id},user2_id.eq.${user!.id})`)
        .single();

      console.log('Checking existing connection between:', user!.id, 'and', (friendProfile as any).id);
      console.log('Existing connection:', existingConnection);
      console.log('Connection error:', connectionError);

      if (existingConnection) {
        Alert.alert('Info', 'Connection request already exists or you are already connected.');
        return;
      }

      // Create connection request
      console.log('Creating new connection...');
      const { data: newConnection, error } = await supabase
        .from('connections')
        .insert([{
          user1_id: user!.id,
          user2_id: (friendProfile as any).id,
          status: 'pending', // Changed back to 'pending' for approval flow
        }] as any)
        .select()
        .single();

      console.log('Connection creation result:', newConnection);
      console.log('Connection creation error:', error);

      if (error) {
        Alert.alert('Error', `Failed to send connection request: ${error.message}`);
        return;
      }

      Alert.alert('Success', 'Connected successfully!');
      setFriendEmail('');
      await refreshConnection();
    } catch (error) {
      Alert.alert('Error', 'Failed to send connection request');
    } finally {
      setLoading(false);
    }
  };

  const handleDisconnect = async () => {
    if (!activeConnection) return;

    Alert.alert(
      'Disconnect',
      'Are you sure you want to disconnect? This will remove your connection and you won\'t be able to send or receive moments.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Disconnect',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            try {
              const { error } = await supabase
                .from('connections')
                .delete()
                .eq('id', activeConnection.id);

              if (error) {
                Alert.alert('Error', 'Failed to disconnect');
              } else {
                Alert.alert('Success', 'Disconnected successfully');
                await refreshConnection();
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to disconnect');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleSignOut = async () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: signOut,
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Profile</Text>
        <Text style={styles.email}>{profile?.email || 'No profile found'}</Text>
        
        {!profile && (
          <TouchableOpacity
            style={[styles.connectButton, { marginTop: 10, backgroundColor: '#FF9500' }]}
            onPress={handleCreateProfile}
            disabled={loading}
          >
            <Text style={styles.connectButtonText}>Create Profile</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Connection</Text>
        
        {/* Pending connection requests */}
        {pendingConnections.length > 0 && (
          <View style={[styles.connectionCard, { marginBottom: 15 }]}>
            <Text style={styles.pendingTitle}>Pending Requests</Text>
            {pendingConnections.map((conn) => (
              <View key={conn.id} style={styles.pendingItem}>
                <Text style={styles.pendingText}>
                  {(conn as any).sender?.email} wants to connect
                </Text>
                <View style={styles.pendingActions}>
                  <TouchableOpacity
                    style={styles.approveButton}
                    onPress={() => handleApproveConnection(conn.id)}
                    disabled={loading}
                  >
                    <Text style={styles.approveButtonText}>Accept</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.rejectButton}
                    onPress={() => handleRejectConnection(conn.id)}
                    disabled={loading}
                  >
                    <Text style={styles.rejectButtonText}>Reject</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}
        
        {activeConnection ? (
          <View style={styles.connectionCard}>
            <View style={styles.connectionInfo}>
              <Ionicons name="person-circle" size={40} color="#007AFF" />
              <View style={styles.connectionDetails}>
                <Text style={styles.connectionStatus}>Connected</Text>
                <Text style={styles.connectionText}>
                  You can send and receive moments
                </Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.disconnectButton}
              onPress={handleDisconnect}
              disabled={loading}
            >
              <Text style={styles.disconnectButtonText}>Disconnect</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.connectionCard}>
            <Text style={styles.noConnectionText}>
              Connect with a friend to start sharing moments
            </Text>
            
            <View style={styles.inputContainer}>
              <TextInput
                style={styles.input}
                placeholder="Friend's email"
                value={friendEmail}
                onChangeText={setFriendEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                placeholderTextColor="#999"
              />
            </View>
            
            <TouchableOpacity
              style={[styles.connectButton, loading && styles.disabledButton]}
              onPress={handleSendConnectionRequest}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.connectButtonText}>Send Connection Request</Text>
              )}
            </TouchableOpacity>
          </View>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Settings</Text>
        
        <TouchableOpacity style={styles.settingItem} onPress={handleSignOut}>
          <Ionicons name="log-out-outline" size={24} color="#FF3B30" />
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={[styles.settingItem, { marginTop: 10 }]} onPress={handleCheckProfiles}>
          <Ionicons name="bug-outline" size={24} color="#007AFF" />
          <Text style={[styles.signOutText, { color: '#007AFF' }]}>Debug: Check All Profiles</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Pulse v1.0</Text>
        <Text style={styles.footerSubtext}>Share moments privately with your best friend</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#25292e',
  },
  header: {
    padding: 20,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#444',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  email: {
    fontSize: 16,
    color: '#999',
  },
  section: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 15,
  },
  connectionCard: {
    backgroundColor: '#333',
    borderRadius: 12,
    padding: 20,
  },
  connectionInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  connectionDetails: {
    marginLeft: 12,
    flex: 1,
  },
  connectionStatus: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4CAF50',
    marginBottom: 4,
  },
  connectionText: {
    fontSize: 14,
    color: '#999',
  },
  noConnectionText: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 22,
  },
  inputContainer: {
    backgroundColor: '#444',
    borderRadius: 8,
    paddingHorizontal: 15,
    height: 45,
    justifyContent: 'center',
    marginBottom: 15,
  },
  input: {
    color: '#fff',
    fontSize: 16,
  },
  connectButton: {
    backgroundColor: '#007AFF',
    borderRadius: 8,
    height: 45,
    justifyContent: 'center',
    alignItems: 'center',
  },
  connectButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  disconnectButton: {
    backgroundColor: '#FF3B30',
    borderRadius: 8,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  disconnectButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  disabledButton: {
    opacity: 0.6,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#333',
    borderRadius: 12,
    padding: 15,
  },
  signOutText: {
    marginLeft: 12,
    fontSize: 16,
    color: '#FF3B30',
    fontWeight: '500',
  },
  footer: {
    padding: 20,
    alignItems: 'center',
    marginTop: 20,
  },
  footerText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 4,
  },
  footerSubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
  pendingTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FF9500',
    marginBottom: 12,
  },
  pendingItem: {
    backgroundColor: '#444',
    borderRadius: 8,
    padding: 15,
    marginBottom: 10,
  },
  pendingText: {
    fontSize: 14,
    color: '#fff',
    marginBottom: 12,
  },
  pendingActions: {
    flexDirection: 'row',
    gap: 10,
  },
  approveButton: {
    backgroundColor: '#4CAF50',
    borderRadius: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    flex: 1,
  },
  approveButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  rejectButton: {
    backgroundColor: '#FF3B30',
    borderRadius: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    flex: 1,
  },
  rejectButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
});
