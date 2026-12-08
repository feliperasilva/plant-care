import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { Typography } from '@/components/ui/Typography';
import { colors, radius, typography } from '@/theme';

import type { CareTaskDemo } from '../data/homeDemoData';

type CareTaskCardProps = {
  task: CareTaskDemo;
};

const taskIcons = {
  watering: { ios: 'drop.fill', android: 'water_drop', web: 'water_drop' },
  misting: {
    ios: 'sprinkler.and.droplets',
    android: 'sprinkler',
    web: 'sprinkler',
  },
} as const;

export function CareTaskCard({ task }: CareTaskCardProps) {
  return (
    <Card style={styles.card}>
      <Image
        accessibilityLabel={`Foto de ${task.plantName}`}
        contentFit="cover"
        source={task.imageSource}
        style={styles.photo}
      />

      <View style={styles.textColumn}>
        <Typography style={styles.plantName}>{task.plantName}</Typography>
        <Typography color="textSecondary" style={styles.taskLabel}>
          {task.taskLabel}
        </Typography>
      </View>

      <SymbolView
        name={taskIcons[task.kind]}
        size={16}
        tintColor={colors.semantic.actionPrimary}
      />

      <View
        accessible={false}
        importantForAccessibility="no"
        style={styles.chevronContainer}>
        <SymbolView
          name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
          size={18}
          tintColor={colors.neutral.gray600}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    height: 80,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    borderRadius: radius.xl,
    backgroundColor: colors.semantic.surface,
  },
  photo: {
    width: 50,
    height: 52,
    flexShrink: 0,
    borderRadius: 10,
  },
  textColumn: {
    flex: 1,
    gap: 4,
  },
  plantName: {
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.md,
    lineHeight: typography.fontSize.md * 1.4,
    letterSpacing: typography.letterSpacing.normal,
  },
  taskLabel: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    lineHeight: typography.fontSize.sm * typography.lineHeight.normal,
    letterSpacing: typography.letterSpacing.normal,
  },
  chevronContainer: {
    width: 32,
    height: 44,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
