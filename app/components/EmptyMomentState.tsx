import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

type Props = {
  hasConnection: boolean;
  onOpenCamera: () => void;
  onOpenSettings: () => void;
};

export default function EmptyMomentState({ hasConnection, onOpenCamera, onOpenSettings }: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Ionicons 
          name={hasConnection ? "camera-outline" : "person-add-outline"} 
          size={80} 
          color="#666" 
          style={styles.icon}
        />
        
        <Text style={styles.title}>
          {hasConnection ? "No moments yet" : "Connect with a friend"}
        </Text>
        
        <Text style={styles.subtitle}>
          {hasConnection 
            ? "Take your first photo to share a moment!"
            : "Add a friend to start sharing private moments together"
          }
        </Text>

        <TouchableOpacity
          style={[styles.button, !hasConnection && styles.secondaryButton]}
          onPress={hasConnection ? onOpenCamera : onOpenSettings}
          activeOpacity={0.8}
        >
          <Ionicons 
            name={hasConnection ? "camera" : "person-add"} 
            size={20} 
            color={hasConnection ? "#fff" : "#007AFF"} 
            style={styles.buttonIcon}
          />
          <Text style={[styles.buttonText, !hasConnection && styles.secondaryButtonText]}>
            {hasConnection ? "Take Photo" : "Connect Friend"}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#25292e',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  content: {
    alignItems: 'center',
    maxWidth: 300,
  },
  icon: {
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
  },
  button: {
    backgroundColor: '#007AFF',
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: '#007AFF',
  },
  buttonIcon: {
    marginRight: 8,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButtonText: {
    color: '#007AFF',
  },
});