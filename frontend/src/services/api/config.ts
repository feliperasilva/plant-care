import Constants from 'expo-constants';
import { Platform } from 'react-native';

const DEFAULT_API_PORT = 3000;
const API_PREFIX = '/api';

function stripTrailingSlash(url: string): string {
  return url.replace(/\/+$/, '');
}

function resolveExpoHostApiUrl(): string | null {
  const hostUri =
    Constants.expoConfig?.hostUri ??
    (Constants as unknown as { manifest2?: { extra?: { expoGo?: { debuggerHost?: string } } } })
      .manifest2?.extra?.expoGo?.debuggerHost;

  if (!hostUri) {
    return null;
  }

  const host = hostUri.split(':')[0];
  if (!host) {
    return null;
  }

  return `http://${host}:${DEFAULT_API_PORT}${API_PREFIX}`;
}

/**
 * Resolves the backend API base URL from EXPO_PUBLIC_API_URL or sensible local dev defaults.
 */
export function getApiBaseUrl(): string {
  const configuredUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (configuredUrl) {
    return stripTrailingSlash(configuredUrl);
  }

  if (Platform.OS === 'web') {
    return `http://localhost:${DEFAULT_API_PORT}${API_PREFIX}`;
  }

  const expoHostUrl = resolveExpoHostApiUrl();
  if (expoHostUrl) {
    return expoHostUrl;
  }

  const fallbackHost = Platform.OS === 'android' ? '10.0.2.2' : 'localhost';
  return `http://${fallbackHost}:${DEFAULT_API_PORT}${API_PREFIX}`;
}
