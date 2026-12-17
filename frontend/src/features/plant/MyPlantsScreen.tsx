import { Image } from 'expo-image';
import { useFocusEffect, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { FeedbackBanner } from '@/components/ui/FeedbackBanner';
import { Typography } from '@/components/ui/Typography';
import { useAuth } from '@/features/auth/AuthContext';
import { HomeBottomNavigation } from '@/features/home/components/HomeBottomNavigation';
import { toApiError } from '@/services/api/errors';
import {
  listPlants,
  type PlantDto,
  type PlantEnvironment,
  type PlantHealthFilter,
} from '@/services/plants/plantsApi';
import { type AppColors, radius, spacing, typography, useAppTheme } from '@/theme';

import { hydrateLocalPlantPhotos, useLocalPlantPhotos } from './plantPhotoStore';

const HEALTH_FILTERS: readonly { id: PlantHealthFilter; label: string }[] = [
  { id: 'ALL', label: 'Todas' },
  { id: 'NEEDS_CARE', label: 'Precisam de cuidados' },
  { id: 'HEALTHY', label: 'Saudáveis' },
];

const ENVIRONMENT_LABELS: Record<PlantEnvironment, string> = {
  INDOOR: 'Ambiente interno',
  OUTDOOR: 'Ambiente externo',
  BOTH: 'Interno e externo',
};

export function MyPlantsScreen() {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isAuthenticated, isRestoring } = useAuth();
  const localPlantPhotos = useLocalPlantPhotos();

  const [plants, setPlants] = useState<PlantDto[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [healthFilter, setHealthFilter] = useState<PlantHealthFilter>('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 250);

    return () => clearTimeout(timer);
  }, [search]);

  const loadPlants = useCallback(
    async (mode: 'initial' | 'refresh' = 'initial') => {
      if (isRestoring || !isAuthenticated) {
        return;
      }

      const currentRequestId = ++requestIdRef.current;

      if (mode === 'refresh') {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setErrorMessage(null);

      try {
        const [result] = await Promise.all([
          listPlants({
            page: 1,
            limit: 50,
            search: debouncedSearch,
            health: healthFilter,
          }),
          hydrateLocalPlantPhotos(),
        ]);

        if (currentRequestId !== requestIdRef.current) {
          return;
        }

        setPlants(result.items);
        setTotalCount(result.meta.total);
      } catch (error) {
        if (currentRequestId !== requestIdRef.current) {
          return;
        }

        setErrorMessage(
          toApiError(error, 'Não foi possível carregar suas plantas. Tente novamente.').message
        );
      } finally {
        if (currentRequestId === requestIdRef.current) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [debouncedSearch, healthFilter, isAuthenticated, isRestoring]
  );

  useEffect(() => {
    if (!isRestoring && !isAuthenticated) {
      router.replace('/login');
    }
  }, [isAuthenticated, isRestoring, router]);

  useFocusEffect(
    useCallback(() => {
      void loadPlants('initial');
    }, [loadPlants])
  );

  const handleBack = () => {
    router.navigate('/');
  };

  const countLabel = `${totalCount} na lista`;

  return (
    <View style={styles.screen}>
      <View style={styles.bodyContainer}>
        <ScrollView
          contentContainerStyle={[
            styles.content,
            {
              paddingTop: Math.max(44, insets.top),
              paddingBottom: 88,
            },
          ]}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            colors={[colors.semantic.actionPrimary]}
            onRefresh={() => void loadPlants('refresh')}
            refreshing={isRefreshing}
            tintColor={colors.semantic.actionPrimary}
          />
        }
        showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <Pressable
            accessibilityLabel="Voltar para a Home"
            accessibilityRole="button"
            hitSlop={8}
            onPress={handleBack}
            style={styles.backButton}>
            <SymbolView
              accessibilityElementsHidden
              importantForAccessibility="no"
              name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
              size={20}
              tintColor={colors.semantic.actionPrimary}
            />
          </Pressable>
          <Typography accessibilityRole="header" style={styles.title}>
            Minhas plantas
          </Typography>
          <View style={styles.countBadge}>
            <Typography style={styles.countBadgeText}>{countLabel}</Typography>
          </View>
        </View>

        <Typography style={styles.subtitle}>
          Gerencie suas plantas e acompanhe seus cuidados.
        </Typography>

        <View style={styles.searchBox}>
          <SymbolView
            accessibilityElementsHidden
            importantForAccessibility="no"
            name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
            size={18}
            tintColor={colors.semantic.textMuted}
          />
          <TextInput
            accessibilityLabel="Buscar planta"
            autoCapitalize="none"
            autoCorrect={false}
            onChangeText={setSearch}
            placeholder="Buscar planta..."
            placeholderTextColor={colors.semantic.textMuted}
            returnKeyType="search"
            selectionColor={colors.semantic.actionPrimary}
            style={styles.searchInput}
            underlineColorAndroid="transparent"
            value={search}
          />
        </View>

        <ScrollView
          horizontal
          contentContainerStyle={styles.filtersRow}
          showsHorizontalScrollIndicator={false}>
          {HEALTH_FILTERS.map((filter) => {
            const isSelected = healthFilter === filter.id;
            return (
              <Pressable
                key={filter.id}
                accessibilityRole="tab"
                accessibilityState={{ selected: isSelected }}
                onPress={() => setHealthFilter(filter.id)}
                style={[styles.filterChip, isSelected && styles.filterChipSelected]}>
                <Typography
                  style={[styles.filterLabel, isSelected && styles.filterLabelSelected]}>
                  {filter.label}
                </Typography>
              </Pressable>
            );
          })}
        </ScrollView>

        <FeedbackBanner message={errorMessage} variant="error" />

        {isLoading && !isRefreshing ? (
          <View style={styles.loadingState}>
            <ActivityIndicator color={colors.semantic.actionPrimary} size="large" />
            <Typography color="textSecondary" style={styles.loadingText}>
              Carregando suas plantas...
            </Typography>
          </View>
        ) : errorMessage && plants.length === 0 ? (
          <View style={styles.retryWrapper}>
            <Button onPress={() => void loadPlants('initial')} title="Tentar novamente" />
          </View>
        ) : plants.length === 0 ? (
          <View style={styles.emptyCard}>
            <Typography style={styles.emptyTitle}>Nenhuma planta encontrada</Typography>
            <Typography color="textSecondary" style={styles.emptySubtitle}>
              {debouncedSearch || healthFilter !== 'ALL'
                ? 'Tente ajustar a busca ou o filtro selecionado.'
                : 'Cadastre sua primeira planta para começar a acompanhar seus cuidados.'}
            </Typography>
            {!debouncedSearch && healthFilter === 'ALL' ? (
              <Button
                onPress={() => router.push('/add-plant')}
                style={styles.emptyCtaButton}
                title="Adicionar planta"
              />
            ) : null}
          </View>
        ) : (
          <View style={styles.list}>
            {plants.map((plant) => {
              const needsCare = plant.healthStatus === 'NEEDS_CARE';
              const secondaryLine = plant.species ?? ENVIRONMENT_LABELS[plant.environment];
              const tertiaryLine = plant.location
                ? plant.location
                : ENVIRONMENT_LABELS[plant.environment];

              return (
                <Pressable
                  key={plant.id}
                  accessibilityRole="button"
                  onPress={() =>
                    router.push({ pathname: '/plant-detail', params: { id: plant.id } })
                  }
                  style={({ pressed }) => [styles.plantCard, pressed && styles.plantCardPressed]}>
                  {(localPlantPhotos[plant.id] ?? plant.photoUrl) ? (
                    <Image
                      accessibilityLabel={plant.name}
                      contentFit="cover"
                      contentPosition="center"
                      source={{ uri: (localPlantPhotos[plant.id] ?? plant.photoUrl) ?? '' }}
                      style={styles.thumbnail}
                    />
                  ) : (
                    <View style={styles.thumbnailFallback}>
                      <SymbolView
                        accessibilityElementsHidden
                        importantForAccessibility="no"
                        name={{ ios: 'leaf.fill', android: 'eco', web: 'eco' }}
                        size={26}
                        tintColor={colors.semantic.actionPrimary}
                      />
                    </View>
                  )}

                  <View style={styles.plantInfo}>
                    <Typography numberOfLines={1} style={styles.plantName}>
                      {plant.name}
                    </Typography>
                    <Typography numberOfLines={1} style={styles.plantSpecies}>
                      {secondaryLine}
                    </Typography>
                    <Typography numberOfLines={1} style={styles.plantCareMeta}>
                      {tertiaryLine}
                    </Typography>
                    <View style={styles.statusRow}>
                      <View
                        style={[
                          styles.statusDot,
                          {
                            backgroundColor: needsCare
                              ? colors.warning[500]
                              : colors.semantic.actionPrimary,
                          },
                        ]}
                      />
                      <Typography style={styles.statusText}>
                        {needsCare ? 'Precisa de atenção' : 'Saudável'}
                      </Typography>
                    </View>
                  </View>

                  <SymbolView
                    accessibilityElementsHidden
                    importantForAccessibility="no"
                    name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
                    size={16}
                    tintColor={colors.semantic.actionPrimary}
                  />
                </Pressable>
              );
            })}
          </View>
        )}
        </ScrollView>

        <View pointerEvents="box-none" style={styles.floatingAction}>
          <Pressable
            accessibilityLabel="Adicionar planta"
            accessibilityRole="button"
            onPress={() => router.push('/add-plant')}
            style={({ pressed }) => [styles.addButton, pressed && styles.addButtonPressed]}>
            <SymbolView
              accessibilityElementsHidden
              importantForAccessibility="no"
              name={{ ios: 'plus', android: 'add', web: 'add' }}
              size={20}
              tintColor={colors.semantic.textInverse}
            />
            <Typography style={styles.addButtonText}>Adicionar planta</Typography>
          </Pressable>
        </View>
      </View>

      <HomeBottomNavigation activeTab="plants" bottomInset={insets.bottom} />
    </View>
  );
}

const createStyles = (colors: AppColors) =>
  StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.semantic.surface,
  },
  bodyContainer: {
    flex: 1,
    position: 'relative',
  },
  content: {
    paddingHorizontal: spacing.lg,
  },
  headerRow: {
    width: '100%',
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    width: 36,
    height: 40,
    marginLeft: -8,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    marginLeft: 6,
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize['2xl'],
    lineHeight: 31.2,
    letterSpacing: 0,
  },
  countBadge: {
    marginLeft: 'auto',
    backgroundColor: colors.green[50],
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
  },
  countBadgeText: {
    color: colors.semantic.actionPrimary,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.sm,
    lineHeight: 16.8,
    letterSpacing: 0,
  },
  subtitle: {
    marginTop: 8,
    color: colors.semantic.textSecondary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    lineHeight: 21,
    letterSpacing: 0,
  },
  searchBox: {
    marginTop: 16,
    minHeight: 48,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: colors.semantic.surfaceSecondary,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 0,
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    lineHeight: 21,
    letterSpacing: 0,
  },
  filtersRow: {
    marginTop: 14,
    gap: 8,
    paddingRight: spacing.xs,
  },
  filterChip: {
    minHeight: 40,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: colors.semantic.surfaceSecondary,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterChipSelected: {
    borderWidth: 1.5,
    borderColor: colors.semantic.actionPrimary,
    backgroundColor: colors.green[50],
  },
  filterLabel: {
    color: colors.semantic.textSecondary,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.sm,
    lineHeight: 16.8,
    letterSpacing: 0,
  },
  filterLabelSelected: {
    color: colors.semantic.actionPrimary,
    fontFamily: typography.fontFamily.semibold,
  },
  loadingState: {
    paddingVertical: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  loadingText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
  },
  retryWrapper: {
    marginTop: spacing.md,
  },
  emptyCard: {
    marginTop: 16,
    padding: spacing.lg,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: colors.semantic.surfaceSecondary,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.base,
    lineHeight: 22,
  },
  emptySubtitle: {
    textAlign: 'center',
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    lineHeight: 20,
  },
  emptyCtaButton: {
    marginTop: spacing.sm,
  },
  list: {
    marginTop: 16,
    gap: 12,
  },
  plantCard: {
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: colors.semantic.surfaceSecondary,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  plantCardPressed: {
    opacity: 0.9,
  },
  thumbnail: {
    width: 72,
    height: 72,
    borderRadius: radius.lg,
    backgroundColor: colors.green[50],
  },
  thumbnailFallback: {
    width: 72,
    height: 72,
    borderRadius: radius.lg,
    backgroundColor: colors.green[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  plantInfo: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  plantName: {
    color: colors.green[900],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.base,
    lineHeight: 22,
    letterSpacing: 0,
  },
  plantSpecies: {
    color: colors.semantic.textSecondary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    lineHeight: 18,
    letterSpacing: 0,
  },
  plantCareMeta: {
    color: colors.semantic.textMuted,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    lineHeight: 18,
    letterSpacing: 0,
  },
  statusRow: {
    marginTop: 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: radius.full,
  },
  statusText: {
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.sm,
    lineHeight: 16.8,
    letterSpacing: 0,
  },
  floatingAction: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.md,
    zIndex: 20,
  },
  addButton: {
    minHeight: 52,
    borderRadius: 14,
    backgroundColor: colors.semantic.actionPrimary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
    shadowColor: colors.neutral.gray900,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 6,
  },
  addButtonPressed: {
    opacity: 0.9,
  },
  addButtonText: {
    color: colors.semantic.textInverse,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
    lineHeight: 16.8,
    letterSpacing: 0,
  },
});
