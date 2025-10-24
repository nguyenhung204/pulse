import { Alert } from 'react-native';
import { supabase } from '../lib/supabase';

export class DebugHelper {
  static async testSupabaseConnection() {
    try {
      const { data, error } = await supabase.auth.getSession();
      
      if (error) {
        Alert.alert('Supabase Error', error.message);
        return false;
      }
      
      console.log('Supabase connection successful');
      console.log('Current session:', data.session?.user?.email || 'No user');
      
      return true;
    } catch (error) {
      console.error('Supabase connection failed:', error);
      Alert.alert(
        'Configuration Error',
        'Please check your Supabase configuration in app/lib/supabase.ts'
      );
      return false;
    }
  }
  
  static async testStorageConnection() {
    try {
      const { data, error } = await supabase.storage
        .from('moments')
        .list('', { limit: 1 });
      
      if (error) {
        console.error('Storage error:', error);
        Alert.alert('Storage Error', 'Moments bucket not configured properly');
        return false;
      }
      
      console.log('Storage connection successful');
      return true;
    } catch (error) {
      console.error('Storage connection failed:', error);
      return false;
    }
  }
  
  static logEnvironmentInfo() {
    console.log('=== Pulse App Debug Info ===');
    console.log('Supabase client initialized successfully');
    console.log('Check your configuration in app/lib/supabase.ts');
    console.log('============================');
  }
}