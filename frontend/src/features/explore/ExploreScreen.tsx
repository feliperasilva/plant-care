import { SymbolView } from 'expo-symbols';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Card } from '@/components/ui/Card';
import { Typography } from '@/components/ui/Typography';
import { HomeBottomNavigation } from '@/features/home/components/HomeBottomNavigation';
import { colors, radius, spacing, typography } from '@/theme';

import { EXPLORE_FLORISTS_DEMO } from './data/floristsDemoData';

export function ExploreScreen() {
  const router = useRouter();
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

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.navigate('/');
  };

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
        <View style={styles.header}>
          <Pressable
            accessibilityLabel="Voltar para a Home"
            accessibilityRole="button"
            hitSlop={8}
            onPress={handleBack}
            style={styles.backButton}>
            <SymbolView
              name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
              size={22}
              tintColor={colors.green[800]}
            />
          </Pressable>
          <Typography accessibilityRole="header" style={styles.pageTitle}>
            Floriculturas
          </Typography>
        </View>

        <Typography color="textSecondary" style={styles.subtitle}>
          Encontre lojas e descubra seus produtos
        </Typography>

        <View style={styles.searchContainer}>
          <SymbolView
            name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
            size={18}
            tintColor={colors.green[800]}
          />
          <TextInput
            accessibilityLabel="Buscar floricultura pelo nome"
            autoCapitalize="none"
            autoCorrect={false}
            onChangeText={setSearchQuery}
            placeholder="Buscar floricultura pelo nome"
            placeholderTextColor={colors.semantic.textMuted}
            returnKeyType="search"
            style={styles.searchInput}
            value={searchQuery}
          />
          {searchQuery.length > 0 ? (
            <Pressable
              accessibilityLabel="Limpar busca"
              accessibilityRole="button"
              hitSlop={8}
              onPress={() => setSearchQuery('')}
              style={styles.clearButton}>
              <SymbolView
                name={{ ios: 'xmark.circle.fill', android: 'cancel', web: 'cancel' }}
                size={18}
                tintColor={colors.semantic.textMuted}
              />
            </Pressable>
          ) : null}
        </View>

        <View style={styles.sectionHeader}>
          <Typography style={styles.sectionTitle}>Lojas disponíveis</Typography>
          <Typography color="textMuted" style={styles.countText}>
            {countLabel}
          </Typography>
        </View>

        {filteredFlorists.length === 0 ? (
          <View style={styles.emptyCard}>
            <Typography style={styles.emptyTitle}>Nenhuma floricultura encontrada</Typography>
            <Typography color="textSecondary" style={styles.emptyDescription}>
              Tente buscar por outro nome ou limpe o filtro.
            </Typography>
          </View>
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

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.semantic.surface,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  header: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    width: 44,
    height: 44,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  pageTitle: {
    marginLeft: 8,
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize['2xl'],
    lineHeight: 31.2,
    letterSpacing: typography.letterSpacing.normal,
  },
  subtitle: {
    marginTop: 8,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    lineHeight: 21,
    letterSpacing: typography.letterSpacing.normal,
  },
  searchContainer: {
    marginTop: 16,
    minHeight: 52,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: colors.semantic.surface,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    paddingVertical: 12,
  },
  clearButton: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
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
  emptyCard: {
    marginTop: 12,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: colors.semantic.surfaceSecondary,
    padding: 20,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
  },
  emptyDescription: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    textAlign: 'center',
  },
});
