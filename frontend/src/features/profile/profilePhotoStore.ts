import { useSyncExternalStore } from 'react';

import {
  getStorageItem,
  setStorageItem,
} from '@/services/storage/appStorage';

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

export async function hydrateLocalProfileAvatarUri(): Promise<string | null | undefined> {
  if (hasHydrated) {
    return localAvatarUri;
  }

  try {
    const stored = await getStorageItem(AVATAR_STORAGE_KEY);
    hasHydrated = true;
    if (stored === REMOVED_SENTINEL) {
      localAvatarUri = null;
    } else if (stored) {
      localAvatarUri = stored;
    } else {
      localAvatarUri = undefined;
    }
    emitChange();
  } catch (error) {
    hasHydrated = true;
    console.warn('[profilePhotoStore] Failed to hydrate profile avatar:', error);
  }

  return localAvatarUri;
}

export async function setLocalProfileAvatarUri(
  uri: string | null | undefined
): Promise<void> {
  if (uri === undefined) {
    localAvatarUri = undefined;
    hasHydrated = true;
    emitChange();
    return;
  }

  try {
    if (uri === null) {
      await setStorageItem(AVATAR_STORAGE_KEY, REMOVED_SENTINEL);
    } else {
      await setStorageItem(AVATAR_STORAGE_KEY, uri);
    }
    localAvatarUri = uri;
    hasHydrated = true;
    emitChange();
  } catch (error) {
    console.warn('[profilePhotoStore] Failed to persist profile avatar:', error);
    throw error;
  }
}

export function useLocalProfileAvatarUri(): string | null | undefined {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
