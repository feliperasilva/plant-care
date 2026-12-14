import { getStorageItem, setStorageItem } from '@/services/storage/appStorage';

const ONBOARDING_COMPLETED_KEY = 'plantcare.onboarding.completed';

export async function hasCompletedOnboarding(): Promise<boolean> {
  try {
    const value = await getStorageItem(ONBOARDING_COMPLETED_KEY);
    return value === 'true';
  } catch (error) {
    console.warn('[onboardingStorage] Failed to read onboarding state:', error);
    return false;
  }
}

export async function markOnboardingCompleted(): Promise<boolean> {
  try {
    await setStorageItem(ONBOARDING_COMPLETED_KEY, 'true');
    return true;
  } catch (error) {
    console.warn('[onboardingStorage] Failed to persist onboarding state:', error);
    return false;
  }
}
