import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Typography } from '@/components/ui/Typography';
import { type AppColors, radius, typography, useAppTheme } from '@/theme';

interface NotificationSwitchRowProps {
  value: boolean;
  onValueChange: (nextValue: boolean) => void;
}

export function NotificationSwitchRow({ value, onValueChange }: NotificationSwitchRowProps) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <Pressable
      accessibilityLabel="Receber notificação"
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      onPress={() => onValueChange(!value)}
      style={styles.row}>
      <Typography style={styles.label}>Receber notificação</Typography>
      <View style={[styles.track, value ? styles.trackOn : styles.trackOff]}>
        <View style={[styles.thumb, value ? styles.thumbOn : styles.thumbOff]} />
      </View>
    </Pressable>
  );
}

const createStyles = (colors: AppColors) =>
  StyleSheet.create({
  row: {
    minHeight: 52,
    borderRadius: radius.lg,
    backgroundColor: colors.semantic.surfaceSecondary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 12,
  },
  label: {
    flex: 1,
    minWidth: 0,
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    lineHeight: 21,
    letterSpacing: 0,
  },
  track: {
    width: 46,
    height: 28,
    borderRadius: 100,
    padding: 3,
    justifyContent: 'center',
  },
  trackOn: {
    backgroundColor: colors.semantic.actionPrimary,
    alignItems: 'flex-end',
  },
  trackOff: {
    backgroundColor: colors.semantic.border,
    alignItems: 'flex-start',
  },
  thumb: {
    width: 22,
    height: 22,
    borderRadius: radius.full,
    backgroundColor: colors.semantic.surface,
  },
  thumbOn: {},
  thumbOff: {},
});
