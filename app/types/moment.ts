export type MoodType = 'happy' | 'excited' | 'chill' | 'love' | 'silly' | 'tired';

export interface MoodOption {
  type: MoodType;
  emoji: string;
  label: string;
}

export const MOOD_OPTIONS: MoodOption[] = [
  { type: 'happy', emoji: '😊', label: 'Happy' },
  { type: 'excited', emoji: '🤩', label: 'Excited' },
  { type: 'chill', emoji: '😎', label: 'Chill' },
  { type: 'love', emoji: '😍', label: 'Love' },
  { type: 'silly', emoji: '🤪', label: 'Silly' },
  { type: 'tired', emoji: '😴', label: 'Tired' },
];

export interface CaptureSettings {
  selectedFrame: any;
  selectedMood: MoodType;
  faceDetected: boolean;
}