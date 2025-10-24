import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Modal,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { useAuth } from '../contexts/AuthContext';
import { MomentService } from '../services/MomentService';
import { MOOD_OPTIONS, type MoodType } from '../types/moment';
import MoodSelector from './MoodSelector';

type Props = {
  isVisible: boolean;
  onClose: () => void;
  capturedImageRef: React.RefObject<View | null>;
  capturedImageUri?: string;
  onSuccess: () => void;
};

export default function MomentSender({
  isVisible,
  onClose,
  capturedImageRef,
  capturedImageUri,
  onSuccess,
}: Props) {
  const { user, activeConnection } = useAuth();
  const [selectedMood, setSelectedMood] = useState<MoodType>('happy');
  const [isMoodSelectorVisible, setIsMoodSelectorVisible] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const selectedMoodOption = MOOD_OPTIONS.find(m => m.type === selectedMood);

  const handleSendMoment = async () => {
    if (!user || !activeConnection) {
      Alert.alert('Error', 'No active connection found');
      return;
    }

    setIsSending(true);
    
    try {
      let imageUri = capturedImageUri;
      
      // If no pre-captured image, capture from ref
      if (!imageUri && capturedImageRef.current) {
        imageUri = await captureRef(capturedImageRef, {
          height: 440,
          quality: 0.8,
        });
      }

      if (!imageUri) {
        throw new Error('Failed to capture image');
      }

      // Determine receiver ID (the other user in the connection)
      const receiverId = activeConnection.user1_id === user.id 
        ? activeConnection.user2_id 
        : activeConnection.user1_id;

      const result = await MomentService.sendMoment({
        imageUri,
        mood: selectedMood,
        senderId: user.id,
        receiverId,
      });

      if (result.success) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert(
          'Moment Sent! 🎉',
          `Your ${selectedMoodOption?.emoji} moment has been sent to your friend!`,
          [
            {
              text: 'Great!',
              onPress: () => {
                onSuccess();
                onClose();
              },
            },
          ]
        );
      } else {
        throw new Error(result.error || 'Failed to send moment');
      }
    } catch (error) {
      console.error('Error sending moment:', error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert(
        'Failed to Send',
        'Something went wrong while sending your moment. Please try again.',
        [{ text: 'OK' }]
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleClose = () => {
    if (!isSending) {
      onClose();
    }
  };

  if (!activeConnection) {
    return (
      <Modal visible={isVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.noConnectionContainer}>
            <Ionicons name="person-add-outline" size={64} color="#666" />
            <Text style={styles.noConnectionTitle}>No Connection</Text>
            <Text style={styles.noConnectionText}>
              You need to connect with a friend before sending moments.
            </Text>
            <TouchableOpacity style={styles.closeButton} onPress={onClose}>
              <Text style={styles.closeButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal visible={isVisible} animationType="slide" transparent={true}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          <View style={styles.header}>
            <TouchableOpacity onPress={handleClose} disabled={isSending}>
              <Text style={[styles.cancelText, isSending && styles.disabledText]}>
                Cancel
              </Text>
            </TouchableOpacity>
            <Text style={styles.title}>Send Moment</Text>
            <TouchableOpacity 
              onPress={handleSendMoment} 
              disabled={isSending}
              style={[styles.sendButton, isSending && styles.disabledButton]}
            >
              {isSending ? (
                <ActivityIndicator size="small" color="#007AFF" />
              ) : (
                <Text style={[styles.sendText, isSending && styles.disabledText]}>
                  Send
                </Text>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.content}>
            <Text style={styles.sectionTitle}>How are you feeling?</Text>
            
            <TouchableOpacity
              style={styles.moodButton}
              onPress={() => setIsMoodSelectorVisible(true)}
              disabled={isSending}
            >
              <Text style={styles.moodEmoji}>{selectedMoodOption?.emoji}</Text>
              <Text style={styles.moodLabel}>{selectedMoodOption?.label}</Text>
              <Ionicons name="chevron-forward" size={20} color="#666" />
            </TouchableOpacity>

            <Text style={styles.helpText}>
              Your moment will be sent with face detection and your selected frame.
            </Text>
          </View>
        </View>
      </View>

      <MoodSelector
        isVisible={isMoodSelectorVisible}
        selectedMood={selectedMood}
        onMoodSelect={setSelectedMood}
        onClose={() => setIsMoodSelectorVisible(false)}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    minHeight: '50%',
    maxHeight: '80%',
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 34, // Safe area padding
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  cancelText: {
    fontSize: 16,
    color: '#007AFF',
  },
  sendButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
  },
  sendText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#007AFF',
  },
  disabledButton: {
    opacity: 0.5,
  },
  disabledText: {
    opacity: 0.5,
  },
  content: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 15,
  },
  moodButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    backgroundColor: '#f8f8f8',
    borderRadius: 12,
    marginBottom: 20,
  },
  moodEmoji: {
    fontSize: 24,
    marginRight: 12,
  },
  moodLabel: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  helpText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
  noConnectionContainer: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 30,
    marginHorizontal: 20,
    alignItems: 'center',
  },
  noConnectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
    marginTop: 15,
    marginBottom: 10,
  },
  noConnectionText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 20,
  },
  closeButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: '#007AFF',
    borderRadius: 8,
  },
  closeButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});