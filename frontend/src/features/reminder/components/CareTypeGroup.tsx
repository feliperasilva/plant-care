import { useMemo } from 'react';
import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, View } from 'react-native';

import { Typography } from '@/components/ui/Typography';
import { type AppColors, typography, useAppTheme } from '@/theme';

import { CARE_OPTIONS } from '../data/reminderOptions';
import type { CareType } from '../types';

interface CareTypeGroupProps {
  value: CareType;
  onChange: (value: CareType) => void;
}

export function CareTypeGroup({ value, onChange }: CareTypeGroupProps) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <View style={styles.section}>
      <Typography style={styles.label}>Tipo de cuidado</Typography>
      <View accessibilityRole="radiogroup" style={styles.grid}>
        {CARE_OPTIONS.map((option) => {
          const active = value === option.id;
          return (
            <Pressable
              accessibilityLabel={option.label}
              accessibilityRole="radio"
              accessibilityState={{ checked: active }}
              key={option.id}
              onPress={() => onChange(option.id)}
              style={[styles.card, active && styles.cardActive]}>
              <SymbolView
                name={{
                  ios: option.iosSymbol,
                  android: option.materialSymbol,
                  web: option.materialSymbol,
                }}
                size={22}
                tintColor={colors.semantic.actionPrimary}
              />
              <Typography style={[styles.text, active && styles.activeText]}>
                {option.label}
              </Typography>
            </Pressable>
          );
        })}
      </View>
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
    gap: 10,
  },
  card: {
    flex: 1,
    minHeight: 72,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: colors.semantic.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 6,
    gap: 6,
  },
  cardActive: {
    borderWidth: 1.5,
    borderColor: colors.semantic.actionPrimary,
    backgroundColor: colors.semantic.actionSecondary,
  },
  text: {
    color: colors.semantic.textSecondary,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
    lineHeight: 16.8,
    letterSpacing: 0,
  },
  activeText: {
    color: colors.semantic.actionPrimary,
  },
});
