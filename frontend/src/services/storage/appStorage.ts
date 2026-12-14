import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const keyQueues = new Map<string, Promise<unknown>>();
const verifiedKeys = new Set<string>();

function formatErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function enqueueKeyOp<T>(key: string, task: () => Promise<T>): Promise<T> {
  const previous = keyQueues.get(key) ?? Promise.resolve();
  const next = previous.then(task, task);
  const tail = next.catch(() => undefined);
  keyQueues.set(key, tail);

  void tail.finally(() => {
    if (keyQueues.get(key) === tail) {
      keyQueues.delete(key);
    }
  });

  return next;
}

async function deleteLegacySecureStoreKey(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    return;
  }

  try {
    await SecureStore.deleteItemAsync(key);
  } catch (error) {
    console.warn(
      `[appStorage] Failed to remove legacy SecureStore key "${key}": ${formatErrorMessage(error)}`
    );
  }
}

async function migrateFromLegacySecureStore(key: string): Promise<string | null> {
  if (Platform.OS === 'web' || verifiedKeys.has(key)) {
    return null;
  }

  let legacyValue: string | null = null;
  try {
    legacyValue = await SecureStore.getItemAsync(key);
  } catch (error) {
    console.warn(
      `[appStorage] Failed to read legacy SecureStore key "${key}": ${formatErrorMessage(error)}`
    );
    return null;
  }

  if (legacyValue === null) {
    verifiedKeys.add(key);
    return null;
  }

  try {
    await AsyncStorage.setItem(key, legacyValue);
  } catch (error) {
    // Keep legacy data untouched in SecureStore so a future read can retry migration.
    console.warn(
      `[appStorage] Failed to migrate key "${key}" to AsyncStorage: ${formatErrorMessage(error)}`
    );
    return legacyValue;
  }

  verifiedKeys.add(key);
  await deleteLegacySecureStoreKey(key);
  return legacyValue;
}

/**
 * Reads a non-sensitive item from AsyncStorage, migrating any legacy native
 * SecureStore value once and deleting the old key only after AsyncStorage succeeds.
 */
export function getStorageItem(key: string): Promise<string | null> {
  return enqueueKeyOp(key, async () => {
    try {
      const value = await AsyncStorage.getItem(key);
      if (value !== null) {
        verifiedKeys.add(key);
        return value;
      }
    } catch (error) {
      console.warn(
        `[appStorage] Failed to read key "${key}" from AsyncStorage: ${formatErrorMessage(error)}`
      );
      throw error;
    }

    return migrateFromLegacySecureStore(key);
  });
}

/**
 * Persists a non-sensitive item in AsyncStorage and cleans up any legacy
 * SecureStore copy only after the write is confirmed.
 */
export function setStorageItem(key: string, value: string): Promise<void> {
  return enqueueKeyOp(key, async () => {
    try {
      await AsyncStorage.setItem(key, value);
      verifiedKeys.add(key);
    } catch (error) {
      console.warn(
        `[appStorage] Failed to write key "${key}" to AsyncStorage: ${formatErrorMessage(error)}`
      );
      throw error;
    }

    await deleteLegacySecureStoreKey(key);
  });
}

/**
 * Removes a non-sensitive item from AsyncStorage and any legacy SecureStore entry.
 */
export function removeStorageItem(key: string): Promise<void> {
  return enqueueKeyOp(key, async () => {
    try {
      await AsyncStorage.removeItem(key);
      verifiedKeys.add(key);
    } catch (error) {
      console.warn(
        `[appStorage] Failed to remove key "${key}" from AsyncStorage: ${formatErrorMessage(error)}`
      );
      throw error;
    }

    await deleteLegacySecureStoreKey(key);
  });
}
