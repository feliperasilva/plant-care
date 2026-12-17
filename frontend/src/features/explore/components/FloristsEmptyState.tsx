import { useMemo } from 'react';
import { SymbolView } from 'expo-symbols';
import { StyleSheet, View } from 'react-native';

import { Typography } from '@/components/ui/Typography';
import { type AppColors, radius, typography, useAppTheme } from '@/theme';

interface FloristsEmptyStateProps {
  title?: string;
  description?: string;
}

export function FloristsEmptyState({
  title = 'Ainda não há floriculturas disponíveis',
  description = 'Volte em breve para descobrir lojas e explorar seus produtos.',
}: FloristsEmptyStateProps) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={styles.card}>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no"
        style={styles.iconContainer}>
        <SymbolView
          name={{ ios: 'shippingbox', android: 'inventory_2', web: 'inventory_2' }}
          size={22}
          tintColor={colors.semantic.actionPrimary}
        />
      </View>

      <Typography style={styles.title}>{title}</Typography>
      <Typography color="textSecondary" style={styles.description}>
        {description}
      </Typography>
    </View>
  );
}

const createStyles = (colors: AppColors) =>
  StyleSheet.create({
  card: {
    marginTop: 24,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: colors.semantic.surface,
    paddingHorizontal: 24,
    paddingVertical: 28,
    alignItems: 'center',
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: radius.lg,
    backgroundColor: colors.green[100],
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.lg,
    lineHeight: 25.2,
    textAlign: 'center',
  },
  description: {
    marginTop: 8,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    lineHeight: 21,
    textAlign: 'center',
    maxWidth: 280,
  },
});
