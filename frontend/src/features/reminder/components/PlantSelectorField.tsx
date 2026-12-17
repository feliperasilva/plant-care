import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Typography } from '@/components/ui/Typography';
import { type AppColors, radius, spacing, typography, useAppTheme } from '@/theme';

import type { PlantOption } from '../types';

interface PlantSelectorFieldProps {
  plants: readonly PlantOption[];
  selectedPlantId: string;
  onSelectPlant: (plantId: string) => void;
  error?: string | null;
  disabled?: boolean;
}

export function PlantSelectorField({
  plants,
  selectedPlantId,
  onSelectPlant,
  error,
  disabled = false,
}: PlantSelectorFieldProps) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [expanded, setExpanded] = useState(false);

  const selectedPlant = plants.find((plant) => plant.id === selectedPlantId);
  const displayLabel = selectedPlant ? selectedPlant.name : 'Selecionar planta';

  return (
    <View style={styles.section}>
      <Typography style={styles.label}>Planta</Typography>
      <Pressable
        accessibilityHint={
          disabled
            ? 'A planta do lembrete não pode ser alterada durante a edição'
            : 'Expande ou recolhe a lista de plantas para selecionar'
        }
        accessibilityLabel={`Planta selecionada: ${displayLabel}`}
        accessibilityRole="button"
        accessibilityState={{ disabled, expanded: disabled ? false : expanded }}
        disabled={disabled}
        onPress={() => {
          if (!disabled) {
            setExpanded((current) => !current);
          }
        }}
        style={[styles.field, Boolean(error) && styles.fieldError]}>
        <SymbolView
          name={{ ios: 'leaf', android: 'eco', web: 'eco' }}
          size={22}
          tintColor={colors.semantic.actionPrimary}
        />
        <Typography
          numberOfLines={1}
          style={[styles.fieldValue, !selectedPlant && styles.placeholderValue]}>
          {displayLabel}
        </Typography>
        {!disabled ? (
          <SymbolView
            name={
              expanded
                ? { ios: 'chevron.up', android: 'expand_less', web: 'expand_less' }
                : { ios: 'chevron.down', android: 'expand_more', web: 'expand_more' }
            }
            size={16}
            tintColor={colors.semantic.actionPrimary}
          />
        ) : null}
      </Pressable>

      {expanded ? (
        <View style={styles.dropdown}>
          {plants.length === 0 ? (
            <View style={styles.emptyState}>
              <Typography color="textSecondary" style={styles.emptyText}>
                Nenhuma planta cadastrada.
              </Typography>
            </View>
          ) : (
            plants.map((plant, index) => {
              const isSelected = plant.id === selectedPlantId;
              const isLast = index === plants.length - 1;
              return (
                <Pressable
                  accessibilityRole="radio"
                  accessibilityState={{ checked: isSelected }}
                  key={plant.id}
                  onPress={() => {
                    onSelectPlant(plant.id);
                    setExpanded(false);
                  }}
                  style={[
                    styles.optionRow,
                    !isLast && styles.optionDivider,
                    isSelected && styles.optionRowActive,
                  ]}>
                  <Typography
                    style={[styles.optionName, isSelected && styles.optionNameActive]}>
                    {plant.name}
                  </Typography>
                  {isSelected ? (
                    <SymbolView
                      name={{ ios: 'checkmark', android: 'check', web: 'check' }}
                      size={16}
                      tintColor={colors.semantic.actionPrimary}
                    />
                  ) : null}
                </Pressable>
              );
            })
          )}
        </View>
      ) : null}
      {error ? (
        <Typography accessibilityRole="alert" style={styles.errorText}>
          {error}
        </Typography>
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
  field: {
    minHeight: 52,
    marginTop: 8,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: colors.semantic.surfaceSecondary,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 12,
  },
  fieldError: {
    borderColor: colors.error[500],
  },
  errorText: {
    marginTop: spacing.xs,
    marginLeft: spacing.xs,
    color: colors.error[700],
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.sm,
    lineHeight: 16,
  },
  fieldValue: {
    flex: 1,
    minWidth: 0,
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    lineHeight: 21,
    letterSpacing: 0,
  },
  placeholderValue: {
    color: colors.semantic.textMuted,
  },
  dropdown: {
    marginTop: 6,
    backgroundColor: colors.semantic.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  optionRow: {
    minHeight: 46,
    paddingHorizontal: 4,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  optionDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral.gray200,
  },
  optionRowActive: {
    borderRadius: radius.md,
    paddingHorizontal: 10,
    backgroundColor: colors.green[50],
  },
  optionName: {
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    lineHeight: 21,
  },
  optionNameActive: {
    color: colors.semantic.actionPrimary,
    fontFamily: typography.fontFamily.semibold,
  },
  emptyState: {
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    textAlign: 'center',
  },
});
