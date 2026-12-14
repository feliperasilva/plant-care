import Constants, { ExecutionEnvironment } from 'expo-constants';
import { useFonts } from 'expo-font';
import { DefaultTheme, ThemeProvider, usePathname, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeOut } from 'react-native-reanimated';

import AppTabs from '@/components/app-tabs';
import { ToastProvider } from '@/components/ui/ToastContext';
import { AuthProvider, useAuth } from '@/features/auth/AuthContext';
import { hasCompletedOnboarding } from '@/features/onboarding/onboardingStorage';
import { SplashScreen as PlantCareSplash } from '@/features/splash/SplashScreen';
import { colors, spacing, typography } from '@/theme';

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
  const { isAuthenticated, isRestoring } = useAuth();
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

  const isBootReady = isSplashDone && onboardingChecked && !isRestoring;
  const initialRoute = isAuthenticated ? '/' : hasSeenOnboarding ? '/login' : '/onboarding';

  useEffect(() => {
    if (!isBootReady || hasNavigatedRef.current) {
      return;
    }

    hasNavigatedRef.current = true;
    router.replace(initialRoute);
  }, [initialRoute, isBootReady, router]);

  useEffect(() => {
    if (!isBootReady || !isSplashOverlayVisible || pathname !== initialRoute) {
      return;
    }

    const frameId = requestAnimationFrame(() => {
      setIsSplashOverlayVisible(false);
    });

    return () => cancelAnimationFrame(frameId);
  }, [initialRoute, isBootReady, isSplashOverlayVisible, pathname]);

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

  if (fontError) {
    return <FontLoadingError />;
  }

  if (!fontsLoaded) {
    return null;
  }

  return (
    <ThemeProvider value={DefaultTheme}>
      <ToastProvider>
        <AuthProvider>
          <RootContent />
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  rootContainer: {
    flex: 1,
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
