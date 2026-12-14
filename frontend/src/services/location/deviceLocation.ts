import {
  Accuracy,
  getCurrentPositionAsync,
  getLastKnownPositionAsync,
  requestForegroundPermissionsAsync,
  reverseGeocodeAsync,
} from 'expo-location';
import { Platform } from 'react-native';

export interface DeviceLocationResult {
  coords: {
    lat: number;
    lon: number;
  } | null;
  label: string | null;
  permissionDenied: boolean;
  canAskAgain: boolean;
}

export async function getDeviceWeatherLocation(): Promise<DeviceLocationResult> {
  try {
    const permission = await requestForegroundPermissionsAsync();
    if (!permission.granted) {
      return {
        coords: null,
        label: null,
        permissionDenied: true,
        canAskAgain: permission.canAskAgain,
      };
    }

    const lastKnown =
      Platform.OS !== 'web'
        ? await getLastKnownPositionAsync({ maxAge: 5 * 60 * 1000 })
        : null;

    const position =
      lastKnown ??
      (await getCurrentPositionAsync({
        accuracy: Accuracy.Balanced,
      }));

    const lat = position.coords.latitude;
    const lon = position.coords.longitude;
    let label: string | null = null;

    if (Platform.OS !== 'web') {
      try {
        const addresses = await reverseGeocodeAsync({ latitude: lat, longitude: lon });
        const first = addresses[0];
        const city = first?.city ?? first?.subregion;
        const region = first?.region;
        if (city && region) {
          label = `${city}, ${region}`;
        } else if (city) {
          label = city;
        }
      } catch {
        label = null;
      }
    }

    return {
      coords: { lat, lon },
      label: label ?? 'Minha localização',
      permissionDenied: false,
      canAskAgain: true,
    };
  } catch {
    return { coords: null, label: null, permissionDenied: false, canAskAgain: true };
  }
}
