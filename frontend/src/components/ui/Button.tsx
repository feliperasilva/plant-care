import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type PressableProps,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import type { ReactNode } from 'react';

import { Typography } from '@/components/ui/Typography';
import { colors, radius, spacing } from '@/theme';

export type ButtonVariant = 'primary' | 'secondary' | 'outline';

export type ButtonProps = Omit<
  PressableProps,
  'accessibilityRole' | 'accessibilityState' | 'children' | 'style'
> & {
  title: string;
  variant?: ButtonVariant;
  loading?: boolean;
  leadingIcon?: ReactNode;
  titleStyle?: StyleProp<TextStyle>;
  style?: StyleProp<ViewStyle>;
};

export function Button({
  disabled = false,
  leadingIcon,
  loading = false,
  style,
  title,
  titleStyle,
  variant = 'primary',
  ...props
}: ButtonProps) {
  const textColor = variant === 'primary' ? 'textInverse' : 'actionPrimary';
  const isDisabled = disabled || loading;

  return (
    <Pressable
      {...props}
      accessibilityRole="button"
      accessibilityState={{ busy: loading, disabled: isDisabled }}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        disabled && !loading && styles.disabled,
        pressed && !isDisabled && styles.pressed,
        style,
      ]}>
      <View style={styles.content}>
        {loading ? (
          <ActivityIndicator color={colors.semantic[textColor]} size="small" />
        ) : (
          <>
            {leadingIcon}
            <Typography color={textColor} style={titleStyle} variant="label">
              {title}
            </Typography>
          </>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  primary: {
    backgroundColor: colors.semantic.actionPrimary,
  },
  secondary: {
    backgroundColor: colors.semantic.actionSecondary,
  },
  outline: {
    backgroundColor: colors.semantic.surface,
    borderColor: colors.semantic.border,
    borderWidth: StyleSheet.hairlineWidth,
  },
  disabled: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.8,
  },
});
