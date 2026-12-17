import Constants, { ExecutionEnvironment } from 'expo-constants';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, ThemeProvider, usePathname, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeOut } from 'react-native-reanimated';

import AppTabs from '@/components/app-tabs';
import { ToastProvider } from '@/components/ui/ToastContext';
import { AuthProvider, useAuth } from '@/features/auth/AuthContext';
import { hasCompletedOnboarding } from '@/features/onboarding/onboardingStorage';
import { SplashScreen as PlantCareSplash } from '@/features/splash/SplashScreen';
import {
  type AppColors,
  AppThemeProvider,
  spacing,
  typography,
  useAppTheme,
} from '@/theme';

SplashScreen.preventAutoHideAsync();
if (Constants.executionEnvironment !== ExecutionEnvironment.StoreClient) {
  SplashScreen.setOptions({
    duration: 300,
    fade: true,
  });
}

const FONT_ASSETS = {
  [typography.fontFamily.regular]: require('@/assets/fonts/Inter_400Regular.ttf'),
  [typography.fontFamily.medium]: require('@/assets/fonts/Inter_500Medium.ttf'),
  [typography.fontFamily.semibold]: require('@/assets/fonts/Inter_600SemiBold.ttf'),
  [typography.fontFamily.bold]: require('@/assets/fonts/Inter_700Bold.ttf'),
};

function FontLoadingError() {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={styles.errorContainer}>
      <Text accessibilityRole="alert" style={styles.errorTitle}>
        Não foi possível iniciar o aplicativo.
      </Text>
      <Text style={styles.errorMessage}>
        A fonte necessária não pôde ser carregada. Feche e reabra o aplicativo.
      </Text>
    </View>
  );
}

function RootContent() {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { isAuthenticated, isRestoring } = useAuth();
  const { isThemeLoaded } = useAppTheme();
  const [onboardingChecked, setOnboardingChecked] = useState(false);
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState(false);
  const [isSplashDone, setIsSplashDone] = useState(false);
  const [isSplashOverlayVisible, setIsSplashOverlayVisible] = useState(true);
  const hasNavigatedRef = useRef(false);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    let isMounted = true;
    hasCompletedOnboarding()
      .then((completed) => {
        if (isMounted) {
          setHasSeenOnboarding(completed);
        }
      })
      .finally(() => {
        if (isMounted) {
          setOnboardingChecked(true);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleSplashReady = useCallback(() => {
    SplashScreen.hideAsync().catch((splashError: unknown) => {
      console.error('Failed to hide the native splash screen.', splashError);
    });
  }, []);

  const handleSplashFinish = useCallback(() => {
    setIsSplashDone(true);
  }, []);

  const isBootReady = isSplashDone && onboardingChecked && isThemeLoaded && !isRestoring;
  const isPublicDeepLink =
    !isAuthenticated &&
    (pathname === '/reset-password' ||
      pathname === '/forgot-password' ||
      pathname === '/register');
  const initialRoute = isAuthenticated ? '/' : hasSeenOnboarding ? '/login' : '/onboarding';

  useEffect(() => {
    if (!isBootReady || hasNavigatedRef.current) {
      return;
    }

    hasNavigatedRef.current = true;
    if (!isPublicDeepLink) {
      router.replace(initialRoute);
    }
  }, [initialRoute, isBootReady, isPublicDeepLink, router]);

  useEffect(() => {
    if (
      !isBootReady ||
      !isSplashOverlayVisible ||
      (pathname !== initialRoute && !isPublicDeepLink)
    ) {
      return;
    }

    const frameId = requestAnimationFrame(() => {
      setIsSplashOverlayVisible(false);
    });

    return () => cancelAnimationFrame(frameId);
  }, [initialRoute, isBootReady, isPublicDeepLink, isSplashOverlayVisible, pathname]);

  return (
    <View style={styles.rootContainer}>
      {isBootReady ? <AppTabs /> : null}
      {isSplashOverlayVisible ? (
        <Animated.View exiting={FadeOut.duration(300)} style={styles.splashContainer}>
          <PlantCareSplash onFinish={handleSplashFinish} onReady={handleSplashReady} />
        </Animated.View>
      ) : null}
    </View>
  );
}

function RootShell({ fontsLoaded, fontError }: { fontsLoaded: boolean; fontError: Error | null }) {
  const { colors, isDark } = useAppTheme();

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.semantic.surface).catch(() => undefined);
  }, [colors.semantic.surface]);

  const navigationTheme = useMemo(() => {
    const baseTheme = isDark ? DarkTheme : DefaultTheme;
    return {
      ...baseTheme,
      colors: {
        ...baseTheme.colors,
        primary: colors.semantic.actionPrimary,
        background: colors.semantic.surface,
        card: colors.semantic.surfaceSecondary,
        text: colors.semantic.textPrimary,
        border: colors.semantic.border,
      },
    };
  }, [colors, isDark]);

  if (fontError) {
    return <FontLoadingError />;
  }

  if (!fontsLoaded) {
    return null;
  }

  return (
    <ThemeProvider value={navigationTheme}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <ToastProvider>
        <AuthProvider>
          <RootContent />
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(FONT_ASSETS);

  useEffect(() => {
    if (!fontError) {
      return;
    }

    console.error('Failed to load Inter fonts.', fontError);
    SplashScreen.hideAsync().catch((splashError: unknown) => {
      console.error('Failed to hide the splash screen after a font error.', splashError);
    });
  }, [fontError]);

  return (
    <AppThemeProvider>
      <RootShell fontError={fontError} fontsLoaded={fontsLoaded} />
    </AppThemeProvider>
  );
}

const createStyles = (colors: AppColors) =>
  StyleSheet.create({
    rootContainer: {
      flex: 1,
      backgroundColor: colors.semantic.surface,
    },
    splashContainer: {
      ...StyleSheet.absoluteFill,
      zIndex: 1000,
    },
    errorContainer: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: spacing.lg,
      backgroundColor: colors.semantic.surface,
    },
    errorTitle: {
      color: colors.semantic.textPrimary,
      fontSize: typography.fontSize.lg,
      fontWeight: '600',
      textAlign: 'center',
    },
    errorMessage: {
      marginTop: spacing.sm,
      color: colors.semantic.textSecondary,
      fontSize: typography.fontSize.base,
      lineHeight: typography.fontSize.base * typography.lineHeight.normal,
      textAlign: 'center',
    },
  });
