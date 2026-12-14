import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const ACCESS_TOKEN_KEY = 'plantcare.auth.accessToken';
const REFRESH_TOKEN_KEY = 'plantcare.auth.refreshToken';

export interface StoredTokens {
  accessToken: string;
  refreshToken: string;
}

let memoryTokens: StoredTokens | null = null;
let shouldPersistSession = true;

async function writeItem(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, value);
    }
    return;
  }

  await SecureStore.setItemAsync(key, value);
}

async function readItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(key);
    }
    return null;
  }

  return SecureStore.getItemAsync(key);
}

async function deleteItem(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(key);
    }
    return;
  }

  await SecureStore.deleteItemAsync(key);
}

export function getInMemoryTokens(): StoredTokens | null {
  return memoryTokens;
}

export function isSessionPersisted(): boolean {
  return shouldPersistSession;
}

export async function saveTokens(
  tokens: StoredTokens,
  options?: { persist?: boolean },
): Promise<void> {
  if (options?.persist !== undefined) {
    shouldPersistSession = options.persist;
  }

  memoryTokens = tokens;

  if (!shouldPersistSession) {
    await clearPersistedTokens();
    return;
  }

  await Promise.all([
    writeItem(ACCESS_TOKEN_KEY, tokens.accessToken),
    writeItem(REFRESH_TOKEN_KEY, tokens.refreshToken),
  ]);
}

export async function loadPersistedTokens(): Promise<StoredTokens | null> {
  if (memoryTokens) {
    return memoryTokens;
  }

  const [accessToken, refreshToken] = await Promise.all([
    readItem(ACCESS_TOKEN_KEY),
    readItem(REFRESH_TOKEN_KEY),
  ]);

  if (!accessToken || !refreshToken) {
    return null;
  }

  shouldPersistSession = true;
  memoryTokens = { accessToken, refreshToken };
  return memoryTokens;
}

async function clearPersistedTokens(): Promise<void> {
  await Promise.all([deleteItem(ACCESS_TOKEN_KEY), deleteItem(REFRESH_TOKEN_KEY)]);
}

export async function clearTokens(): Promise<void> {
  memoryTokens = null;
  await clearPersistedTokens();
}
