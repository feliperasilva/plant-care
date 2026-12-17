import { useMemo } from 'react';
import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, View } from 'react-native';

import { Typography } from '@/components/ui/Typography';
import { type AppColors, radius, typography, useAppTheme } from '@/theme';

import { RECURRENCE_OPTIONS } from '../data/reminderOptions';
import type { CustomRecurrenceConfig, CustomRecurrenceUnit, RecurrenceType } from '../types';

interface RecurrenceSectionProps {
  value: RecurrenceType;
  customConfig: CustomRecurrenceConfig;
  onChange: (value: RecurrenceType) => void;
  onChangeCustom: (config: CustomRecurrenceConfig) => void;
}

export function RecurrenceSection({
  value,
  customConfig,
  onChange,
  onChangeCustom,
}: RecurrenceSectionProps) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const updateInterval = (delta: number) => {
    const nextInterval = Math.max(1, Math.min(90, customConfig.interval + delta));
    onChangeCustom({ ...customConfig, interval: nextInterval });
  };

  const toggleUnit = (unit: CustomRecurrenceUnit) => {
    onChangeCustom({ ...customConfig, unit });
  };

  return (
    <View style={styles.section}>
      <Typography style={styles.label}>Repetição</Typography>
      <View accessibilityRole="radiogroup" style={styles.grid}>
        {RECURRENCE_OPTIONS.map((option) => {
          const active = value === option.id;
          return (
            <Pressable
              accessibilityLabel={option.label}
              accessibilityRole="radio"
              accessibilityState={{ checked: active }}
              key={option.id}
              onPress={() => onChange(option.id)}
              style={[styles.option, active && styles.optionActive]}>
              <Typography style={[styles.optionText, active && styles.optionTextActive]}>
                {option.label}
              </Typography>
              <View style={[styles.radio, active && styles.radioActive]}>
                {active ? (
                  <SymbolView
                    name={{ ios: 'checkmark', android: 'check', web: 'check' }}
                    size={11}
                    tintColor={colors.semantic.surface}
                  />
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </View>

      {value === 'custom' ? (
        <View style={styles.customBox}>
          <Typography style={styles.customLabel}>Repetir a cada</Typography>
          <View style={styles.customControls}>
            <View style={styles.intervalStepper}>
              <Pressable
                accessibilityLabel="Diminuir intervalo"
                accessibilityRole="button"
                onPress={() => updateInterval(-1)}
                style={styles.stepButton}>
                <Typography style={styles.stepSymbol}>−</Typography>
              </Pressable>
              <Typography style={styles.intervalValue}>{customConfig.interval}</Typography>
              <Pressable
                accessibilityLabel="Aumentar intervalo"
                accessibilityRole="button"
                onPress={() => updateInterval(1)}
                style={styles.stepButton}>
                <Typography style={styles.stepSymbol}>+</Typography>
              </Pressable>
            </View>

            <View style={styles.unitGroup}>
              {(
                [
                  { id: 'days', label: customConfig.interval === 1 ? 'dia' : 'dias' },
                  { id: 'weeks', label: customConfig.interval === 1 ? 'semana' : 'semanas' },
                ] as const
              ).map((unitOption) => {
                const activeUnit = customConfig.unit === unitOption.id;
                return (
                  <Pressable
                    accessibilityRole="radio"
                    accessibilityState={{ checked: activeUnit }}
                    key={unitOption.id}
                    onPress={() => toggleUnit(unitOption.id)}
                    style={[styles.unitButton, activeUnit && styles.unitButtonActive]}>
                    <Typography style={[styles.unitText, activeUnit && styles.unitTextActive]}>
                      {unitOption.label}
                    </Typography>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const createStyles = (colors: AppColors) =>
  StyleSheet.create({
  section: {
    width: '100%',
  },
  label: {
    minHeight: 20,
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.md,
    lineHeight: 19.6,
    letterSpacing: 0,
  },
  grid: {
    marginTop: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  option: {
    width: '48.5%',
    minHeight: 46,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: colors.semantic.surface,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  optionActive: {
    borderWidth: 1.5,
    borderColor: colors.semantic.actionPrimary,
    backgroundColor: colors.green[50],
  },
  optionText: {
    flex: 1,
    minWidth: 0,
    color: colors.semantic.textSecondary,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.md,
    lineHeight: 19.6,
    letterSpacing: 0,
  },
  optionTextActive: {
    color: colors.semantic.actionPrimary,
  },
  radio: {
    width: 16,
    height: 16,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.semantic.textMuted,
    backgroundColor: colors.semantic.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: {
    borderColor: colors.semantic.actionPrimary,
    backgroundColor: colors.semantic.actionPrimary,
  },
  customBox: {
    marginTop: 10,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: colors.semantic.surfaceSecondary,
    padding: 12,
    gap: 8,
  },
  customLabel: {
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.sm,
  },
  customControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  intervalStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.semantic.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    padding: 4,
    gap: 10,
  },
  stepButton: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    backgroundColor: colors.semantic.surfaceSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepSymbol: {
    color: colors.semantic.actionPrimary,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.base,
  },
  intervalValue: {
    minWidth: 20,
    textAlign: 'center',
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
  },
  unitGroup: {
    flex: 1,
    flexDirection: 'row',
    gap: 8,
  },
  unitButton: {
    flex: 1,
    minHeight: 40,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: colors.semantic.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  unitButtonActive: {
    borderWidth: 1.5,
    borderColor: colors.semantic.actionPrimary,
    backgroundColor: colors.green[50],
  },
  unitText: {
    color: colors.semantic.textSecondary,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.sm,
  },
  unitTextActive: {
    color: colors.semantic.actionPrimary,
  },
});
