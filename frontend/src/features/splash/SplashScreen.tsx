import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { Typography } from '@/components/ui/Typography';
import { type AppColors, spacing, typography, useAppTheme } from '@/theme';

const DEFAULT_SPLASH_DURATION_MS = 2400;
const LOGO_GROW_DURATION_MS = 650;
const LOGO_SETTLE_DURATION_MS = 280;
const LOGO_LIFT_DURATION_MS = 650;
const LOGO_FADE_DURATION_MS = 520;
const WORDMARK_DELAY_MS = 450;
const WORDMARK_DURATION_MS = 520;

interface SplashScreenProps {
  durationMs?: number;
  onFinish?: () => void;
  onReady?: () => void;
}

export function SplashScreen({
  durationMs = DEFAULT_SPLASH_DURATION_MS,
  onFinish,
  onReady,
}: SplashScreenProps) {
  const { colors, isDark } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const hasNotifiedReadyRef = useRef(false);
  const hasFinishedRef = useRef(false);

  const logoScale = useSharedValue(0.78);
  const logoTranslateY = useSharedValue(14);
  const logoOpacity = useSharedValue(0);
  const wordmarkOpacity = useSharedValue(0);
  const wordmarkTranslateY = useSharedValue(8);

  useEffect(() => {
    const outCubic = Easing.out(Easing.cubic);
    const inOutQuad = Easing.inOut(Easing.quad);

    logoScale.value = withSequence(
      withTiming(1.02, { duration: LOGO_GROW_DURATION_MS, easing: outCubic }),
      withTiming(1, { duration: LOGO_SETTLE_DURATION_MS, easing: inOutQuad })
    );
    logoTranslateY.value = withTiming(0, { duration: LOGO_LIFT_DURATION_MS, easing: outCubic });
    logoOpacity.value = withTiming(1, {
      duration: LOGO_FADE_DURATION_MS,
      easing: Easing.out(Easing.quad),
    });

    wordmarkOpacity.value = withDelay(
      WORDMARK_DELAY_MS,
      withTiming(1, { duration: WORDMARK_DURATION_MS, easing: outCubic })
    );
    wordmarkTranslateY.value = withDelay(
      WORDMARK_DELAY_MS,
      withTiming(0, { duration: WORDMARK_DURATION_MS, easing: outCubic })
    );
  }, [logoOpacity, logoScale, logoTranslateY, wordmarkOpacity, wordmarkTranslateY]);

  useEffect(() => {
    if (!onFinish) {
      return;
    }

    const timer = setTimeout(() => {
      if (hasFinishedRef.current) {
        return;
      }
      hasFinishedRef.current = true;
      onFinish();
    }, durationMs);

    return () => clearTimeout(timer);
  }, [durationMs, onFinish]);

  const handleLayout = useCallback(() => {
    if (hasNotifiedReadyRef.current) {
      return;
    }

    hasNotifiedReadyRef.current = true;
    onReady?.();
  }, [onReady]);

  const logoAnimatedStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ translateY: logoTranslateY.value }, { scale: logoScale.value }],
  }));

  const wordmarkAnimatedStyle = useAnimatedStyle(() => ({
    opacity: wordmarkOpacity.value,
    transform: [{ translateY: wordmarkTranslateY.value }],
  }));

  return (
    <View
      accessible
      accessibilityLabel="PlantCare"
      onLayout={handleLayout}
      style={styles.screen}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      <View style={styles.brandContainer}>
        <Animated.View style={logoAnimatedStyle}>
          <Image
            accessibilityElementsHidden
            contentFit="contain"
            importantForAccessibility="no"
            source={
              isDark
                ? require('@/assets/images/brand/Símbolo de duas folhas.png')
                : require('@/assets/images/brand/plantcare-symbol.png')
            }
            style={styles.symbol}
          />
        </Animated.View>

        <Animated.View style={wordmarkAnimatedStyle}>
          <Typography style={styles.wordmark}>PlantCare</Typography>
        </Animated.View>
      </View>
    </View>
  );
}

const createStyles = (colors: AppColors) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.green[50],
      alignItems: 'center',
      justifyContent: 'center',
    },
    brandContainer: {
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm + 4,
    },
    symbol: {
      width: 68,
      height: 88,
    },
    wordmark: {
      color: colors.green[800],
      fontFamily: typography.fontFamily.bold,
      fontSize: typography.fontSize['3xl'],
      lineHeight: 34,
      letterSpacing: typography.letterSpacing.tight,
    },
  });
