import { useMemo } from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';

import { type AppColors, radius, spacing, useAppTheme } from '@/theme';

export type CardProps = ViewProps;

export function Card({ style, ...props }: CardProps) {
  const { colors, isDark } = useAppTheme();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);

  return <View {...props} style={[styles.card, style]} />;
}

const createStyles = (colors: AppColors, isDark: boolean) =>
  StyleSheet.create({
    card: {
      padding: spacing.md,
      borderRadius: radius.lg,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.semantic.border,
      backgroundColor: isDark ? colors.semantic.surfaceSecondary : colors.semantic.surface,
    },
  });
