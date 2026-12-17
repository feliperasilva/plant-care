import { useMemo } from 'react';
import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { Typography } from '@/components/ui/Typography';
import { type AppColors, radius, typography, useAppTheme } from '@/theme';

import type { WeatherDemo } from '../data/homeDemoData';

type WeatherPreviewCardProps = {
  weather: WeatherDemo;
};

export function WeatherPreviewCard({ weather }: WeatherPreviewCardProps) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const router = useRouter();

  return (
    <Pressable accessibilityRole="button" onPress={() => router.push('/weather')}>
      <Card style={styles.card}>
        <SymbolView
          accessibilityElementsHidden
          importantForAccessibility="no"
          name={{
            ios: 'cloud.sun.fill',
            android: 'partly_cloudy_day',
            web: 'partly_cloudy_day',
          }}
          size={32}
          tintColor={colors.green[600]}
        />

        <View style={styles.weatherDetails}>
          <Typography style={styles.title}>{weather.title}</Typography>
          <Typography style={styles.condition}>
            {weather.temperatureLabel} · {weather.conditionLabel}
          </Typography>
          <Typography style={styles.forecast}>{weather.forecastLabel}</Typography>
        </View>

        <SymbolView
          accessibilityElementsHidden
          importantForAccessibility="no"
          name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
          size={18}
          tintColor={colors.green[600]}
        />
      </Card>
    </Pressable>
  );
}

const createStyles = (colors: AppColors) =>
  StyleSheet.create({
  card: {
    width: '100%',
    height: 96,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    borderRadius: radius.xl,
    backgroundColor: colors.semantic.surfaceSecondary,
  },
  weatherDetails: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  title: {
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.md,
    lineHeight: typography.fontSize.md * 1.4,
    letterSpacing: typography.letterSpacing.normal,
  },
  condition: {
    color: colors.semantic.textSecondary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    lineHeight: typography.fontSize.sm * 1.5,
    letterSpacing: typography.letterSpacing.normal,
  },
  forecast: {
    color: colors.green[600],
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.sm,
    lineHeight: typography.fontSize.sm * 1.4,
    letterSpacing: typography.letterSpacing.normal,
  },
});
