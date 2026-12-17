import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { Typography } from '@/components/ui/Typography';
import { type AppColors, radius, spacing, typography, useAppTheme } from '@/theme';

type GardenSummaryCardProps = {
  plantsCount: string;
  tasksTodayCount: string;
};

export function GardenSummaryCard({
  plantsCount,
  tasksTodayCount,
}: GardenSummaryCardProps) {
  const { colors, isDark } = useAppTheme();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);

  return (
    <Card style={styles.card}>
      <Typography style={styles.title}>Visão geral do jardim</Typography>
      <View style={styles.metricsRow}>
        <SummaryMetric label="plantas cadastradas" value={plantsCount} />
        <View style={styles.divider} />
        <SummaryMetric label="tarefas para hoje" value={tasksTodayCount} />
      </View>
    </Card>
  );
}

type SummaryMetricProps = {
  label: string;
  value: string;
};

function SummaryMetric({ label, value }: SummaryMetricProps) {
  const { colors, isDark } = useAppTheme();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);

  return (
    <View style={styles.metric}>
      <Typography style={styles.metricValue}>{value}</Typography>
      <Typography color="textSecondary" style={styles.metricLabel}>
        {label}
      </Typography>
    </View>
  );
}

const createStyles = (colors: AppColors, isDark: boolean) =>
  StyleSheet.create({
  card: {
    width: '100%',
    minHeight: 117,
    padding: spacing.md,
    paddingHorizontal: '4.68%',
    borderWidth: 1,
    borderColor: isDark ? colors.green[200] : colors.green[100],
    borderRadius: radius.xl,
    backgroundColor: colors.green[50],
  },
  title: {
    color: colors.green[600],
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.sm,
    lineHeight: typography.fontSize.sm * 1.4,
    letterSpacing: typography.letterSpacing.normal,
    marginBottom: 12,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metric: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
  },
  metricValue: {
    color: isDark ? colors.semantic.textPrimary : colors.green[800],
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.fontSize['3xl'],
    lineHeight: typography.fontSize['3xl'] * typography.lineHeight.tight,
    letterSpacing: typography.letterSpacing.normal,
  },
  metricLabel: {
    width: '100%',
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    lineHeight: typography.fontSize.sm * typography.lineHeight.normal,
    letterSpacing: typography.letterSpacing.normal,
    textAlign: 'center',
  },
  divider: {
    width: 1,
    height: 44,
    marginHorizontal: '6.5%',
    backgroundColor: isDark ? colors.green[300] : 'rgba(183, 228, 199, 0.4)',
  },
});
