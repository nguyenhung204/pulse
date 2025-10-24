import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { MomentService } from '../services/MomentService';

interface LatestMoment {
  id: string;
  sender_id: string;
  mood: string;
  imageUrl: string;
  created_at: string;
}

export const useMomentReceiver = (userId: string | undefined) => {
  const [latestMoment, setLatestMoment] = useState<LatestMoment | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) {
      setLoading(false);
      return;
    }

    // Load latest moment from storage first
    loadLatestMomentFromStorage();

    // Then fetch from server
    fetchLatestMoment();

    // Subscribe to real-time updates
    const subscription = supabase
      .channel('moments')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'moments',
          filter: `receiver_id=eq.${userId}`,
        },
        async (payload) => {
          console.log('New moment received:', payload);
          
          if (payload.new) {
            const momentData = payload.new as any;
            const imageUrl = await MomentService.getMomentImageUrl(momentData.image_path);
            
            const newMoment: LatestMoment = {
              id: momentData.id,
              sender_id: momentData.sender_id,
              mood: momentData.mood,
              imageUrl: imageUrl || '',
              created_at: momentData.created_at,
            };
            
            setLatestMoment(newMoment);
            await saveLatestMomentToStorage(newMoment);
          }
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [userId]);

  const loadLatestMomentFromStorage = async () => {
    try {
      const stored = await AsyncStorage.getItem('latestMoment');
      if (stored) {
        const moment = JSON.parse(stored) as LatestMoment;
        setLatestMoment(moment);
      }
    } catch (error) {
      console.error('Error loading moment from storage:', error);
    }
  };

  const saveLatestMomentToStorage = async (moment: LatestMoment) => {
    try {
      await AsyncStorage.setItem('latestMoment', JSON.stringify(moment));
    } catch (error) {
      console.error('Error saving moment to storage:', error);
    }
  };

  const fetchLatestMoment = async () => {
    try {
      const moment = await MomentService.getLatestReceivedMoment(userId!);
      if (moment) {
        const latestMoment: LatestMoment = {
          id: moment.id,
          sender_id: moment.sender_id,
          mood: moment.mood,
          imageUrl: moment.imageUrl || '',
          created_at: moment.created_at,
        };
        setLatestMoment(latestMoment);
        await saveLatestMomentToStorage(latestMoment);
      }
    } catch (error) {
      console.error('Error fetching latest moment:', error);
    } finally {
      setLoading(false);
    }
  };

  return { latestMoment, loading, refreshMoments: fetchLatestMoment };
};