import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { Typography } from '@/components/ui/Typography';
import { type AppColors, radius, typography, useAppTheme } from '@/theme';

import { CareTaskCard } from './CareTaskCard';
import type { CareTaskDemo } from '../data/homeDemoData';

type TodayCareSectionProps = {
  careTasks: CareTaskDemo[];
  pendingTasksLabel: string;
};

export function TodayCareSection({
  careTasks,
  pendingTasksLabel,
}: TodayCareSectionProps) {
  const { colors, isDark } = useAppTheme();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);

  return (
    <View style={styles.section}>
      <View style={styles.headingRow}>
        <Typography style={styles.title}>Cuidados de hoje</Typography>
        <Typography style={styles.pendingCount}>{pendingTasksLabel}</Typography>
      </View>
      {careTasks.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Typography color="textSecondary" style={styles.emptyText}>
            Nenhum cuidado pendente para hoje. Suas plantas estão em dia!
          </Typography>
        </Card>
      ) : (
        <View style={styles.cards}>
          {careTasks.map((task) => (
            <CareTaskCard key={task.id} task={task} />
          ))}
        </View>
      )}
    </View>
  );
}

const createStyles = (colors: AppColors, isDark: boolean) =>
  StyleSheet.create({
  section: {
    marginTop: 20,
  },
  headingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  title: {
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.lg,
    lineHeight: typography.fontSize.lg * 1.4,
    letterSpacing: typography.letterSpacing.normal,
  },
  pendingCount: {
    color: isDark ? colors.green[600] : colors.semantic.textMuted,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.sm,
    lineHeight: typography.fontSize.sm * 1.4,
    letterSpacing: typography.letterSpacing.normal,
  },
  cards: {
    gap: 12,
  },
  emptyCard: {
    padding: 16,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    borderRadius: radius.xl,
    backgroundColor: colors.semantic.surfaceSecondary,
  },
  emptyText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    lineHeight: typography.fontSize.sm * 1.5,
  },
});
