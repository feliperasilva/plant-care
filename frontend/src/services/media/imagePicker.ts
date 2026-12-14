import {
  launchCameraAsync,
  launchImageLibraryAsync,
  requestCameraPermissionsAsync,
  requestMediaLibraryPermissionsAsync,
  type ImagePickerAsset,
} from 'expo-image-picker';
import { Platform } from 'react-native';

export interface PickImageResult {
  uri: string | null;
  permissionDenied: boolean;
  canceled: boolean;
}

function resolveAssetUri(asset: ImagePickerAsset | undefined): string | null {
  if (!asset?.uri) {
    return null;
  }

  if (Platform.OS === 'web' && asset.base64) {
    const mimeType = asset.mimeType || 'image/jpeg';
    return `data:${mimeType};base64,${asset.base64}`;
  }

  return asset.uri;
}

export async function pickImageFromCamera(
  aspect: [number, number] = [1, 1],
  allowsEditing = true
): Promise<PickImageResult> {
  const permission = await requestCameraPermissionsAsync();
  if (!permission.granted) {
    return { uri: null, permissionDenied: true, canceled: true };
  }

  const result = await launchCameraAsync({
    mediaTypes: ['images'],
    allowsEditing,
    ...(allowsEditing ? { aspect } : {}),
    quality: 0.7,
    base64: Platform.OS === 'web',
  });

  const resolvedUri = result.canceled ? null : resolveAssetUri(result.assets?.[0]);
  if (!resolvedUri) {
    return { uri: null, permissionDenied: false, canceled: true };
  }

  return { uri: resolvedUri, permissionDenied: false, canceled: false };
}

export async function pickImageFromGallery(
  aspect: [number, number] = [1, 1],
  allowsEditing = true
): Promise<PickImageResult> {
  const permission = await requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    return { uri: null, permissionDenied: true, canceled: true };
  }

  const result = await launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing,
    ...(allowsEditing ? { aspect } : {}),
    quality: 0.7,
    base64: Platform.OS === 'web',
  });

  const resolvedUri = result.canceled ? null : resolveAssetUri(result.assets?.[0]);
  if (!resolvedUri) {
    return { uri: null, permissionDenied: false, canceled: true };
  }

  return { uri: resolvedUri, permissionDenied: false, canceled: false };
}
