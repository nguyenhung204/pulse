import domtoimage from 'dom-to-image';
import * as Haptics from 'expo-haptics';
import * as MediaLibrary from 'expo-media-library';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, Platform, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { captureRef } from 'react-native-view-shot';
import Button from '../components/Button';
import CircleButton from '../components/CircleButton';
import EmojiList from '../components/EmojiList';
import EmojiPicker from '../components/EmojiPicker';
import EmojiSticker, { EmojiStickerRef } from '../components/EmojiSticker';
import EmptyMomentState from '../components/EmptyMomentState';
import IconButton from '../components/IconButton';
import CameraImagePicker from '../components/ML/CameraImagePicker';
import FrameSelector from '../components/ML/FrameSelector';
import ImageViewerAdvanced from '../components/ML/ImageViewerAdvanced';
import MLKitFaceDetector from '../components/ML/MLKitFaceDetector';
import MomentSender from '../components/MomentSender';
import ReceivedMoment from '../components/ReceivedMoment';
import { useAuth } from '../contexts/AuthContext';
import { useMomentReceiver } from '../hooks/useMomentReceiver';
import { type Frame } from '../utils/FrameStorage';

const PlaceholderImage = require('@/assets/images/background-image.png');

export default function Index() {
  const { user, activeConnection } = useAuth();
  const { latestMoment, loading: momentLoading } = useMomentReceiver(user?.id);
  const [selectedImage, setSelectedImage] = useState<string | undefined>(undefined);
  const [showAppOptions, setShowAppOptions] = useState<boolean>(false);
  const [isModalVisible, setIsModalVisible] = useState<boolean>(false);
  const [isFrameModalVisible, setIsFrameModalVisible] = useState<boolean>(false);
  const [isCameraPickerVisible, setIsCameraPickerVisible] = useState<boolean>(false);
  const [isMomentSenderVisible, setIsMomentSenderVisible] = useState<boolean>(false);
  const [pickedEmoji, setPickedEmoji] = useState<string | undefined>(undefined);
  const [selectedFrame, setSelectedFrame] = useState<Frame | null>(null);
  const [faceDetectedImage, setFaceDetectedImage] = useState<string | undefined>(undefined);
  const [faceDetectedData, setFaceDetectedData] = useState<any>(null);
  const [useFaceDetection, setUseFaceDetection] = useState<boolean>(true);
  const [permissionResponse, requestPermission] = MediaLibrary.usePermissions();

  const imageRef = useRef<View>(null);
  const stickerRef = useRef<EmojiStickerRef>(null);

  useEffect(() => {
    if (!permissionResponse?.granted) {
      requestPermission();
    }
  }, []);

  const pickImageAsync = async () => {
    setIsCameraPickerVisible(true);
  };

  const handleImageSelected = (uri: string) => {
    setSelectedImage(uri);
    setShowAppOptions(true);
    setUseFaceDetection(true);
  };

  const handleFaceDetected = (adjustedImageUri: string, faceData?: any) => {
    setFaceDetectedImage(adjustedImageUri);
    setFaceDetectedData(faceData);
  };

  const onReset = () => {
    setShowAppOptions(false);
    setSelectedImage(undefined);
    setFaceDetectedImage(undefined);
    setSelectedFrame(null);
    setPickedEmoji(undefined);
  };

  const onAddSticker = () => {
    setIsModalVisible(true);
  };

  const onAddFrame = () => {
    setIsFrameModalVisible(true);
  };

  const onModalClose = () => {
    setIsModalVisible(false);
  };

  const onFrameModalClose = () => {
    setIsFrameModalVisible(false);
  };

  const onFrameSelect = (frame: Frame | null) => {
    setSelectedFrame(frame);
  };

  const onDeleteEmoji = () => {
    Alert.alert(
      'Xóa emoji',
      'Bạn có muốn xóa emoji này không?',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            setPickedEmoji(undefined);
          }
        }
      ]
    );
  };

  const onSaveImageAsync = async () => {
    if (Platform.OS !== 'web') {
      try {
        const localUri = await captureRef(imageRef, {
          height: 440,
          quality: 1,
        });

        await MediaLibrary.saveToLibraryAsync(localUri);
        if (localUri) {
          alert('Saved!');
        }
      } catch (e) {
        console.log(e);
      }
    } else {
      try {
        if (imageRef.current) {
          const dataUrl = await domtoimage.toJpeg(imageRef.current as any, {
            quality: 0.95,
            width: 320,
            height: 440,
          });

          let link = document.createElement('a');
          link.download = 'sticker-smash.jpeg';
          link.href = dataUrl;
          link.click();
        }
      } catch (e) {
        console.log(e);
      }
    }
  };

  const onSendMoment = () => {
    if (!activeConnection) {
      Alert.alert(
        'No Connection',
        'You need to connect with a friend before sending moments.',
        [{ text: 'OK' }]
      );
      return;
    }
    setIsMomentSenderVisible(true);
  };

  const onMomentSent = () => {
    // Reset the editor after successful send
    onReset();
  };

  return (
    <GestureHandlerRootView style={styles.container}>
      {/* Show received moment when not editing and there's a latest moment */}
      {!selectedImage && !showAppOptions && latestMoment ? (
        <ReceivedMoment 
          moment={latestMoment} 
          onOpenCamera={pickImageAsync}
        />
      ) : !selectedImage && !showAppOptions ? (
        <EmptyMomentState
          hasConnection={!!activeConnection}
          onOpenCamera={pickImageAsync}
          onOpenSettings={() => router.push('/about')}
        />
      ) : (
        <>
          <View style={styles.imageContainer}>
            <View ref={imageRef} collapsable={false}>
              {useFaceDetection && selectedImage ? (
                <MLKitFaceDetector
                  imageUri={selectedImage}
                  frameUri={selectedFrame?.uri}
                  onFaceDetected={handleFaceDetected}
                  autoCenter={true}
                />
              ) : (
                <ImageViewerAdvanced
                  imgSource={PlaceholderImage}
                  selectedImage={faceDetectedImage || selectedImage}
                  frameUri={selectedFrame?.uri}
                  editable={showAppOptions}
                  allowFrameDrag={true}
                />
              )}
              {pickedEmoji && (
                <EmojiSticker 
                  ref={stickerRef}
                  emoji={pickedEmoji}
                  size={50}
                  onDelete={onDeleteEmoji}
                />
              )}
            </View>
          </View>
          
          <View style={styles.controlsContainer}>
            {showAppOptions ? (
              <View style={styles.optionsContainer}>
                <View style={styles.optionsRow}>
                  <IconButton icon="refresh" label="Reset" onPress={onReset} />
                  <IconButton icon="crop" label="Frame" onPress={onAddFrame} />
                  <CircleButton onPress={onAddSticker} />
                  {pickedEmoji && (
                    <IconButton icon="delete" label="Delete" onPress={onDeleteEmoji} />
                  )}
                  {activeConnection ? (
                    <IconButton icon="send" label="Send" onPress={onSendMoment} />
                  ) : (
                    <IconButton icon="save-alt" label="Save" onPress={onSaveImageAsync} />
                  )}
                </View>
              </View>
            ) : (
              <View style={styles.footerContainer}>
                <Button theme="primary" label="Take Photo" onPress={pickImageAsync} />
                <Button label="Use this photo" onPress={() => setShowAppOptions(true)} />
              </View>
            )}
          </View>
        </>
      )}
      
      <EmojiPicker isVisible={isModalVisible} onClose={onModalClose}>
        <EmojiList onSelect={setPickedEmoji} onCloseModal={onModalClose} />
      </EmojiPicker>
      
      <FrameSelector
        isVisible={isFrameModalVisible}
        onClose={onFrameModalClose}
        onFrameSelect={onFrameSelect}
        selectedFrame={selectedFrame}
      />
      
      <CameraImagePicker
        isVisible={isCameraPickerVisible}
        onClose={() => setIsCameraPickerVisible(false)}
        onImageSelected={handleImageSelected}
      />

      <MomentSender
        isVisible={isMomentSenderVisible}
        onClose={() => setIsMomentSenderVisible(false)}
        capturedImageRef={imageRef}
        onSuccess={onMomentSent}
      />
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#25292e',
    alignItems: 'center',
  },
  imageContainer: {
    flex: 1,
    paddingTop: 40,
    paddingBottom: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  controlsContainer: {
    minHeight: 120,
    maxHeight: 150,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 10,
    paddingHorizontal: 10,
    width: '100%',
  },
  stickerContainer: {
    position: 'absolute',
    top: 100,
    left: 100,
  },
  footerContainer: {
    alignItems: 'center',
    gap: 5,
    width: '100%',
    paddingHorizontal: 10,
  },
  optionsContainer: {
    alignItems: 'center',
    width: '100%',
  },
  optionsRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'center',
    flexWrap: 'wrap',
  },
});
