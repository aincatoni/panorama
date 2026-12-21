import { Platform } from 'react-native';
import { Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { AppError } from '../domain/errors';
import type { MediaPickOptions, MediaPort, PickedImage } from '../ports/media';
import type { PermissionStatusResult } from '../types/permissions';

function isIosSimulator(): boolean {
  if (Platform.OS !== 'ios') {
    return false;
  }
  try {
    const documentUri = Paths.document?.uri ?? '';
    const bundleUri = Paths.bundle?.uri ?? '';
    return (
      documentUri.includes('/CoreSimulator/') ||
      bundleUri.includes('/CoreSimulator/')
    );
  } catch {
    return false;
  }
}

function mapPermission(res: ImagePicker.PermissionResponse): PermissionStatusResult {
  return {
    granted: res.granted,
    canAskAgain: res.canAskAgain,
  };
}

function mapAsset(result: ImagePicker.ImagePickerResult): PickedImage | null {
  if (result.canceled || !result.assets || result.assets.length === 0) {
    return null;
  }
  const asset = result.assets[0];
  return {
    uri: asset.uri,
    width: asset.width,
    height: asset.height,
    mimeType: asset.mimeType ?? 'image/jpeg',
  };
}

export const expoImagePickerAdapter: MediaPort = {
  async getCameraPermission() {
    const res = await ImagePicker.getCameraPermissionsAsync();
    return mapPermission(res);
  },

  async requestCameraPermission() {
    const res = await ImagePicker.requestCameraPermissionsAsync();
    return mapPermission(res);
  },

  async getLibraryPermission() {
    const res = await ImagePicker.getMediaLibraryPermissionsAsync();
    return mapPermission(res);
  },

  async requestLibraryPermission() {
    const res = await ImagePicker.requestMediaLibraryPermissionsAsync();
    return mapPermission(res);
  },

  async launchCamera(options: MediaPickOptions) {
    if (isIosSimulator()) {
      throw new AppError('CAMERA_UNAVAILABLE');
    }
    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: options.quality,
      });
      return mapAsset(result);
    } catch (err) {
      throw new AppError('CAMERA_UNAVAILABLE', undefined, err);
    }
  },

  async launchLibrary(options: MediaPickOptions) {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: options.allowsEditing ?? true,
      aspect: options.aspect ?? [16, 9],
      quality: options.quality,
    });
    return mapAsset(result);
  },
};
