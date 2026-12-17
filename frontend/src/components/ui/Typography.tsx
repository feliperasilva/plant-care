import { StyleSheet, Text, type TextProps } from 'react-native';

import { type SemanticColorName, typography, useAppTheme } from '@/theme';

export type TypographyVariant = 'heading' | 'title' | 'body' | 'bodySmall' | 'caption' | 'label';

export type TypographyProps = TextProps & {
  color?: SemanticColorName;
  variant?: TypographyVariant;
};

export function Typography({
  color = 'textPrimary',
  style,
  variant = 'body',
  ...props
}: TypographyProps) {
  const { colors } = useAppTheme();

  return (
    <Text
      {...props}
      style={[styles.base, styles[variant], { color: colors.semantic[color] }, style]}
    />
  );
}

const styles = StyleSheet.create({
  base: {
    fontFamily: typography.fontFamily.regular,
  },
  heading: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.fontSize['3xl'],
    lineHeight: typography.fontSize['3xl'] * typography.lineHeight.tight,
    letterSpacing: typography.letterSpacing.tight,
  },
  title: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize['2xl'],
    lineHeight: typography.fontSize['2xl'] * typography.lineHeight.normal,
  },
  body: {
    fontSize: typography.fontSize.base,
    lineHeight: typography.fontSize.base * typography.lineHeight.normal,
  },
  bodySmall: {
    fontSize: typography.fontSize.md,
    lineHeight: typography.fontSize.md * typography.lineHeight.normal,
  },
  caption: {
    fontSize: typography.fontSize.sm,
    lineHeight: typography.fontSize.sm * typography.lineHeight.normal,
  },
  label: {
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
    lineHeight: typography.fontSize.md * typography.lineHeight.normal,
    letterSpacing: typography.letterSpacing.wide,
  },
});
