import { StyleSheet, View } from 'react-native';

import { Typography } from '@/components/ui/Typography';
import { colors, typography } from '@/theme';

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
  return (
    <View style={styles.section}>
      <View style={styles.headingRow}>
        <Typography style={styles.title}>Cuidados de hoje</Typography>
        <Typography style={styles.pendingCount}>{pendingTasksLabel}</Typography>
      </View>
      <View style={styles.cards}>
        {careTasks.map((task) => (
          <CareTaskCard key={task.id} task={task} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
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
    color: colors.semantic.textMuted,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.sm,
    lineHeight: typography.fontSize.sm * 1.4,
    letterSpacing: typography.letterSpacing.normal,
  },
  cards: {
    gap: 12,
  },
});
