import { Image } from 'expo-image';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { FeedbackBanner } from '@/components/ui/FeedbackBanner';
import { useToast } from '@/components/ui/ToastContext';
import { Typography } from '@/components/ui/Typography';
import { useAuth } from '@/features/auth/AuthContext';
import { syncCompletedScheduleNotification } from '@/features/reminder/data/reminderStore';
import { toApiError } from '@/services/api/errors';
import { getDeviceWeatherLocation } from '@/services/location/deviceLocation';
import {
  completeCareSchedule,
  createPlantCareLog,
  deletePlant,
  deletePlantEvolutionEntry,
  getPlant,
  getPlantCareRecommendations,
  listPlantCareLogs,
  listPlantCareSchedules,
  listPlantEvolutionEntries,
  resolvePlantAssetUrl,
  type CareLogDto,
  type CareLogType,
  type CareMatchLevel,
  type CareScheduleDto,
  type EvolutionEntryDto,
  type PlantCareRecommendationDto,
  type PlantDto,
  type PlantEnvironment,
  type PlantLightLevel,
} from '@/services/plants/plantsApi';
import { getWeatherForecast, type WeatherForecastDto } from '@/services/weather/weatherApi';
import { type AppColors, radius, spacing, typography, useAppTheme } from '@/theme';

import {
  hydrateLocalPlantPhotos,
  setLocalPlantPhoto,
  useLocalPlantPhotos,
} from './plantPhotoStore';

const EVOLUTION_PREVIEW_LIMIT = 4;

const CARE_TYPE_OPTIONS: readonly { id: CareLogType; label: string }[] = [
  { id: 'WATERING', label: 'Rega' },
  { id: 'FERTILIZING', label: 'Adubação' },
  { id: 'PRUNING', label: 'Poda' },
  { id: 'OTHER', label: 'Outro cuidado' },
];

const ENVIRONMENT_LABELS: Record<PlantEnvironment, string> = {
  INDOOR: 'Ambiente interno',
  OUTDOOR: 'Ambiente externo',
  BOTH: 'Interno e externo',
};

const LIGHT_LEVEL_LABELS: Record<PlantLightLevel, string> = {
  FULL_SUN: 'Sol pleno',
  PARTIAL_SHADE: 'Meia-sombra',
  INDIRECT_BRIGHT: 'Luz indireta brilhante',
  LOW_LIGHT: 'Pouca luz',
};

const MATCH_LEVEL_LABELS: Record<CareMatchLevel, string> = {
  SPECIES: 'Espécie',
  GENUS: 'Gênero',
  FAMILY: 'Família',
  GENERIC: 'Cuidado geral',
};

function formatCareIntervalLabel(days: number): string {
  return days === 1 ? 'Todos os dias' : `A cada ${days} dias`;
}

function formatDateBr(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

function formatDateTimeBr(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${formatDateBr(isoDate)} · ${hours}:${minutes}`;
}

function formatCareLogTitle(type: CareLogType): string {
  switch (type) {
    case 'WATERING':
      return 'Rega realizada';
    case 'FERTILIZING':
      return 'Adubação realizada';
    case 'PRUNING':
      return 'Poda realizada';
    case 'OTHER':
      return 'Cuidado realizado';
  }
}

function getCareTitle(type: CareLogType): string {
  switch (type) {
    case 'WATERING':
      return 'Rega';
    case 'FERTILIZING':
      return 'Adubação';
    case 'PRUNING':
      return 'Poda';
    case 'OTHER':
      return 'Outro cuidado';
  }
}

function getScheduleStatusInfo(scheduledAtIso: string): {
  label: string;
  tone: 'warning' | 'primary' | 'muted';
  isHighlighted: boolean;
} {
  const scheduled = new Date(scheduledAtIso);
  if (Number.isNaN(scheduled.getTime())) {
    return { label: 'Agendado', tone: 'primary', isHighlighted: false };
  }

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);

  if (scheduled < now) {
    return { label: 'Atrasado', tone: 'warning', isHighlighted: true };
  }
  if (scheduled >= startOfToday && scheduled < endOfToday) {
    return { label: 'Hoje', tone: 'primary', isHighlighted: true };
  }
  return { label: 'Agendado', tone: 'muted', isHighlighted: false };
}

function getCareIcon(type: CareLogType) {
  switch (type) {
    case 'WATERING':
      return { ios: 'drop', android: 'water_drop', web: 'water_drop' } as const;
    case 'FERTILIZING':
      return { ios: 'leaf', android: 'eco', web: 'eco' } as const;
    case 'PRUNING':
      return { ios: 'scissors', android: 'content_cut', web: 'content_cut' } as const;
    case 'OTHER':
      return { ios: 'leaf', android: 'eco', web: 'eco' } as const;
  }
}

export function PlantDetailScreen() {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const { isAuthenticated, isRestoring } = useAuth();
  const localPlantPhotos = useLocalPlantPhotos();
  const params = useLocalSearchParams<{ id?: string }>();
  const plantId = typeof params.id === 'string' ? params.id : '';

  const [plant, setPlant] = useState<PlantDto | null>(null);
  const [schedules, setSchedules] = useState<CareScheduleDto[]>([]);
  const [careLogs, setCareLogs] = useState<CareLogDto[]>([]);
  const [evolutionEntries, setEvolutionEntries] = useState<EvolutionEntryDto[]>([]);
  const [evolutionOrder, setEvolutionOrder] = useState<'desc' | 'asc'>('desc');
  const [showAllEvolution, setShowAllEvolution] = useState(false);
  const [weather, setWeather] = useState<WeatherForecastDto | null>(null);
  const [careRecommendation, setCareRecommendation] =
    useState<PlantCareRecommendationDto | null>(null);
  const [isLoadingCareRecommendation, setIsLoadingCareRecommendation] = useState(false);
  const [careRecommendationError, setCareRecommendationError] = useState<string | null>(null);
  const loadedCarePlantIdRef = useRef<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isCareModalVisible, setIsCareModalVisible] = useState(false);
  const [selectedCareType, setSelectedCareType] = useState<CareLogType>('WATERING');
  const [isLoggingCare, setIsLoggingCare] = useState(false);
  const [completingScheduleId, setCompletingScheduleId] = useState<string | null>(null);
  const [isOptionsMenuVisible, setIsOptionsMenuVisible] = useState(false);
  const [isDeleteModalVisible, setIsDeleteModalVisible] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [entryToDelete, setEntryToDelete] = useState<EvolutionEntryDto | null>(null);
  const [isDeletingEntry, setIsDeletingEntry] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadCareRecommendations = useCallback(async (targetPlantId: string) => {
    setIsLoadingCareRecommendation(true);
    setCareRecommendationError(null);
    try {
      const recommendation = await getPlantCareRecommendations(targetPlantId, 'pt');
      setCareRecommendation(recommendation);
      loadedCarePlantIdRef.current = targetPlantId;
    } catch (error) {
      setCareRecommendationError(
        toApiError(error, 'Não foi possível carregar as recomendações de cuidado.').message
      );
    } finally {
      setIsLoadingCareRecommendation(false);
    }
  }, []);

  const loadDetails = useCallback(
    async (mode: 'initial' | 'refresh' = 'initial') => {
      if (!plantId) {
        setIsLoading(false);
        setErrorMessage('Planta não identificada.');
        return;
      }

      if (mode === 'refresh') {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setErrorMessage(null);

      const shouldFetchCare =
        mode === 'refresh' || loadedCarePlantIdRef.current !== plantId;
      if (shouldFetchCare && loadedCarePlantIdRef.current !== plantId) {
        setCareRecommendation(null);
      }

      try {
        const loadLiveWeather = async () => {
          if (isRestoring || !isAuthenticated) {
            return null;
          }
          const deviceLocation = await getDeviceWeatherLocation();
          if (!deviceLocation.coords) {
            return null;
          }
          const byCoords = await getWeatherForecast({
            lat: deviceLocation.coords.lat,
            lon: deviceLocation.coords.lon,
            days: 2,
          });
          if (!byCoords.available) {
            return null;
          }
          return {
            ...byCoords,
            locationLabel: deviceLocation.label ?? byCoords.locationLabel,
          };
        };

        const [plantData, schedulesData, logsData, evolutionData, weatherData] = await Promise.all([
          getPlant(plantId),
          listPlantCareSchedules(plantId),
          listPlantCareLogs(plantId, 5),
          listPlantEvolutionEntries(plantId, { page: 1, limit: 50, order: evolutionOrder }).catch(
            () => null
          ),
          loadLiveWeather().catch(() => null),
          hydrateLocalPlantPhotos(),
          ...(shouldFetchCare ? [loadCareRecommendations(plantId)] : []),
        ]);
        setPlant(plantData);
        setSchedules(Array.isArray(schedulesData) ? schedulesData : []);
        setCareLogs(Array.isArray(logsData?.items) ? logsData.items : []);
        setEvolutionEntries(Array.isArray(evolutionData?.items) ? evolutionData.items : []);
        setWeather(weatherData);
      } catch (error) {
        setErrorMessage(
          toApiError(error, 'Não foi possível carregar os detalhes da planta.').message
        );
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [evolutionOrder, isAuthenticated, isRestoring, loadCareRecommendations, plantId]
  );

  useFocusEffect(
    useCallback(() => {
      void loadDetails('initial');
    }, [loadDetails])
  );

  const handleBack = () => {
    router.navigate('/plants');
  };

  const handleOpenCareModal = () => {
    setSelectedCareType('WATERING');
    setIsCareModalVisible(true);
  };

  const handleConfirmRegisterCare = async () => {
    if (!plantId || isLoggingCare) {
      return;
    }

    setIsLoggingCare(true);
    try {
      const matchingSchedule = schedules.find(
        (item) => item.status === 'PENDING' && item.type === selectedCareType
      );
      if (matchingSchedule) {
        const result = await completeCareSchedule(matchingSchedule.id);
        await syncCompletedScheduleNotification({
          completedScheduleId: matchingSchedule.id,
          nextSchedule: result?.nextSchedule ?? null,
          plantName: plant?.name ?? '',
        });
      } else {
        await createPlantCareLog(plantId, {
          type: selectedCareType,
          performedAt: new Date().toISOString(),
        });
      }
      setIsCareModalVisible(false);
      showToast({ type: 'success', message: 'Cuidado registrado com sucesso.' });
      await loadDetails('refresh');
    } catch (error) {
      showToast({
        type: 'error',
        message: toApiError(error, 'Não foi possível registrar o cuidado.').message,
        durationMs: 4000,
      });
    } finally {
      setIsLoggingCare(false);
    }
  };

  const handleCompleteSchedule = async (scheduleId: string) => {
    if (completingScheduleId) {
      return;
    }

    setCompletingScheduleId(scheduleId);
    try {
      const result = await completeCareSchedule(scheduleId);
      await syncCompletedScheduleNotification({
        completedScheduleId: scheduleId,
        nextSchedule: result?.nextSchedule ?? null,
        plantName: plant?.name ?? '',
      });
      setSchedules((current) => {
        const withoutCompleted = current.filter((item) => item.id !== scheduleId);
        return result?.nextSchedule
          ? [...withoutCompleted, result.nextSchedule]
          : withoutCompleted;
      });
      showToast({
        type: 'success',
        message: result?.nextSchedule
          ? `Cuidado concluído! Próximo em ${formatDateTimeBr(result.nextSchedule.scheduledAt)}.`
          : 'Cuidado concluído e registrado no histórico.',
      });
      await loadDetails('refresh');
    } catch (error) {
      showToast({
        type: 'error',
        message: toApiError(error, 'Não foi possível concluir o cuidado.').message,
        durationMs: 4000,
      });
    } finally {
      setCompletingScheduleId(null);
    }
  };

  const handleConfirmDeleteEntry = async () => {
    if (!entryToDelete || isDeletingEntry) {
      return;
    }

    setIsDeletingEntry(true);
    try {
      await deletePlantEvolutionEntry(entryToDelete.id);
      setEvolutionEntries((current) => current.filter((item) => item.id !== entryToDelete.id));
      setEntryToDelete(null);
      showToast({ type: 'success', message: 'Registro excluído do diário.' });
    } catch (error) {
      showToast({
        type: 'error',
        message: toApiError(error, 'Não foi possível excluir o registro.').message,
        durationMs: 4000,
      });
    } finally {
      setIsDeletingEntry(false);
    }
  };

  const handleEditPlant = () => {
    if (!plant) {
      return;
    }
    setIsOptionsMenuVisible(false);
    router.push({ pathname: '/add-plant', params: { id: plant.id } });
  };

  const handleRequestDelete = () => {
    if (!plant) {
      return;
    }
    setIsOptionsMenuVisible(false);
    setIsDeleteModalVisible(true);
  };

  const handleConfirmDelete = async () => {
    if (!plant || isDeleting) {
      return;
    }

    setIsDeleting(true);
    try {
      await deletePlant(plant.id);
      await setLocalPlantPhoto(plant.id, null);
      setIsDeleteModalVisible(false);
      showToast({ type: 'success', message: 'Planta excluída com sucesso.' });
      router.navigate('/plants');
    } catch (error) {
      showToast({
        type: 'error',
        message: toApiError(error, 'Não foi possível excluir a planta.').message,
        durationMs: 4000,
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);

  const pendingSchedules = schedules
    .filter((item) => item.status === 'PENDING')
    .slice()
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());

  const todayOrOverdueSchedules = pendingSchedules.filter(
    (item) => new Date(item.scheduledAt).getTime() <= endOfToday.getTime()
  );
  const futureSchedules = pendingSchedules.filter(
    (item) => new Date(item.scheduledAt).getTime() > endOfToday.getTime()
  );

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: Math.max(44, insets.top),
            paddingBottom: Math.max(24, insets.bottom + 16),
          },
        ]}
        refreshControl={
          <RefreshControl
            colors={[colors.semantic.actionPrimary]}
            onRefresh={() => void loadDetails('refresh')}
            refreshing={isRefreshing}
            tintColor={colors.semantic.actionPrimary}
          />
        }
        showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <Pressable
            accessibilityLabel="Voltar"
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
            Detalhes da planta
          </Typography>
          <Pressable
            accessibilityLabel="Mais opções"
            accessibilityRole="button"
            disabled={!plant}
            hitSlop={8}
            onPress={() => setIsOptionsMenuVisible(true)}
            style={styles.moreButton}>
            <SymbolView
              accessibilityElementsHidden
              importantForAccessibility="no"
              name={{ ios: 'ellipsis', android: 'more_horiz', web: 'more_horiz' }}
              size={22}
              tintColor={colors.semantic.actionPrimary}
            />
          </Pressable>
        </View>

        <FeedbackBanner message={errorMessage} variant="error" />

        {isLoading && !plant ? (
          <View style={styles.loadingState}>
            <ActivityIndicator color={colors.semantic.actionPrimary} size="large" />
            <Typography color="textSecondary" style={styles.loadingText}>
              Carregando detalhes...
            </Typography>
          </View>
        ) : !plant ? (
          <View style={styles.retryWrapper}>
            <Button onPress={() => void loadDetails('initial')} title="Tentar novamente" />
          </View>
        ) : (
          <>
            <View style={styles.heroCard}>
              {(localPlantPhotos[plant.id] ?? plant.photoUrl) ? (
                <Image
                  accessibilityLabel={plant.name}
                  contentFit="cover"
                  source={{ uri: (localPlantPhotos[plant.id] ?? plant.photoUrl) ?? '' }}
                  style={styles.heroImage}
                />
              ) : (
                <View style={styles.heroImageFallback}>
                  <SymbolView
                    accessibilityElementsHidden
                    importantForAccessibility="no"
                    name={{ ios: 'leaf.fill', android: 'eco', web: 'eco' }}
                    size={44}
                    tintColor={colors.semantic.actionPrimary}
                  />
                </View>
              )}

              <View style={styles.heroBody}>
                <View style={styles.heroTitleRow}>
                  <Typography style={styles.plantName}>{plant.name}</Typography>
                  <View
                    style={[
                      styles.healthBadge,
                      plant.healthStatus === 'NEEDS_CARE'
                        ? styles.healthBadgeWarning
                        : styles.healthBadgeHealthy,
                    ]}>
                    <Typography
                      style={[
                        styles.healthBadgeText,
                        plant.healthStatus === 'NEEDS_CARE'
                          ? styles.healthBadgeTextWarning
                          : styles.healthBadgeTextHealthy,
                      ]}>
                      {plant.healthStatus === 'NEEDS_CARE' ? 'Atenção' : 'Saudável'}
                    </Typography>
                  </View>
                </View>

                <Typography style={styles.plantSpecies}>
                  {plant.species ?? ENVIRONMENT_LABELS[plant.environment]}
                </Typography>

                <View style={styles.metaList}>
                  <View style={styles.metaRow}>
                    <SymbolView
                      accessibilityElementsHidden
                      importantForAccessibility="no"
                      name={{ ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' }}
                      size={16}
                      tintColor={colors.semantic.actionPrimary}
                    />
                    <Typography style={styles.metaText}>
                      {plant.location ?? 'Localização não informada'}
                    </Typography>
                  </View>

                  <View style={styles.metaRow}>
                    <SymbolView
                      accessibilityElementsHidden
                      importantForAccessibility="no"
                      name={{ ios: 'calendar', android: 'calendar_today', web: 'calendar_today' }}
                      size={15}
                      tintColor={colors.semantic.actionPrimary}
                    />
                    <Typography style={styles.metaText}>
                      Cadastrada em {formatDateBr(plant.createdAt)}
                    </Typography>
                  </View>
                </View>
              </View>
            </View>

            <Typography style={styles.sectionTitle}>Cuidados de hoje</Typography>
            <View style={styles.sectionCard}>
              {todayOrOverdueSchedules.length === 0 ? (
                <View style={styles.historyEmptyRow}>
                  <Typography style={styles.historyEmptyText}>
                    {futureSchedules.length > 0
                      ? `Tudo em dia por hoje! Próximo cuidado em ${formatDateTimeBr(futureSchedules[0].scheduledAt)}.`
                      : 'Nenhum cuidado pendente para hoje. Use os botões abaixo para registrar um cuidado agora ou definir um lembrete.'}
                  </Typography>
                </View>
              ) : (
                todayOrOverdueSchedules.map((schedule, index) => {
                  const statusInfo = getScheduleStatusInfo(schedule.scheduledAt);
                  const isCompleting = completingScheduleId === schedule.id;
                  return (
                    <View
                      key={schedule.id}
                      style={[
                        styles.upcomingRow,
                        statusInfo.isHighlighted && styles.upcomingRowHighlighted,
                        index < todayOrOverdueSchedules.length - 1 && styles.rowDivider,
                      ]}>
                      <SymbolView
                        accessibilityElementsHidden
                        importantForAccessibility="no"
                        name={getCareIcon(schedule.type)}
                        size={20}
                        tintColor={colors.semantic.actionPrimary}
                      />
                      <View style={styles.upcomingCopy}>
                        <View style={styles.upcomingTitleRow}>
                          <Typography style={styles.upcomingTitle}>
                            {getCareTitle(schedule.type)}
                          </Typography>
                          <Typography
                            style={[
                              styles.upcomingBadge,
                              statusInfo.tone === 'warning' && styles.upcomingBadgeWarning,
                              statusInfo.tone === 'primary' && styles.upcomingBadgePrimary,
                              statusInfo.tone === 'muted' && styles.upcomingBadgeMuted,
                            ]}>
                            {statusInfo.label}
                          </Typography>
                        </View>
                        <Typography style={styles.upcomingSubtitle}>
                          {formatDateTimeBr(schedule.scheduledAt)}
                        </Typography>
                      </View>
                      <Pressable
                        accessibilityLabel={`Concluir ${getCareTitle(schedule.type)}`}
                        accessibilityRole="button"
                        disabled={Boolean(completingScheduleId)}
                        onPress={() => void handleCompleteSchedule(schedule.id)}
                        style={({ pressed }) => [
                          styles.completeScheduleButton,
                          pressed && styles.buttonPressed,
                        ]}>
                        {isCompleting ? (
                          <ActivityIndicator color={colors.semantic.actionPrimary} size="small" />
                        ) : (
                          <Typography style={styles.completeScheduleText}>Concluir</Typography>
                        )}
                      </Pressable>
                    </View>
                  );
                })
              )}
            </View>

            <View style={styles.careActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ busy: isLoggingCare, disabled: isLoggingCare }}
                disabled={isLoggingCare}
                onPress={handleOpenCareModal}
                style={({ pressed }) => [
                  styles.primaryButton,
                  (pressed || isLoggingCare) && styles.buttonPressed,
                ]}>
                {isLoggingCare ? (
                  <ActivityIndicator color={colors.semantic.textInverse} size="small" />
                ) : (
                  <>
                    <SymbolView
                      accessibilityElementsHidden
                      importantForAccessibility="no"
                      name={{ ios: 'checkmark', android: 'check', web: 'check' }}
                      size={18}
                      tintColor={colors.semantic.textInverse}
                    />
                    <Typography style={styles.primaryButtonText}>Registrar cuidado</Typography>
                  </>
                )}
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  router.push({ pathname: '/reminder', params: { plantId: plant.id } })
                }
                style={({ pressed }) => [
                  styles.secondaryButton,
                  pressed && styles.buttonPressed,
                ]}>
                <SymbolView
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                  name={{ ios: 'bell', android: 'notifications', web: 'notifications' }}
                  size={18}
                  tintColor={colors.semantic.actionPrimary}
                />
                <Typography style={styles.secondaryButtonText}>Definir lembrete</Typography>
              </Pressable>
            </View>

            {plant.notes?.trim() ? (
              <>
                <Typography style={styles.sectionTitle}>Observações</Typography>
                <View style={styles.sectionCard}>
                  <View style={styles.guideRow}>
                    <SymbolView
                      accessibilityElementsHidden
                      importantForAccessibility="no"
                      name={{ ios: 'note.text', android: 'notes', web: 'notes' }}
                      size={20}
                      tintColor={colors.semantic.actionPrimary}
                    />
                    <View style={styles.guideCopy}>
                      <Typography style={styles.guideDescription}>{plant.notes.trim()}</Typography>
                    </View>
                  </View>
                </View>
              </>
            ) : null}

            <View style={styles.recommendationHeaderRow}>
              <Typography style={styles.recommendationSectionTitle}>
                Recomendações de cuidado
              </Typography>
              {careRecommendation ? (
                <View style={styles.recommendationMatchBadge}>
                  <Typography style={styles.recommendationMatchText}>
                    {MATCH_LEVEL_LABELS[careRecommendation.matchLevel]}
                  </Typography>
                </View>
              ) : null}
            </View>

            <View style={styles.sectionCard}>
              {isLoadingCareRecommendation && !careRecommendation ? (
                <View style={styles.recommendationStateContainer}>
                  <View style={styles.recommendationLoadingRow}>
                    <ActivityIndicator color={colors.semantic.actionPrimary} size="small" />
                    <Typography style={styles.guideDescription}>
                      Carregando recomendações de cuidado...
                    </Typography>
                  </View>
                </View>
              ) : careRecommendationError && !careRecommendation ? (
                <View style={styles.recommendationStateContainer}>
                  <View style={styles.recommendationErrorContainer}>
                    <FeedbackBanner message={careRecommendationError} variant="error" />
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => void loadCareRecommendations(plantId)}
                      style={styles.recommendationRetryButton}>
                      <Typography style={styles.recommendationRetryText}>Tentar novamente</Typography>
                    </Pressable>
                  </View>
                </View>
              ) : careRecommendation ? (
                <>
                  {careRecommendation.summary?.trim() ? (
                    <View style={styles.recommendationSummaryBox}>
                      <Typography style={styles.recommendationSummary}>
                        {careRecommendation.summary.trim()}
                      </Typography>
                    </View>
                  ) : null}

                  {careRecommendation.watering?.summary?.trim() ? (
                    <View style={[styles.recommendationItem, styles.recommendationItemDivider]}>
                      <View style={styles.recommendationIconBadge}>
                        <SymbolView
                          accessibilityElementsHidden
                          importantForAccessibility="no"
                          name={{ ios: 'drop.fill', android: 'water_drop', web: 'water_drop' }}
                          size={18}
                          tintColor={colors.semantic.actionPrimary}
                        />
                      </View>
                      <View style={styles.recommendationContent}>
                        <View style={styles.recommendationItemHeader}>
                          <Typography style={styles.recommendationItemTitle}>Rega</Typography>
                          <View style={styles.recommendationHighlightBadge}>
                            <Typography style={styles.recommendationHighlightText}>
                              {formatCareIntervalLabel(careRecommendation.watering.intervalDays)}
                            </Typography>
                          </View>
                        </View>
                        <Typography style={styles.recommendationItemDescription}>
                          {careRecommendation.watering.summary.trim()}
                        </Typography>
                      </View>
                    </View>
                  ) : null}

                  {careRecommendation.light?.summary?.trim() ? (
                    <View style={[styles.recommendationItem, styles.recommendationItemDivider]}>
                      <View style={styles.recommendationIconBadge}>
                        <SymbolView
                          accessibilityElementsHidden
                          importantForAccessibility="no"
                          name={{ ios: 'sun.max.fill', android: 'wb_sunny', web: 'wb_sunny' }}
                          size={18}
                          tintColor={colors.semantic.actionPrimary}
                        />
                      </View>
                      <View style={styles.recommendationContent}>
                        <View style={styles.recommendationItemHeader}>
                          <Typography style={styles.recommendationItemTitle}>Iluminação</Typography>
                          <View style={styles.recommendationHighlightBadge}>
                            <Typography style={styles.recommendationHighlightText}>
                              {LIGHT_LEVEL_LABELS[careRecommendation.light.level] ??
                                careRecommendation.light.level}
                            </Typography>
                          </View>
                        </View>
                        <Typography style={styles.recommendationItemDescription}>
                          {careRecommendation.light.summary.trim()}
                        </Typography>
                      </View>
                    </View>
                  ) : null}

                  {careRecommendation.fertilizing?.summary?.trim() ? (
                    <View style={[styles.recommendationItem, styles.recommendationItemDivider]}>
                      <View style={styles.recommendationIconBadge}>
                        <SymbolView
                          accessibilityElementsHidden
                          importantForAccessibility="no"
                          name={{ ios: 'leaf.fill', android: 'eco', web: 'eco' }}
                          size={18}
                          tintColor={colors.semantic.actionPrimary}
                        />
                      </View>
                      <View style={styles.recommendationContent}>
                        <View style={styles.recommendationItemHeader}>
                          <Typography style={styles.recommendationItemTitle}>Adubação</Typography>
                          {careRecommendation.fertilizing.intervalDays != null ? (
                            <View style={styles.recommendationHighlightBadge}>
                              <Typography style={styles.recommendationHighlightText}>
                                {formatCareIntervalLabel(careRecommendation.fertilizing.intervalDays)}
                              </Typography>
                            </View>
                          ) : null}
                        </View>
                        <Typography style={styles.recommendationItemDescription}>
                          {careRecommendation.fertilizing.summary.trim()}
                        </Typography>
                      </View>
                    </View>
                  ) : null}

                  {careRecommendation.pruning?.summary?.trim() ? (
                    <View style={[styles.recommendationItem, styles.recommendationItemDivider]}>
                      <View style={styles.recommendationIconBadge}>
                        <SymbolView
                          accessibilityElementsHidden
                          importantForAccessibility="no"
                          name={{ ios: 'scissors', android: 'content_cut', web: 'content_cut' }}
                          size={18}
                          tintColor={colors.semantic.actionPrimary}
                        />
                      </View>
                      <View style={styles.recommendationContent}>
                        <View style={styles.recommendationItemHeader}>
                          <Typography style={styles.recommendationItemTitle}>
                            Poda e manutenção
                          </Typography>
                        </View>
                        <Typography style={styles.recommendationItemDescription}>
                          {careRecommendation.pruning.summary.trim()}
                        </Typography>
                      </View>
                    </View>
                  ) : null}

                  <View
                    style={[
                      styles.recommendationItem,
                      careRecommendation.warnings.length > 0
                        ? styles.recommendationItemDivider
                        : undefined,
                    ]}>
                    <View style={styles.recommendationIconBadge}>
                      <SymbolView
                        accessibilityElementsHidden
                        importantForAccessibility="no"
                        name={{
                          ios: careRecommendation.rainSensitive ? 'cloud.rain.fill' : 'house.fill',
                          android: careRecommendation.rainSensitive ? 'rainy' : 'home_and_garden',
                          web: careRecommendation.rainSensitive ? 'rainy' : 'home_and_garden',
                        }}
                        size={18}
                        tintColor={colors.semantic.actionPrimary}
                      />
                    </View>
                    <View style={styles.recommendationContent}>
                      <View style={styles.recommendationItemHeader}>
                        <Typography style={styles.recommendationItemTitle}>
                          Ambiente e chuva
                        </Typography>
                        <View
                          style={[
                            styles.recommendationHighlightBadge,
                            careRecommendation.rainSensitive && styles.recommendationRainWarningBadge,
                          ]}>
                          <Typography
                            style={[
                              styles.recommendationHighlightText,
                              careRecommendation.rainSensitive && styles.recommendationRainWarningText,
                            ]}>
                            {careRecommendation.rainSensitive
                              ? 'Sensível à chuva'
                              : (ENVIRONMENT_LABELS[careRecommendation.recommendedEnvironment] ??
                                careRecommendation.recommendedEnvironment)}
                          </Typography>
                        </View>
                      </View>
                      <Typography style={styles.recommendationItemDescription}>
                        {`${ENVIRONMENT_LABELS[careRecommendation.recommendedEnvironment] ?? careRecommendation.recommendedEnvironment}. ${
                          careRecommendation.rainSensitive
                            ? 'Proteja a planta em dias chuvosos.'
                            : 'Tolera exposição moderada à chuva.'
                        }`}
                      </Typography>
                    </View>
                  </View>

                  {careRecommendation.warnings.length > 0 ? (
                    <View style={styles.warningBox}>
                      <View style={styles.warningHeader}>
                        <SymbolView
                          accessibilityElementsHidden
                          importantForAccessibility="no"
                          name={{
                            ios: 'exclamationmark.triangle.fill',
                            android: 'warning',
                            web: 'warning',
                          }}
                          size={18}
                          tintColor={colors.warning[700]}
                        />
                        <Typography style={styles.warningTitle}>Alertas importantes</Typography>
                      </View>
                      <View style={styles.warningList}>
                        {careRecommendation.warnings.map((warning, index) => (
                          <View key={`${index}-${warning}`} style={styles.warningItemRow}>
                            <View style={styles.warningBullet} />
                            <Typography style={styles.warningText}>{warning}</Typography>
                          </View>
                        ))}
                      </View>
                    </View>
                  ) : null}
                </>
              ) : (
                <View style={styles.recommendationStateContainer}>
                  <Typography style={styles.guideDescription}>
                    Nenhuma recomendação disponível para esta planta no momento.
                  </Typography>
                </View>
              )}
            </View>

            <View style={styles.sectionHeaderRow}>
              <Typography style={styles.sectionTitleNoMargin}>Clima e sua planta</Typography>
              {weather?.available ? (
                <Typography style={styles.exampleTag}>
                  {weather.locationLabel ?? 'Ao vivo'}
                </Typography>
              ) : null}
            </View>

            <View style={styles.weatherCard}>
              {weather?.available ? (
                <>
                  <View style={styles.weatherTopRow}>
                    <SymbolView
                      accessibilityElementsHidden
                      importantForAccessibility="no"
                      name={{
                        ios: 'cloud.sun',
                        android: 'partly_cloudy_day',
                        web: 'partly_cloudy_day',
                      }}
                      size={34}
                      tintColor={colors.semantic.actionPrimary}
                    />
                    <View>
                      <Typography style={styles.weatherTemp}>
                        {weather.current.temperature != null
                          ? `${Math.round(weather.current.temperature)} °${weather.temperatureUnit === 'FAHRENHEIT' ? 'F' : 'C'}`
                          : '-- °C'}
                      </Typography>
                      <Typography style={styles.weatherCondition}>
                        {weather.current.condition ?? 'Previsão disponível'}
                      </Typography>
                    </View>
                  </View>

                  <View style={styles.weatherRainRow}>
                    <SymbolView
                      accessibilityElementsHidden
                      importantForAccessibility="no"
                      name={{ ios: 'cloud.rain', android: 'rainy', web: 'rainy' }}
                      size={18}
                      tintColor={colors.semantic.actionPrimary}
                    />
                    <Typography style={styles.weatherRainText}>
                      {weather.rainAlert.maxPrecipitationProbability != null
                        ? `${Math.round(weather.rainAlert.maxPrecipitationProbability)}% de chance de chuva`
                        : 'Sem chuva prevista'}
                    </Typography>
                  </View>

                  <Typography style={styles.weatherAdvice}>
                    {weather.rainAlert.rainExpected
                      ? 'Se a planta recebe chuva, verifique o solo antes de manter a rega de hoje.'
                      : 'Verifique a umidade do solo antes de regar sua planta hoje.'}
                  </Typography>
                </>
              ) : (
                <Typography style={styles.weatherAdvice}>
                  Para uma previsão mais precisa para sua planta, permita o acesso à sua
                  localização.
                </Typography>
              )}
            </View>

            <View style={styles.sectionHeaderRow}>
              <Typography style={styles.sectionTitleNoMargin}>Diário de evolução</Typography>
              {evolutionEntries.length > 1 ? (
                <View style={styles.orderToggleGroup}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setEvolutionOrder('desc')}
                    style={[
                      styles.orderChip,
                      evolutionOrder === 'desc' && styles.orderChipSelected,
                    ]}>
                    <Typography
                      style={[
                        styles.orderChipText,
                        evolutionOrder === 'desc' && styles.orderChipTextSelected,
                      ]}>
                      Mais recentes
                    </Typography>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setEvolutionOrder('asc')}
                    style={[
                      styles.orderChip,
                      evolutionOrder === 'asc' && styles.orderChipSelected,
                    ]}>
                    <Typography
                      style={[
                        styles.orderChipText,
                        evolutionOrder === 'asc' && styles.orderChipTextSelected,
                      ]}>
                      Mais antigos
                    </Typography>
                  </Pressable>
                </View>
              ) : null}
            </View>
            {evolutionEntries.length === 0 ? (
              <View style={styles.sectionCard}>
                <View style={styles.historyEmptyRow}>
                  <Typography style={styles.historyEmptyText}>
                    Nenhum registro no diário ainda. Adicione uma foto ou anotação para acompanhar
                    o crescimento da sua planta ao longo do tempo.
                  </Typography>
                </View>
              </View>
            ) : (
              <>
                <View style={styles.evolutionGrid}>
                  {(showAllEvolution
                    ? evolutionEntries
                    : evolutionEntries.slice(0, EVOLUTION_PREVIEW_LIMIT)
                  ).map((entry) => {
                    const photoSource = resolvePlantAssetUrl(entry.photoUrl);
                    return (
                      <View key={entry.id} style={styles.evolutionCard}>
                        {photoSource ? (
                          <Image
                            accessibilityLabel={entry.description}
                            contentFit="cover"
                            source={{ uri: photoSource }}
                            style={styles.evolutionImage}
                          />
                        ) : (
                          <View style={styles.evolutionImageFallback}>
                            <SymbolView
                              accessibilityElementsHidden
                              importantForAccessibility="no"
                              name={{ ios: 'leaf', android: 'eco', web: 'eco' }}
                              size={24}
                              tintColor={colors.semantic.actionPrimary}
                            />
                          </View>
                        )}
                        <View style={styles.evolutionMetaRow}>
                          <Typography style={styles.evolutionDate}>
                            {formatDateBr(entry.entryDate)}
                          </Typography>
                          <View style={styles.evolutionCardActions}>
                            <Pressable
                              accessibilityLabel={`Editar registro de ${formatDateBr(entry.entryDate)}`}
                              accessibilityRole="button"
                              hitSlop={6}
                              onPress={() =>
                                router.push({
                                  pathname: '/add-evolution',
                                  params: {
                                    plantId: plant.id,
                                    plantName: plant.name,
                                    entryId: entry.id,
                                  },
                                })
                              }
                              style={styles.evolutionActionButton}>
                              <SymbolView
                                accessibilityElementsHidden
                                importantForAccessibility="no"
                                name={{ ios: 'pencil', android: 'edit', web: 'edit' }}
                                size={15}
                                tintColor={colors.semantic.actionPrimary}
                              />
                            </Pressable>
                            <Pressable
                              accessibilityLabel={`Excluir registro de ${formatDateBr(entry.entryDate)}`}
                              accessibilityRole="button"
                              hitSlop={6}
                              onPress={() => setEntryToDelete(entry)}
                              style={styles.evolutionActionButton}>
                              <SymbolView
                                accessibilityElementsHidden
                                importantForAccessibility="no"
                                name={{ ios: 'trash', android: 'delete_outline', web: 'delete_outline' }}
                                size={15}
                                tintColor={colors.semantic.textMuted}
                              />
                            </Pressable>
                          </View>
                        </View>
                        <Typography numberOfLines={3} style={styles.evolutionNote}>
                          {entry.description}
                        </Typography>
                      </View>
                    );
                  })}
                </View>

                {evolutionEntries.length > EVOLUTION_PREVIEW_LIMIT ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setShowAllEvolution((current) => !current)}
                    style={styles.seeAllButton}>
                    <Typography style={styles.seeAllText}>
                      {showAllEvolution
                        ? 'Ver menos'
                        : `Ver todos (${evolutionEntries.length})`}
                    </Typography>
                  </Pressable>
                ) : null}
              </>
            )}

            <Pressable
              accessibilityRole="button"
              onPress={() =>
                router.push({
                  pathname: '/add-evolution',
                  params: { plantId: plant.id, plantName: plant.name },
                })
              }
              style={({ pressed }) => [
                styles.outlineButton,
                pressed && styles.buttonPressed,
              ]}>
              <SymbolView
                accessibilityElementsHidden
                importantForAccessibility="no"
                name={{ ios: 'plus', android: 'add', web: 'add' }}
                size={18}
                tintColor={colors.semantic.actionPrimary}
              />
              <Typography style={styles.outlineButtonText}>Adicionar registro</Typography>
            </Pressable>

            <Typography style={styles.sectionTitle}>Histórico de cuidados</Typography>
            <View style={styles.sectionCard}>
              {careLogs.length === 0 ? (
                <View style={styles.historyEmptyRow}>
                  <Typography style={styles.historyEmptyText}>
                    Nenhum cuidado registrado ainda. Use &ldquo;Registrar cuidado&rdquo; acima para
                    iniciar o histórico.
                  </Typography>
                </View>
              ) : (
                careLogs.map((log, index) => (
                  <View
                    key={log.id}
                    style={[
                      styles.historyRow,
                      index < careLogs.length - 1 && styles.rowDivider,
                    ]}>
                    <SymbolView
                      accessibilityElementsHidden
                      importantForAccessibility="no"
                      name={getCareIcon(log.type)}
                      size={20}
                      tintColor={colors.semantic.actionPrimary}
                    />
                    <View style={styles.historyCopy}>
                      <Typography style={styles.historyTitle}>
                        {formatCareLogTitle(log.type)}
                      </Typography>
                      <Typography style={styles.historyDate}>
                        {formatDateTimeBr(log.performedAt)}
                      </Typography>
                    </View>
                  </View>
                ))
              )}
            </View>
          </>
        )}
      </ScrollView>

      <Modal
        animationType="fade"
        onRequestClose={() => setIsOptionsMenuVisible(false)}
        transparent
        visible={isOptionsMenuVisible}>
        <Pressable
          accessibilityLabel="Fechar menu de opções"
          onPress={() => setIsOptionsMenuVisible(false)}
          style={[styles.modalBackdrop, { paddingTop: Math.max(44, insets.top) + 44 }]}>
          <Pressable
            onPress={(event) => event.stopPropagation()}
            style={styles.menuPopover}>
            <Pressable
              accessibilityRole="button"
              onPress={handleEditPlant}
              style={[styles.menuItem, styles.menuItemDivider]}>
              <SymbolView
                accessibilityElementsHidden
                importantForAccessibility="no"
                name={{ ios: 'pencil', android: 'edit', web: 'edit' }}
                size={18}
                tintColor={colors.semantic.actionPrimary}
              />
              <Typography style={styles.menuItemLabel}>Editar planta</Typography>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={handleRequestDelete}
              style={styles.menuItem}>
              <SymbolView
                accessibilityElementsHidden
                importantForAccessibility="no"
                name={{ ios: 'trash', android: 'delete', web: 'delete' }}
                size={18}
                tintColor={colors.error[700]}
              />
              <Typography style={styles.menuItemLabelDanger}>Excluir planta</Typography>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal
        animationType="fade"
        onRequestClose={() => {
          if (!isDeleting) {
            setIsDeleteModalVisible(false);
          }
        }}
        transparent
        visible={isDeleteModalVisible}>
        <View style={styles.confirmBackdrop}>
          <View style={styles.confirmDialog}>
            <Typography style={styles.confirmTitle}>Excluir planta</Typography>
            <Typography style={styles.confirmMessage}>
              Tem certeza que deseja excluir{' '}
              <Typography style={styles.confirmPlantName}>{plant?.name}</Typography>? Esta ação
              não pode ser desfeita.
            </Typography>

            <View style={styles.confirmActions}>
              <Pressable
                accessibilityRole="button"
                disabled={isDeleting}
                onPress={() => setIsDeleteModalVisible(false)}
                style={({ pressed }) => [
                  styles.confirmCancelButton,
                  pressed && styles.buttonPressed,
                ]}>
                <Typography style={styles.confirmCancelText}>Cancelar</Typography>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityState={{ busy: isDeleting, disabled: isDeleting }}
                disabled={isDeleting}
                onPress={() => void handleConfirmDelete()}
                style={({ pressed }) => [
                  styles.confirmDeleteButton,
                  (pressed || isDeleting) && styles.buttonPressed,
                ]}>
                {isDeleting ? (
                  <ActivityIndicator color={colors.semantic.textInverse} size="small" />
                ) : (
                  <Typography style={styles.confirmDeleteText}>Excluir</Typography>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        animationType="fade"
        onRequestClose={() => {
          if (!isDeletingEntry) {
            setEntryToDelete(null);
          }
        }}
        transparent
        visible={entryToDelete !== null}>
        <View style={styles.confirmBackdrop}>
          <View style={styles.confirmDialog}>
            <Typography style={styles.confirmTitle}>Excluir registro</Typography>
            <Typography style={styles.confirmMessage}>
              Tem certeza que deseja excluir este registro do diário de evolução? Esta ação não
              pode ser desfeita.
            </Typography>

            <View style={styles.confirmActions}>
              <Pressable
                accessibilityRole="button"
                disabled={isDeletingEntry}
                onPress={() => setEntryToDelete(null)}
                style={({ pressed }) => [
                  styles.confirmCancelButton,
                  pressed && styles.buttonPressed,
                ]}>
                <Typography style={styles.confirmCancelText}>Cancelar</Typography>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityState={{ busy: isDeletingEntry, disabled: isDeletingEntry }}
                disabled={isDeletingEntry}
                onPress={() => void handleConfirmDeleteEntry()}
                style={({ pressed }) => [
                  styles.confirmDeleteButton,
                  (pressed || isDeletingEntry) && styles.buttonPressed,
                ]}>
                {isDeletingEntry ? (
                  <ActivityIndicator color={colors.semantic.textInverse} size="small" />
                ) : (
                  <Typography style={styles.confirmDeleteText}>Excluir</Typography>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        animationType="fade"
        onRequestClose={() => {
          if (!isLoggingCare) {
            setIsCareModalVisible(false);
          }
        }}
        transparent
        visible={isCareModalVisible}>
        <View style={styles.confirmBackdrop}>
          <View style={styles.confirmDialog}>
            <Typography style={styles.confirmTitle}>Registrar cuidado</Typography>
            <Typography style={styles.confirmMessage}>
              Selecione qual cuidado foi realizado para atualizar o histórico e agendamentos.
            </Typography>

            <View style={styles.careOptionsList}>
              {CARE_TYPE_OPTIONS.map((option) => {
                const isSelected = selectedCareType === option.id;
                return (
                  <Pressable
                    key={option.id}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: isSelected }}
                    disabled={isLoggingCare}
                    onPress={() => setSelectedCareType(option.id)}
                    style={[
                      styles.careOptionRow,
                      isSelected && styles.careOptionRowSelected,
                    ]}>
                    <SymbolView
                      accessibilityElementsHidden
                      importantForAccessibility="no"
                      name={getCareIcon(option.id)}
                      size={18}
                      tintColor={
                        isSelected ? colors.semantic.actionPrimary : colors.semantic.textSecondary
                      }
                    />
                    <Typography
                      style={[
                        styles.careOptionLabel,
                        isSelected && styles.careOptionLabelSelected,
                      ]}>
                      {option.label}
                    </Typography>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.confirmActions}>
              <Pressable
                accessibilityRole="button"
                disabled={isLoggingCare}
                onPress={() => setIsCareModalVisible(false)}
                style={({ pressed }) => [
                  styles.confirmCancelButton,
                  pressed && styles.buttonPressed,
                ]}>
                <Typography style={styles.confirmCancelText}>Cancelar</Typography>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityState={{ busy: isLoggingCare, disabled: isLoggingCare }}
                disabled={isLoggingCare}
                onPress={() => void handleConfirmRegisterCare()}
                style={({ pressed }) => [
                  styles.confirmPrimaryButton,
                  (pressed || isLoggingCare) && styles.buttonPressed,
                ]}>
                {isLoggingCare ? (
                  <ActivityIndicator color={colors.semantic.textInverse} size="small" />
                ) : (
                  <Typography style={styles.confirmDeleteText}>Confirmar</Typography>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
  moreButton: {
    marginLeft: 'auto',
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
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
  heroCard: {
    marginTop: 16,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: colors.semantic.surfaceSecondary,
    overflow: 'hidden',
  },
  heroImage: {
    width: '100%',
    height: 170,
  },
  heroImageFallback: {
    width: '100%',
    height: 140,
    backgroundColor: colors.green[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroBody: {
    padding: spacing.md,
  },
  heroTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  plantName: {
    flex: 1,
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.xl,
    lineHeight: 26,
    letterSpacing: 0,
  },
  healthBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  healthBadgeWarning: {
    backgroundColor: colors.warning[100],
  },
  healthBadgeHealthy: {
    backgroundColor: colors.green[50],
  },
  healthBadgeText: {
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.sm,
    lineHeight: 16,
  },
  healthBadgeTextWarning: {
    color: colors.warning[700],
  },
  healthBadgeTextHealthy: {
    color: colors.semantic.actionPrimary,
  },
  plantSpecies: {
    marginTop: 2,
    color: colors.semantic.textSecondary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    lineHeight: 20,
  },
  metaList: {
    marginTop: 12,
    gap: 6,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  metaText: {
    color: colors.semantic.textSecondary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    lineHeight: 18,
  },
  sectionTitle: {
    marginTop: 24,
    marginBottom: 12,
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.lg,
    lineHeight: 24,
    letterSpacing: 0,
  },
  sectionTitleNoMargin: {
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.lg,
    lineHeight: 24,
    letterSpacing: 0,
  },
  sectionHeaderRow: {
    marginTop: 24,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  exampleTag: {
    color: colors.semantic.textMuted,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    lineHeight: 16.8,
  },
  sectionCard: {
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: colors.semantic.surfaceSecondary,
    overflow: 'hidden',
  },
  upcomingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    gap: 12,
  },
  upcomingRowHighlighted: {
    backgroundColor: colors.green[50],
  },
  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral.gray200,
  },
  upcomingCopy: {
    flex: 1,
    minWidth: 0,
  },
  upcomingTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  completeScheduleButton: {
    minHeight: 32,
    minWidth: 74,
    paddingHorizontal: 10,
    borderRadius: radius.full,
    backgroundColor: colors.semantic.actionSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  completeScheduleText: {
    color: colors.semantic.actionPrimary,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.xs,
  },
  upcomingTitle: {
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
    lineHeight: 20,
  },
  upcomingSubtitle: {
    marginTop: 2,
    color: colors.semantic.textSecondary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    lineHeight: 18,
  },
  upcomingBadge: {
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.sm,
    lineHeight: 16.8,
  },
  upcomingBadgeWarning: {
    color: colors.warning[700],
  },
  upcomingBadgePrimary: {
    color: colors.semantic.actionPrimary,
  },
  upcomingBadgeMuted: {
    color: colors.semantic.textMuted,
  },
  careActions: {
    marginTop: 14,
    gap: 10,
  },
  primaryButton: {
    minHeight: 52,
    borderRadius: 14,
    backgroundColor: colors.semantic.actionPrimary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  primaryButtonText: {
    color: colors.semantic.textInverse,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
    lineHeight: 16.8,
  },
  secondaryButton: {
    minHeight: 50,
    borderRadius: 14,
    backgroundColor: colors.semantic.actionSecondary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  secondaryButtonText: {
    color: colors.semantic.actionPrimary,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
    lineHeight: 16.8,
  },
  buttonPressed: {
    opacity: 0.9,
  },
  guideList: {
    gap: 14,
  },
  guideRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  guideCopy: {
    flex: 1,
    gap: 2,
  },
  guideTitle: {
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
    lineHeight: 20,
  },
  guideDescription: {
    color: colors.semantic.textSecondary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    lineHeight: 20,
  },
  guideMoreRow: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  guideMoreText: {
    color: colors.semantic.actionPrimary,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
    lineHeight: 20,
  },
  disclaimerBox: {
    marginTop: 12,
    padding: 12,
    borderRadius: radius.lg,
    backgroundColor: colors.semantic.surfaceSecondary,
  },
  disclaimerText: {
    color: colors.semantic.textMuted,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    lineHeight: 17,
  },
  weatherCard: {
    borderRadius: radius.xl,
    backgroundColor: colors.green[50],
    padding: spacing.md,
    gap: 10,
  },
  weatherTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  weatherTemp: {
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize['2xl'],
    lineHeight: 28,
  },
  weatherCondition: {
    color: colors.semantic.textSecondary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    lineHeight: 20,
  },
  weatherRainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  weatherRainText: {
    color: colors.green[800],
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.md,
    lineHeight: 20,
  },
  weatherAdvice: {
    color: colors.semantic.textSecondary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    lineHeight: 18,
  },
  evolutionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 14,
  },
  evolutionCard: {
    width: '48%',
    gap: 6,
  },
  evolutionImage: {
    width: '100%',
    height: 112,
    borderRadius: radius.lg,
    backgroundColor: colors.green[50],
  },
  evolutionImageFallback: {
    width: '100%',
    height: 112,
    borderRadius: radius.lg,
    backgroundColor: colors.green[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  orderToggleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  orderChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: colors.semantic.surface,
  },
  orderChipSelected: {
    borderColor: colors.semantic.actionPrimary,
    backgroundColor: colors.green[50],
  },
  orderChipText: {
    color: colors.semantic.textMuted,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.xs,
  },
  orderChipTextSelected: {
    color: colors.semantic.actionPrimary,
    fontFamily: typography.fontFamily.semibold,
  },
  seeAllButton: {
    marginTop: 10,
    alignSelf: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  seeAllText: {
    color: colors.semantic.actionPrimary,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.sm,
  },
  evolutionMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  evolutionCardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  evolutionActionButton: {
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  evolutionDate: {
    color: colors.semantic.textMuted,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    lineHeight: 16,
  },
  evolutionNote: {
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    lineHeight: 18,
  },
  outlineButton: {
    marginTop: 14,
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.semantic.actionPrimary,
    backgroundColor: colors.semantic.surfaceSecondary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  outlineButtonText: {
    color: colors.semantic.actionPrimary,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
    lineHeight: 16.8,
  },
  captionNote: {
    marginTop: 8,
    color: colors.semantic.textMuted,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    lineHeight: 16.8,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    gap: 12,
  },
  historyCopy: {
    flex: 1,
    gap: 2,
  },
  historyTitle: {
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
    lineHeight: 20,
  },
  historyDate: {
    color: colors.semantic.textMuted,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    lineHeight: 18,
  },
  historyEmptyRow: {
    padding: spacing.md,
  },
  historyEmptyText: {
    color: colors.semantic.textSecondary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    lineHeight: 18,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(23, 34, 27, 0.16)',
    alignItems: 'flex-end',
    paddingRight: spacing.lg,
  },
  menuPopover: {
    width: 224,
    backgroundColor: colors.semantic.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  menuItem: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  menuItemDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral.gray200,
  },
  menuItemLabel: {
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.md,
    lineHeight: 20,
  },
  menuItemLabelDanger: {
    color: colors.error[700],
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.md,
    lineHeight: 20,
  },
  confirmBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(23, 34, 27, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  confirmDialog: {
    width: '100%',
    maxWidth: 400,
    borderRadius: radius.xl,
    backgroundColor: colors.semantic.surface,
    padding: spacing.lg,
    gap: 12,
  },
  confirmTitle: {
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.lg,
    lineHeight: 24,
  },
  confirmMessage: {
    color: colors.semantic.textSecondary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    lineHeight: 21,
  },
  confirmPlantName: {
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.semibold,
  },
  confirmActions: {
    marginTop: 6,
    flexDirection: 'row',
    gap: 10,
  },
  confirmCancelButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: colors.semantic.surfaceSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmCancelText: {
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
  },
  confirmDeleteButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: colors.error[500],
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmDeleteText: {
    color: colors.semantic.textInverse,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
  },
  careOptionsList: {
    gap: 8,
  },
  careOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: colors.semantic.surfaceSecondary,
  },
  careOptionRowSelected: {
    borderColor: colors.semantic.actionPrimary,
    backgroundColor: colors.green[50],
  },
  careOptionLabel: {
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.md,
  },
  careOptionLabelSelected: {
    color: colors.semantic.actionPrimary,
    fontFamily: typography.fontFamily.semibold,
  },
  confirmPrimaryButton: {
    minHeight: 42,
    minWidth: 104,
    paddingHorizontal: 16,
    borderRadius: radius.lg,
    backgroundColor: colors.semantic.actionPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recommendationHeaderRow: {
    marginTop: 24,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  recommendationSectionTitle: {
    flexShrink: 1,
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.lg,
    lineHeight: 24,
    letterSpacing: 0,
  },
  recommendationMatchBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.green[200],
    backgroundColor: colors.green[50],
  },
  recommendationMatchText: {
    color: colors.semantic.actionPrimary,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.xs,
    lineHeight: 14,
  },
  recommendationStateContainer: {
    padding: spacing.md,
  },
  recommendationLoadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 4,
  },
  recommendationErrorContainer: {
    gap: 12,
  },
  recommendationRetryButton: {
    alignSelf: 'flex-start',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.semantic.actionPrimary,
  },
  recommendationRetryText: {
    color: colors.semantic.actionPrimary,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.sm,
  },
  recommendationSummaryBox: {
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.semantic.border,
  },
  recommendationSummary: {
    color: colors.semantic.textSecondary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    lineHeight: 21,
  },
  recommendationItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
  },
  recommendationItemDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.semantic.border,
  },
  recommendationIconBadge: {
    width: 34,
    height: 34,
    borderRadius: radius.md,
    backgroundColor: colors.semantic.actionSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  recommendationContent: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },
  recommendationItemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
  },
  recommendationItemTitle: {
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
    lineHeight: 20,
  },
  recommendationHighlightBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
    backgroundColor: colors.semantic.actionSecondary,
  },
  recommendationHighlightText: {
    color: colors.semantic.actionPrimary,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.xs,
    lineHeight: 15,
  },
  recommendationRainWarningBadge: {
    backgroundColor: colors.warning[100],
  },
  recommendationRainWarningText: {
    color: colors.warning[700],
  },
  recommendationItemDescription: {
    color: colors.semantic.textSecondary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    lineHeight: 20,
  },
  warningBox: {
    margin: spacing.md,
    padding: 14,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.warning[100],
    backgroundColor: colors.warning[50],
    gap: 10,
  },
  warningHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  warningTitle: {
    color: colors.warning[700],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
    lineHeight: 20,
  },
  warningList: {
    gap: 8,
  },
  warningItemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  warningBullet: {
    width: 5,
    height: 5,
    borderRadius: radius.full,
    backgroundColor: colors.warning[700],
    marginTop: 7,
  },
  warningText: {
    flex: 1,
    color: colors.warning[700],
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    lineHeight: 20,
  },
});
