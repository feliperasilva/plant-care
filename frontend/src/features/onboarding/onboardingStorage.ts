import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const ONBOARDING_COMPLETED_KEY = 'plantcare.onboarding.completed';

export async function hasCompletedOnboarding(): Promise<boolean> {
  try {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(ONBOARDING_COMPLETED_KEY) === 'true';
      }
      return false;
    }

    const value = await SecureStore.getItemAsync(ONBOARDING_COMPLETED_KEY);
    return value === 'true';
  } catch {
    return false;
  }
}

export async function markOnboardingCompleted(): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(ONBOARDING_COMPLETED_KEY, 'true');
      }
      return;
    }

    await SecureStore.setItemAsync(ONBOARDING_COMPLETED_KEY, 'true');
  } catch {
    // Ignore storage write errors and continue navigation.
  }
}
