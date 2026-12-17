import { useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { Typography } from '@/components/ui/Typography';
import { AuthDecorations } from '@/features/auth/components/AuthDecorations';
import { LoginBrand } from '@/features/auth/components/LoginBrand';
import { type AppColors, radius, spacing, typography, useAppTheme } from '@/theme';

import { markOnboardingCompleted } from './onboardingStorage';

const AUTO_ADVANCE_INTERVAL_MS = 4000;

interface OnboardingSlide {
  id: string;
  title: string;
  description: string;
}

const ONBOARDING_SLIDES: readonly OnboardingSlide[] = [
  {
    id: 'healthy-plants',
    title: 'Plantas mais saudáveis, um dia de cada vez.',
    description:
      'Receba cuidados personalizados, lembretes de rega e dicas para suas plantas florescerem.',
  },
  {
    id: 'discover-plants',
    title: 'Descubra tudo sobre suas plantas.',
    description:
      'Identifique espécies com uma fotografia e conheça os cuidados ideais para cada uma.',
  },
  {
    id: 'track-garden',
    title: 'Acompanhe a evolução do seu jardim.',
    description:
      'Monitore o clima, registre o desenvolvimento e receba alertas para cuidar melhor das suas plantas.',
  },
];

export function OnboardingScreen() {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const scrollViewRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const isDraggingRef = useRef(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isNavigating, setIsNavigating] = useState(false);

  const slideWidth = Math.min(width, 440);
  const isCompact = height < 740;

  useEffect(() => {
    if (isNavigating) {
      return;
    }

    const timer = setTimeout(() => {
      if (isDraggingRef.current) {
        return;
      }

      const nextIndex = (activeIndex + 1) % ONBOARDING_SLIDES.length;
      setActiveIndex(nextIndex);
      scrollViewRef.current?.scrollTo({
        x: nextIndex * slideWidth,
        animated: true,
      });
    }, AUTO_ADVANCE_INTERVAL_MS);

    return () => clearTimeout(timer);
  }, [activeIndex, isNavigating, slideWidth]);

  const handleScrollBeginDrag = () => {
    isDraggingRef.current = true;
  };

  const handleScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    isDraggingRef.current = false;
    const offsetX = event.nativeEvent.contentOffset.x;
    const nextIndex = Math.round(offsetX / slideWidth);
    const clampedIndex = Math.max(0, Math.min(ONBOARDING_SLIDES.length - 1, nextIndex));
    setActiveIndex(clampedIndex);
  };

  const handleSelectSlide = (index: number) => {
    setActiveIndex(index);
    scrollViewRef.current?.scrollTo({
      x: index * slideWidth,
      animated: true,
    });
  };

  const handleContinue = async (destination: '/register' | '/login') => {
    if (isNavigating) {
      return;
    }

    setIsNavigating(true);
    const persisted = await markOnboardingCompleted();
    if (!persisted) {
      console.warn('[OnboardingScreen] Proceeding without persisted onboarding flag.');
    }
    router.replace(destination);
  };

  return (
    <View style={styles.screen}>
      <AuthDecorations isKeyboardVisible={false} variant="login" />

      <View
        style={[
          styles.content,
          {
            paddingTop: Math.max(48, insets.top + 24),
            paddingBottom: Math.max(28, insets.bottom + 16),
          },
        ]}>
        <View style={styles.centerArea}>
          <LoginBrand
            scale={isCompact ? 0.9 : 1}
            style={{ marginBottom: isCompact ? 28 : 44 }}
          />

          <View style={[styles.carouselContainer, { width: slideWidth }]}>
            <ScrollView
              ref={scrollViewRef}
              bounces={false}
              decelerationRate="fast"
              horizontal
              onMomentumScrollEnd={handleScrollEnd}
              onScrollBeginDrag={handleScrollBeginDrag}
              pagingEnabled
              scrollEventThrottle={16}
              showsHorizontalScrollIndicator={false}>
              {ONBOARDING_SLIDES.map((slide) => (
                <View key={slide.id} style={[styles.slide, { width: slideWidth }]}>
                  <Typography style={styles.slideTitle}>{slide.title}</Typography>
                  <Typography style={styles.slideDescription}>{slide.description}</Typography>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>

        <View style={[styles.bottomArea, { maxWidth: 360 }]}>
          <View accessibilityRole="tablist" style={styles.dotsRow}>
            {ONBOARDING_SLIDES.map((slide, index) => {
              const isActive = index === activeIndex;
              return (
                <Pressable
                  key={slide.id}
                  accessibilityLabel={`Slide ${index + 1} de ${ONBOARDING_SLIDES.length}`}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: isActive }}
                  hitSlop={8}
                  onPress={() => handleSelectSlide(index)}
                  style={[styles.dot, isActive ? styles.dotActive : styles.dotInactive]}
                />
              );
            })}
          </View>

          <View style={styles.actions}>
            <Button
              disabled={isNavigating}
              onPress={() => void handleContinue('/register')}
              style={styles.createAccountButton}
              title="Criar Conta"
            />

            <Pressable
              accessibilityRole="button"
              disabled={isNavigating}
              onPress={() => void handleContinue('/login')}
              style={({ pressed }) => [
                styles.loginButton,
                (pressed || isNavigating) && styles.loginButtonPressed,
              ]}>
              <Typography style={styles.loginButtonText}>Entrar</Typography>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

const createStyles = (colors: AppColors) =>
  StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.semantic.surface,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  centerArea: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  carouselContainer: {
    alignSelf: 'center',
  },
  slide: {
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  slideTitle: {
    color: colors.green[800],
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.fontSize['2xl'],
    lineHeight: 32,
    textAlign: 'center',
    letterSpacing: typography.letterSpacing.tight,
  },
  slideDescription: {
    color: colors.semantic.textSecondary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.base,
    lineHeight: 24,
    textAlign: 'center',
  },
  bottomArea: {
    width: '100%',
    paddingHorizontal: spacing.lg,
    gap: 24,
    alignItems: 'center',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: radius.full,
  },
  dotActive: {
    backgroundColor: colors.primary.main,
  },
  dotInactive: {
    backgroundColor: colors.neutral.gray300,
  },
  actions: {
    width: '100%',
    gap: 12,
  },
  createAccountButton: {
    minHeight: 52,
    borderRadius: 14,
  },
  loginButton: {
    minHeight: 52,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.semantic.actionPrimary,
    backgroundColor: colors.semantic.surfaceSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  loginButtonPressed: {
    opacity: 0.85,
  },
  loginButtonText: {
    color: colors.semantic.actionPrimary,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
    lineHeight: 20,
  },
});
