import { useMemo } from 'react';
import { SymbolView } from 'expo-symbols';
import { StyleSheet } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { Typography } from '@/components/ui/Typography';
import { type AppColors, radius, spacing, typography, useAppTheme } from '@/theme';

export type FeedbackBannerVariant = 'error' | 'success' | 'info';

interface FeedbackBannerProps {
  message: string | null;
  variant?: FeedbackBannerVariant;
}

const getBannerVariants = (
  colors: AppColors
): Record<
  FeedbackBannerVariant,
  {
    backgroundColor: string;
    borderColor: string;
    iconColor: string;
    textColor: string;
    iconName: { ios: 'checkmark.circle.fill' | 'exclamationmark.circle.fill' | 'info.circle.fill'; android: 'check_circle' | 'error' | 'info'; web: 'check_circle' | 'error' | 'info' };
  }
> => ({
  error: {
    backgroundColor: colors.error[50],
    borderColor: colors.error[100],
    iconColor: colors.error[700],
    textColor: colors.error[700],
    iconName: { ios: 'exclamationmark.circle.fill', android: 'error', web: 'error' },
  },
  success: {
    backgroundColor: colors.success[50],
    borderColor: colors.green[200],
    iconColor: colors.semantic.actionPrimary,
    textColor: colors.green[900],
    iconName: { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' },
  },
  info: {
    backgroundColor: colors.info[50],
    borderColor: colors.info[100],
    iconColor: colors.info[700],
    textColor: colors.info[700],
    iconName: { ios: 'info.circle.fill', android: 'info', web: 'info' },
  },
});

export function FeedbackBanner({ message, variant = 'error' }: FeedbackBannerProps) {
  const { colors } = useAppTheme();
  const palette = useMemo(() => getBannerVariants(colors)[variant], [colors, variant]);

  if (!message) {
    return null;
  }

  return (
    <Animated.View
      accessibilityRole={variant === 'error' ? 'alert' : 'summary'}
      entering={FadeIn.duration(180)}
      exiting={FadeOut.duration(140)}
      style={[
        styles.container,
        {
          backgroundColor: palette.backgroundColor,
          borderColor: palette.borderColor,
        },
      ]}>
      <SymbolView
        accessibilityElementsHidden
        importantForAccessibility="no"
        name={palette.iconName}
        size={18}
        tintColor={palette.iconColor}
      />
      <Typography style={[styles.text, { color: palette.textColor }]} variant="caption">
        {message}
      </Typography>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderWidth: 1,
    borderRadius: radius.md,
  },
  text: {
    flex: 1,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.sm,
    lineHeight: 18,
  },
});
