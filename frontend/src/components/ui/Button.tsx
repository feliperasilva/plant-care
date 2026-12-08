import {
  Pressable,
  StyleSheet,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { Typography } from '@/components/ui/Typography';
import { colors, radius, spacing } from '@/theme';

export type ButtonVariant = 'primary' | 'secondary' | 'outline';

export type ButtonProps = Omit<
  PressableProps,
  'accessibilityRole' | 'accessibilityState' | 'children' | 'style'
> & {
  title: string;
  variant?: ButtonVariant;
  style?: StyleProp<ViewStyle>;
};

export function Button({
  disabled = false,
  style,
  title,
  variant = 'primary',
  ...props
}: ButtonProps) {
  const textColor = variant === 'primary' ? 'textInverse' : 'actionPrimary';

  return (
    <Pressable
      {...props}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
        style,
      ]}>
      <Typography color={textColor} variant="label">
        {title}
      </Typography>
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
