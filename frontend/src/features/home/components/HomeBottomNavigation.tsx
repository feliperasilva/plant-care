import { SymbolView } from 'expo-symbols';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Typography } from '@/components/ui/Typography';
import { colors, radius, typography } from '@/theme';

type ActiveTabKey = 'home' | 'explore';

type HomeBottomNavigationProps = {
  bottomInset: number;
  activeTab?: ActiveTabKey;
};

const tabs = [
  {
    key: 'home',
    label: 'Início',
    name: { ios: 'house.fill', android: 'home', web: 'home' },
    iconSize: 21,
    route: '/' as const,
  },
  {
    key: 'plants',
    label: 'Minhas plantas',
    name: { ios: 'leaf.fill', android: 'eco', web: 'eco' },
    iconSize: 21,
    route: null,
  },
  {
    key: 'explore',
    label: 'Explorar',
    name: { ios: 'safari', android: 'explore', web: 'explore' },
    iconSize: 24,
    route: '/explore' as const,
  },
  {
    key: 'weather',
    label: 'Clima',
    name: { ios: 'cloud.sun.fill', android: 'partly_cloudy_day', web: 'partly_cloudy_day' },
    iconSize: 21,
    route: null,
  },
  {
    key: 'profile',
    label: 'Perfil',
    name: { ios: 'person.crop.circle.fill', android: 'person', web: 'person' },
    iconSize: 21,
    route: null,
  },
] as const;

export function HomeBottomNavigation({
  bottomInset,
  activeTab = 'home',
}: HomeBottomNavigationProps) {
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
        const selected = tab.key === activeTab;
        const tintColor = selected ? colors.green[600] : colors.neutral.gray600;

        return (
          <Pressable
            key={tab.label}
            accessibilityLabel={tab.label}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            aria-selected={selected}
            onPress={() => {
              if (tab.route && !selected) {
                router.navigate(tab.route);
              }
            }}
            style={styles.tab}>
            <View
              style={[
                styles.iconContainer,
                selected && styles.selectedIconContainer,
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

const styles = StyleSheet.create({
  navigation: {
    minHeight: 82,
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: colors.neutral.gray200,
    paddingTop: 8,
    backgroundColor: colors.semantic.surface,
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
