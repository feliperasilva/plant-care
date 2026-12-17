import { useMemo } from 'react';
import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Typography } from '@/components/ui/Typography';
import { type AppColors, radius, typography, useAppTheme } from '@/theme';

export type BottomNavTabId = 'home' | 'plants' | 'explore' | 'weather' | 'profile';

type HomeBottomNavigationProps = {
  bottomInset: number;
  activeTab?: BottomNavTabId;
};

const tabs = [
  {
    id: 'home' as const,
    label: 'Início',
    route: '/' as const,
    name: { ios: 'house.fill', android: 'home', web: 'home' },
    iconSize: 21,
  },
  {
    id: 'plants' as const,
    label: 'Minhas plantas',
    route: '/plants' as const,
    name: { ios: 'leaf.fill', android: 'eco', web: 'eco' },
    iconSize: 21,
  },
  {
    id: 'explore' as const,
    label: 'Explorar',
    route: '/explore' as const,
    name: { ios: 'safari', android: 'explore', web: 'explore' },
    iconSize: 24,
  },
  {
    id: 'weather' as const,
    label: 'Clima',
    route: '/weather' as const,
    name: { ios: 'cloud.sun.fill', android: 'partly_cloudy_day', web: 'partly_cloudy_day' },
    iconSize: 21,
  },
  {
    id: 'profile' as const,
    label: 'Perfil',
    route: '/profile' as const,
    name: { ios: 'person.crop.circle.fill', android: 'person', web: 'person' },
    iconSize: 21,
  },
] as const;

export function HomeBottomNavigation({
  bottomInset,
  activeTab = 'home',
}: HomeBottomNavigationProps) {
  const { colors, isDark } = useAppTheme();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);
  const router = useRouter();
  const { width } = useWindowDimensions();
  const labelFontSize =
    typography.fontSize.xs * (width < 340 ? 0.85 : width < 390 ? 0.9 : 1);

  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.navigation,
        {
          paddingBottom: Math.max(18, bottomInset),
          paddingHorizontal: width < 360 ? 0 : 10,
        },
      ]}>
      {tabs.map((tab) => {
        const isSelected = tab.id === activeTab;
        const tintColor = isSelected ? colors.green[600] : colors.neutral.gray600;

        return (
          <Pressable
            key={tab.label}
            accessibilityLabel={tab.label}
            accessibilityRole="tab"
            accessibilityState={{ selected: isSelected }}
            aria-selected={isSelected}
            onPress={() => {
              if (tab.route && !isSelected) {
                router.navigate(tab.route);
              }
            }}
            style={styles.tab}>
            <View
              style={[
                styles.iconContainer,
                isSelected && styles.selectedIconContainer,
              ]}>
              <SymbolView name={tab.name} size={tab.iconSize} tintColor={tintColor} />
            </View>
            <Typography
              style={[
                styles.label,
                {
                  color: tintColor,
                  fontSize: labelFontSize,
                  lineHeight: labelFontSize * 1.4,
                },
              ]}>
              {tab.label}
            </Typography>
          </Pressable>
        );
      })}
    </View>
  );
}

const createStyles = (colors: AppColors, isDark: boolean) =>
  StyleSheet.create({
  navigation: {
    minHeight: 82,
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: isDark ? colors.semantic.border : colors.neutral.gray200,
    paddingTop: 8,
    backgroundColor: isDark ? colors.semantic.surfaceSecondary : colors.semantic.surface,
  },
  tab: {
    flex: 1,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  iconContainer: {
    width: 50,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.xl,
  },
  selectedIconContainer: {
    backgroundColor: colors.green[100],
  },
  label: {
    fontFamily: typography.fontFamily.medium,
    letterSpacing: typography.letterSpacing.normal,
  },
});
