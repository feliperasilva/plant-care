import { useMemo } from 'react';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { Typography } from '@/components/ui/Typography';
import { type AppColors, radius, typography, useAppTheme } from '@/theme';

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
  fertilizing: { ios: 'leaf.fill', android: 'eco', web: 'eco' },
  pruning: { ios: 'scissors', android: 'content_cut', web: 'content_cut' },
  repotting: { ios: 'leaf.arrow.triangle.circlepath', android: 'yard', web: 'yard' },
  other: { ios: 'sparkles', android: 'spa', web: 'spa' },
} as const;

export function CareTaskCard({ task }: CareTaskCardProps) {
  const { colors, isDark } = useAppTheme();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);
  const router = useRouter();

  const handlePress = () => {
    if (!task.plantId) {
      return;
    }
    router.push({ pathname: '/plant-detail', params: { id: task.plantId } });
  };

  return (
    <Pressable
      accessibilityHint="Abre os detalhes da planta para concluir este cuidado"
      accessibilityLabel={`${task.plantName}: ${task.taskLabel}`}
      accessibilityRole="button"
      disabled={!task.plantId}
      onPress={handlePress}
      style={({ pressed }) => [pressed && styles.pressed]}>
      <Card style={styles.card}>
        <Image
          accessibilityLabel={`Foto de ${task.plantName}`}
          contentFit="cover"
          contentPosition="center"
          source={task.imageUri ? { uri: task.imageUri } : task.imageSource}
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
    </Pressable>
  );
}

const createStyles = (colors: AppColors, isDark: boolean) =>
  StyleSheet.create({
  pressed: {
    opacity: 0.9,
  },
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
    backgroundColor: isDark ? colors.semantic.surfaceSecondary : colors.semantic.surface,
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
