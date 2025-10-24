import { MOMENTS_BUCKET, supabase } from '../lib/supabase';
import { type MoodType } from '../types/moment';

// Helper function to convert blob to array buffer for React Native
const blobToArrayBuffer = (blob: Blob): Promise<ArrayBuffer> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = reject;
    reader.readAsArrayBuffer(blob);
  });
};

export interface MomentData {
  imageUri: string;
  mood: MoodType;
  senderId: string;
  receiverId: string;
}

export class MomentService {
  static async uploadMomentImage(imageUri: string): Promise<string | null> {
    try {
      console.log('Starting upload for image:', imageUri);
      
      // Use fetch to get the file as blob
      const response = await fetch(imageUri);
      if (!response.ok) {
        throw new Error(`Failed to fetch image: ${response.status}`);
      }
      
      const blob = await response.blob();
      console.log('Image blob size:', blob.size, 'type:', blob.type);
      
      // Convert blob to ArrayBuffer for React Native compatibility
      const arrayBuffer = await blobToArrayBuffer(blob);
      console.log('ArrayBuffer size:', arrayBuffer.byteLength);
      
      // Generate unique filename
      const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.jpg`;
      const filePath = `${fileName}`; // Remove 'moments/' prefix since bucket is already specific
      
      console.log('Uploading to path:', filePath);
      
      // Upload to Supabase Storage using ArrayBuffer
      const { data, error } = await supabase.storage
        .from(MOMENTS_BUCKET)
        .upload(filePath, arrayBuffer, {
          contentType: blob.type || 'image/jpeg',
          cacheControl: '3600',
          upsert: false
        });
      
      if (error) {
        console.error('Supabase storage error:', error);
        console.error('Error details:', JSON.stringify(error, null, 2));
        return null;
      }
      
      console.log('Upload successful:', data);
      return data.path;
    } catch (error) {
      console.error('Error uploading moment image:', error);
      return null;
    }
  }
  
  static async sendMoment(momentData: MomentData): Promise<{ success: boolean; error?: string }> {
    try {
      // Upload image first
      const imagePath = await this.uploadMomentImage(momentData.imageUri);
      
      if (!imagePath) {
        return { success: false, error: 'Failed to upload image' };
      }
      
      // Insert moment record
      const { error } = await supabase
        .from('moments')
        .insert([{
          sender_id: momentData.senderId,
          receiver_id: momentData.receiverId,
          image_path: imagePath,
          mood: momentData.mood,
        }] as any);
      
      if (error) {
        console.error('Error inserting moment:', error);
        return { success: false, error: error.message };
      }
      
      return { success: true };
    } catch (error) {
      console.error('Error sending moment:', error);
      return { success: false, error: 'Failed to send moment' };
    }
  }
  
  static async getMomentImageUrl(imagePath: string): Promise<string | null> {
    try {
      const { data } = supabase.storage
        .from(MOMENTS_BUCKET)
        .getPublicUrl(imagePath);
      
      return data.publicUrl;
    } catch (error) {
      console.error('Error getting moment image URL:', error);
      return null;
    }
  }
  
  static async getLatestReceivedMoment(userId: string) {
    try {
      const { data, error } = await supabase
        .from('moments')
        .select('*')
        .eq('receiver_id', userId)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();
      
      if (error || !data) {
        return null;
      }
      
      const imageUrl = await this.getMomentImageUrl((data as any).image_path);
      
      return {
        ...(data as any),
        imageUrl,
      };
    } catch (error) {
      console.error('Error getting latest moment:', error);
      return null;
    }
  }
}