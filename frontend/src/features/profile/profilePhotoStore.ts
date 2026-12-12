import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

const AVATAR_STORAGE_KEY = 'plantcare.profile.avatarUri';
const REMOVED_SENTINEL = '__removed__';

type Listener = () => void;

const listeners = new Set<Listener>();
let localAvatarUri: string | null | undefined = undefined;
let hasHydrated = false;

function emitChange() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): string | null | undefined {
  return localAvatarUri;
}

async function writeStorage(value: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(AVATAR_STORAGE_KEY, value);
    }
    return;
  }

  await SecureStore.setItemAsync(AVATAR_STORAGE_KEY, value);
}

async function readStorage(): Promise<string | null> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(AVATAR_STORAGE_KEY);
    }
    return null;
  }

  return SecureStore.getItemAsync(AVATAR_STORAGE_KEY);
}

export async function hydrateLocalProfileAvatarUri(): Promise<string | null | undefined> {
  if (hasHydrated) {
    return localAvatarUri;
  }

  try {
    const stored = await readStorage();
    hasHydrated = true;
    if (stored === REMOVED_SENTINEL) {
      localAvatarUri = null;
    } else if (stored) {
      localAvatarUri = stored;
    } else {
      localAvatarUri = undefined;
    }
    emitChange();
  } catch {
    hasHydrated = true;
  }

  return localAvatarUri;
}

export async function setLocalProfileAvatarUri(
  uri: string | null | undefined
): Promise<void> {
  localAvatarUri = uri;
  hasHydrated = true;
  emitChange();

  try {
    if (uri === null) {
      await writeStorage(REMOVED_SENTINEL);
    } else if (uri) {
      await writeStorage(uri);
    }
  } catch {
    // Keep in-memory state if storage quota is exceeded.
  }
}

export function useLocalProfileAvatarUri(): string | null | undefined {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
