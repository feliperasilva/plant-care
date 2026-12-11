import { useFonts } from 'expo-font';
import { DefaultTheme, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import AppTabs from '@/components/app-tabs';
import { AuthProvider } from '@/features/auth/AuthContext';
import { colors, spacing, typography } from '@/theme';

SplashScreen.preventAutoHideAsync();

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

export default function TabLayout() {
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
      <AuthProvider>
        <AnimatedSplashOverlay />
        <AppTabs />
      </AuthProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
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
