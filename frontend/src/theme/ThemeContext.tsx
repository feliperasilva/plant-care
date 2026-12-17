import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';

import { getStorageItem, setStorageItem } from '@/services/storage/appStorage';

import { colors as lightColors, darkColors, type AppColors } from './colors';

export type ThemeMode = 'light' | 'dark';

const THEME_STORAGE_KEY = 'plantcare.theme.mode';

interface AppThemeContextValue {
  themeMode: ThemeMode;
  isDark: boolean;
  isThemeLoaded: boolean;
  colors: AppColors;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  toggleTheme: () => Promise<void>;
}

const AppThemeContext = createContext<AppThemeContextValue>({
  themeMode: 'light',
  isDark: false,
  isThemeLoaded: false,
  colors: lightColors,
  setThemeMode: async () => undefined,
  toggleTheme: async () => undefined,
});

export function AppThemeProvider({ children }: PropsWithChildren) {
  const [themeMode, setThemeModeState] = useState<ThemeMode>('light');
  const [isThemeLoaded, setIsThemeLoaded] = useState(false);

  useEffect(() => {
    let isMounted = true;

    getStorageItem(THEME_STORAGE_KEY)
      .then((stored) => {
        if (!isMounted) {
          return;
        }
        if (stored === 'dark' || stored === 'light') {
          setThemeModeState(stored);
        }
      })
      .catch((error) => {
        console.warn('[ThemeContext] Failed to load saved theme mode:', error);
      })
      .finally(() => {
        if (isMounted) {
          setIsThemeLoaded(true);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const setThemeMode = useCallback(async (mode: ThemeMode) => {
    setThemeModeState(mode);
    try {
      await setStorageItem(THEME_STORAGE_KEY, mode);
    } catch (error) {
      console.warn('[ThemeContext] Failed to persist theme mode:', error);
    }
  }, []);

  const toggleTheme = useCallback(async () => {
    const nextMode: ThemeMode = themeMode === 'dark' ? 'light' : 'dark';
    await setThemeMode(nextMode);
  }, [setThemeMode, themeMode]);

  const value = useMemo<AppThemeContextValue>(
    () => ({
      themeMode,
      isDark: themeMode === 'dark',
      isThemeLoaded,
      colors: themeMode === 'dark' ? darkColors : lightColors,
      setThemeMode,
      toggleTheme,
    }),
    [isThemeLoaded, setThemeMode, themeMode, toggleTheme]
  );

  return <AppThemeContext.Provider value={value}>{children}</AppThemeContext.Provider>;
}

export function useAppTheme(): AppThemeContextValue {
  return useContext(AppThemeContext);
}
