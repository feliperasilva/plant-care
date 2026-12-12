import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

const PLANT_PHOTOS_KEY = 'plantcare.plants.photos';

type Listener = () => void;
type PlantPhotoMap = Record<string, string>;

const listeners = new Set<Listener>();
let plantPhotos: PlantPhotoMap = {};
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

function getSnapshot(): PlantPhotoMap {
  return plantPhotos;
}

async function writeStorage(value: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(PLANT_PHOTOS_KEY, value);
    }
    return;
  }

  await SecureStore.setItemAsync(PLANT_PHOTOS_KEY, value);
}

async function readStorage(): Promise<string | null> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(PLANT_PHOTOS_KEY);
    }
    return null;
  }

  return SecureStore.getItemAsync(PLANT_PHOTOS_KEY);
}

export async function hydrateLocalPlantPhotos(): Promise<PlantPhotoMap> {
  if (hasHydrated) {
    return plantPhotos;
  }

  try {
    const raw = await readStorage();
    hasHydrated = true;
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        plantPhotos = parsed as PlantPhotoMap;
        emitChange();
      }
    }
  } catch {
    hasHydrated = true;
  }

  return plantPhotos;
}

export async function setLocalPlantPhoto(plantId: string, uri: string | null): Promise<void> {
  const next = { ...plantPhotos };
  if (uri) {
    next[plantId] = uri;
  } else {
    delete next[plantId];
  }
  plantPhotos = next;
  hasHydrated = true;
  emitChange();

  try {
    await writeStorage(JSON.stringify(next));
  } catch {
    // Keep in-memory state if storage fails.
  }
}

export function useLocalPlantPhotos(): PlantPhotoMap {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
