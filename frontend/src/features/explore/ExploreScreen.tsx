import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Card } from '@/components/ui/Card';
import { Typography } from '@/components/ui/Typography';
import { HomeBottomNavigation } from '@/features/home/components/HomeBottomNavigation';
import { type AppColors, radius, spacing, typography, useAppTheme } from '@/theme';

import { ExploreHeader } from './components/ExploreHeader';
import { FloristsEmptyState } from './components/FloristsEmptyState';
import { EXPLORE_FLORISTS_DEMO } from './data/floristsDemoData';

export function ExploreScreen() {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const [searchQuery, setSearchQuery] = useState('');

  const filteredFlorists = useMemo(() => {
    const normalized = searchQuery.trim().toLowerCase();
    if (!normalized) {
      return EXPLORE_FLORISTS_DEMO;
    }

    return EXPLORE_FLORISTS_DEMO.filter((florist) =>
      florist.name.toLowerCase().includes(normalized)
    );
  }, [searchQuery]);

  const countLabel =
    filteredFlorists.length === 1
      ? '1 floricultura'
      : `${filteredFlorists.length} floriculturas`;

  return (
    <View style={styles.screen}>
      <ScrollView
        bounces={false}
        contentContainerStyle={[
          styles.content,
          { paddingTop: Math.max(44, insets.top) },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <ExploreHeader onChangeSearchQuery={setSearchQuery} searchQuery={searchQuery} />

        <View style={styles.sectionHeader}>
          <Typography style={styles.sectionTitle}>Lojas disponíveis</Typography>
          <Typography color="textMuted" style={styles.countText}>
            {countLabel}
          </Typography>
        </View>

        {filteredFlorists.length === 0 ? (
          <FloristsEmptyState
            description="Tente buscar por outro nome ou limpe o filtro."
            title="Nenhuma floricultura encontrada"
          />
        ) : (
          <View style={styles.list}>
            {filteredFlorists.map((florist) => (
              <Card key={florist.id} style={styles.floristCard}>
                <View
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                  style={styles.floristIcon}>
                  <SymbolView
                    name={{
                      ios: 'house.fill',
                      android: 'home_and_garden',
                      web: 'home_and_garden',
                    }}
                    size={26}
                    tintColor={colors.green[600]}
                  />
                </View>

                <View style={styles.floristDetails}>
                  <Typography style={styles.floristName}>{florist.name}</Typography>
                  <View style={styles.locationRow}>
                    <SymbolView
                      name={{
                        ios: 'mappin.and.ellipse',
                        android: 'location_on',
                        web: 'location_on',
                      }}
                      size={15}
                      tintColor={colors.green[600]}
                    />
                    <Typography style={styles.location}>{florist.locationLabel}</Typography>
                  </View>
                </View>

                <View
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                  style={styles.arrowContainer}>
                  <SymbolView
                    name={{ ios: 'arrow.right', android: 'arrow_forward', web: 'arrow_forward' }}
                    size={20}
                    tintColor={colors.green[600]}
                  />
                </View>
              </Card>
            ))}
          </View>
        )}

        <Typography style={styles.disclosure}>Dados fictícios para demonstração.</Typography>
      </ScrollView>

      <HomeBottomNavigation activeTab="explore" bottomInset={insets.bottom} />
    </View>
  );
}

const createStyles = (colors: AppColors) =>
  StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.semantic.surface,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  sectionHeader: {
    marginTop: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  sectionTitle: {
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.lg,
    lineHeight: 25.2,
    letterSpacing: typography.letterSpacing.normal,
  },
  countText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    lineHeight: 18,
  },
  list: {
    marginTop: 12,
    gap: 12,
  },
  floristCard: {
    width: '100%',
    minHeight: 80,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    borderRadius: radius.xl,
    backgroundColor: colors.semantic.surface,
  },
  floristIcon: {
    width: 52,
    height: 52,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.lg,
    backgroundColor: colors.green[100],
  },
  floristDetails: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  floristName: {
    color: colors.green[800],
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.md,
    lineHeight: 19.6,
    letterSpacing: typography.letterSpacing.normal,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  location: {
    color: colors.neutral.gray600,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    lineHeight: 18,
  },
  arrowContainer: {
    width: 36,
    height: 36,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.lg,
    backgroundColor: colors.green[100],
  },
  disclosure: {
    marginTop: 12,
    color: colors.neutral.gray600,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.xs,
    lineHeight: 15,
  },
});
