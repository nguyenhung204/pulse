import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MOOD_OPTIONS } from '../types/moment';

interface LatestMoment {
  id: string;
  sender_id: string;
  mood: string;
  imageUrl: string;
  created_at: string;
}

type Props = {
  moment: LatestMoment;
  onOpenCamera: () => void;
};

export default function ReceivedMoment({ moment, onOpenCamera }: Props) {
  const moodOption = MOOD_OPTIONS.find(m => m.type === moment.mood);
  const timeAgo = getTimeAgo(moment.created_at);

  return (
    <View style={styles.container}>
      <View style={styles.imageContainer}>
        <Image 
          source={{ uri: moment.imageUrl }} 
          style={styles.momentImage}
          contentFit="cover"
        />
        
        {/* Mood overlay */}
        <View style={styles.moodOverlay}>
          <Text style={styles.moodEmoji}>{moodOption?.emoji || '😊'}</Text>
          <Text style={styles.moodLabel}>{moodOption?.label || moment.mood}</Text>
        </View>

        {/* Time stamp */}
        <View style={styles.timeOverlay}>
          <Text style={styles.timeText}>{timeAgo}</Text>
        </View>

        {/* Camera button */}
        <TouchableOpacity 
          style={styles.cameraButton}
          onPress={onOpenCamera}
          activeOpacity={0.8}
        >
          <Ionicons name="camera" size={24} color="#fff" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

function getTimeAgo(timestamp: string): string {
  const now = new Date();
  const time = new Date(timestamp);
  const diffInSeconds = Math.floor((now.getTime() - time.getTime()) / 1000);

  if (diffInSeconds < 60) {
    return 'Just now';
  } else if (diffInSeconds < 3600) {
    const minutes = Math.floor(diffInSeconds / 60);
    return `${minutes}m ago`;
  } else if (diffInSeconds < 86400) {
    const hours = Math.floor(diffInSeconds / 3600);
    return `${hours}h ago`;
  } else {
    const days = Math.floor(diffInSeconds / 86400);
    return `${days}d ago`;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#25292e',
  },
  imageContainer: {
    width: 320,
    height: 440,
    borderRadius: 18,
    overflow: 'hidden',
    position: 'relative',
  },
  momentImage: {
    width: '100%',
    height: '100%',
  },
  moodOverlay: {
    position: 'absolute',
    top: 15,
    left: 15,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  moodEmoji: {
    fontSize: 20,
    marginRight: 6,
  },
  moodLabel: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  timeOverlay: {
    position: 'absolute',
    top: 15,
    right: 15,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: 15,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  timeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
  cameraButton: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    backgroundColor: 'rgba(0, 122, 255, 0.9)',
    borderRadius: 25,
    width: 50,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
});