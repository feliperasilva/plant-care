import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Typography } from '@/components/ui/Typography';
import { useAuth } from '@/features/auth/AuthContext';
import { colors, typography } from '@/theme';

const SPLASH_SYMBOL_SVG = encodeURIComponent(
  '<svg width="58" height="76" viewBox="0 0 58 76" fill="none" xmlns="http://www.w3.org/2000/svg">' +
    '<path d="M26.223 64C17.5099 45.3709 24.1199 15.9249 43.6494 0C50.5598 28.5446 43.9498 51.6808 26.223 64Z" fill="#D8F3DC"/>' +
    '<path d="M27.0239 64C9.05585 61.0543 -0.355982 44.5581 0.214432 26C17.0416 28.9457 28.7351 44.5581 27.0239 64Z" fill="#52B788"/>' +
    '</svg>'
);

interface SplashScreenProps {
  autoNavigate?: boolean;
  delayMs?: number;
}

export function SplashScreen({ autoNavigate = true, delayMs = 1500 }: SplashScreenProps) {
  const router = useRouter();
  const { isAuthenticated, isRestoring } = useAuth();
  const [minDelayElapsed, setMinDelayElapsed] = useState(false);

  useEffect(() => {
    if (!autoNavigate) {
      return;
    }

    const timer = setTimeout(() => {
      setMinDelayElapsed(true);
    }, delayMs);

    return () => clearTimeout(timer);
  }, [autoNavigate, delayMs]);

  useEffect(() => {
    if (!autoNavigate || !minDelayElapsed || isRestoring) {
      return;
    }

    router.replace(isAuthenticated ? '/' : '/login');
  }, [autoNavigate, isAuthenticated, isRestoring, minDelayElapsed, router]);

  return (
    <View accessible accessibilityLabel="PlantCare" style={styles.screen}>
      <Image
        accessibilityElementsHidden
        contentFit="cover"
        importantForAccessibility="no"
        source={require('@/assets/images/login/login-leaves.png')}
        style={styles.backgroundImage}
      />
      <View pointerEvents="none" style={styles.overlay} />

      <Animated.View entering={FadeIn.duration(400)} style={styles.brandContainer}>
        <Image
          accessibilityElementsHidden
          contentFit="contain"
          importantForAccessibility="no"
          source={{ uri: `data:image/svg+xml;utf8,${SPLASH_SYMBOL_SVG}` }}
          style={styles.symbol}
        />
        <Typography style={styles.wordmark}>PlantCare</Typography>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.green[900],
    alignItems: 'center',
    justifyContent: 'center',
  },
  backgroundImage: {
    ...StyleSheet.absoluteFill,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(18, 51, 38, 0.72)',
  },
  brandContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  symbol: {
    width: 58,
    height: 76,
  },
  wordmark: {
    color: colors.semantic.textInverse,
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.fontSize['3xl'],
    lineHeight: 34,
    letterSpacing: typography.letterSpacing.tight,
  },
});
