import { useSyncExternalStore } from 'react';

import { getStorageItem, setStorageItem } from '@/services/storage/appStorage';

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

export async function hydrateLocalPlantPhotos(): Promise<PlantPhotoMap> {
  if (hasHydrated) {
    return plantPhotos;
  }

  try {
    const raw = await getStorageItem(PLANT_PHOTOS_KEY);
    hasHydrated = true;
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        plantPhotos = parsed as PlantPhotoMap;
        emitChange();
      }
    }
  } catch (error) {
    hasHydrated = true;
    console.warn('[plantPhotoStore] Failed to hydrate plant photos:', error);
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

  try {
    await setStorageItem(PLANT_PHOTOS_KEY, JSON.stringify(next));
    plantPhotos = next;
    hasHydrated = true;
    emitChange();
  } catch (error) {
    console.warn('[plantPhotoStore] Failed to persist plant photos:', error);
    throw error;
  }
}

export function useLocalPlantPhotos(): PlantPhotoMap {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
