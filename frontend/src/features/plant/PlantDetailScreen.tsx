import { Image } from 'expo-image';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useState } from 'react';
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
import { toApiError } from '@/services/api/errors';
import { getDeviceWeatherLocation } from '@/services/location/deviceLocation';
import {
  createPlantCareLog,
  deletePlant,
  getPlant,
  listPlantCareLogs,
  listPlantCareSchedules,
  type CareLogDto,
  type CareLogType,
  type CareScheduleDto,
  type PlantDto,
  type PlantEnvironment,
} from '@/services/plants/plantsApi';
import { getWeatherForecast, type WeatherForecastDto } from '@/services/weather/weatherApi';
import { colors, radius, spacing, typography } from '@/theme';

import { hydrateLocalPlantPhotos, useLocalPlantPhotos } from './plantPhotoStore';

const ENVIRONMENT_LABELS: Record<PlantEnvironment, string> = {
  INDOOR: 'Ambiente interno',
  OUTDOOR: 'Ambiente externo',
  BOTH: 'Interno e externo',
};

const CARE_GUIDE_ITEMS = [
  {
    id: 'light',
    title: 'Iluminação',
    description: 'Luz indireta brilhante.',
    icon: { ios: 'sun.max', android: 'wb_sunny', web: 'wb_sunny' },
  },
  {
    id: 'water',
    title: 'Rega',
    description: 'Verificar a umidade do solo antes de regar.',
    icon: { ios: 'drop', android: 'water_drop', web: 'water_drop' },
  },
  {
    id: 'humidity',
    title: 'Umidade',
    description: 'Preferência por ambientes com boa umidade.',
    icon: { ios: 'humidity', android: 'humidity_percentage', web: 'humidity_percentage' },
  },
  {
    id: 'temperature',
    title: 'Temperatura',
    description: 'Faixa recomendada: 18 a 27 °C.',
    icon: { ios: 'thermometer.medium', android: 'thermostat', web: 'thermostat' },
  },
  {
    id: 'soil',
    title: 'Solo',
    description: 'Rico em matéria orgânica, arejado e com boa drenagem.',
    icon: { ios: 'leaf', android: 'eco', web: 'eco' },
  },
] as const;

const EVOLUTION_ENTRIES = [
  {
    id: 'ev-1',
    date: '28 out. 2026',
    note: 'Uma folha nova está se abrindo!',
    image: require('@/assets/images/home/care-monstera.png'),
  },
  {
    id: 'ev-2',
    date: '14 out. 2026',
    note: 'Folhas firmes após a rega.',
    image: require('@/assets/images/home/care-peace-lily.png'),
  },
] as const;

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
  const [weather, setWeather] = useState<WeatherForecastDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoggingCare, setIsLoggingCare] = useState(false);
  const [isOptionsMenuVisible, setIsOptionsMenuVisible] = useState(false);
  const [isDeleteModalVisible, setIsDeleteModalVisible] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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

        const [plantData, schedulesData, logsData, weatherData] = await Promise.all([
          getPlant(plantId),
          listPlantCareSchedules(plantId),
          listPlantCareLogs(plantId, 5),
          loadLiveWeather().catch(() => null),
          hydrateLocalPlantPhotos(),
        ]);
        setPlant(plantData);
        setSchedules(Array.isArray(schedulesData) ? schedulesData : []);
        setCareLogs(Array.isArray(logsData?.items) ? logsData.items : []);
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
    [isAuthenticated, isRestoring, plantId]
  );

  useFocusEffect(
    useCallback(() => {
      void loadDetails('initial');
    }, [loadDetails])
  );

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/plants');
  };

  const handleRegisterCare = async () => {
    if (!plantId || isLoggingCare) {
      return;
    }

    setIsLoggingCare(true);
    try {
      await createPlantCareLog(plantId, {
        type: 'WATERING',
        performedAt: new Date().toISOString(),
      });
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
      setIsDeleteModalVisible(false);
      showToast({ type: 'success', message: 'Planta excluída com sucesso.' });
      router.replace('/plants');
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

  const wateringSchedule = schedules.find((item) => item.type === 'WATERING');
  const fertilizingSchedule = schedules.find((item) => item.type === 'FERTILIZING');
  const pruningSchedule = schedules.find((item) => item.type === 'PRUNING');

  const upcomingRows = [
    {
      id: 'watering',
      type: 'WATERING' as const,
      title: 'Rega',
      subtitle: wateringSchedule
        ? formatDateTimeBr(wateringSchedule.scheduledAt)
        : 'Sem necessidade programada',
      badge: wateringSchedule ? 'Pendente' : 'Em dia',
      isHighlighted: Boolean(wateringSchedule),
      badgeTone: wateringSchedule ? ('warning' as const) : ('muted' as const),
    },
    {
      id: 'fertilizing',
      type: 'FERTILIZING' as const,
      title: 'Adubação',
      subtitle: fertilizingSchedule
        ? formatDateTimeBr(fertilizingSchedule.scheduledAt)
        : 'Sem necessidade programada',
      badge: fertilizingSchedule ? 'Agendada' : 'Em dia',
      isHighlighted: false,
      badgeTone: fertilizingSchedule ? ('primary' as const) : ('muted' as const),
    },
    {
      id: 'pruning',
      type: 'PRUNING' as const,
      title: 'Poda',
      subtitle: pruningSchedule
        ? formatDateTimeBr(pruningSchedule.scheduledAt)
        : 'Sem necessidade programada',
      badge: pruningSchedule ? 'Agendada' : 'Em dia',
      isHighlighted: false,
      badgeTone: pruningSchedule ? ('primary' as const) : ('muted' as const),
    },
  ];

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

            <Typography style={styles.sectionTitle}>Próximos cuidados</Typography>
            <View style={styles.sectionCard}>
              {upcomingRows.map((row, index) => (
                <View
                  key={row.id}
                  style={[
                    styles.upcomingRow,
                    row.isHighlighted && styles.upcomingRowHighlighted,
                    index < upcomingRows.length - 1 && styles.rowDivider,
                  ]}>
                  <SymbolView
                    accessibilityElementsHidden
                    importantForAccessibility="no"
                    name={getCareIcon(row.type)}
                    size={20}
                    tintColor={colors.semantic.actionPrimary}
                  />
                  <View style={styles.upcomingCopy}>
                    <Typography style={styles.upcomingTitle}>{row.title}</Typography>
                    <Typography style={styles.upcomingSubtitle}>{row.subtitle}</Typography>
                  </View>
                  <Typography
                    style={[
                      styles.upcomingBadge,
                      row.badgeTone === 'warning' && styles.upcomingBadgeWarning,
                      row.badgeTone === 'primary' && styles.upcomingBadgePrimary,
                      row.badgeTone === 'muted' && styles.upcomingBadgeMuted,
                    ]}>
                    {row.badge}
                  </Typography>
                </View>
              ))}
            </View>

            <View style={styles.careActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ busy: isLoggingCare, disabled: isLoggingCare }}
                disabled={isLoggingCare}
                onPress={() => void handleRegisterCare()}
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

            <Typography style={styles.sectionTitle}>Como cuidar</Typography>
            <View style={styles.guideList}>
              {CARE_GUIDE_ITEMS.map((item) => (
                <View key={item.id} style={styles.guideRow}>
                  <SymbolView
                    accessibilityElementsHidden
                    importantForAccessibility="no"
                    name={item.icon}
                    size={20}
                    tintColor={colors.semantic.actionPrimary}
                  />
                  <View style={styles.guideCopy}>
                    <Typography style={styles.guideTitle}>{item.title}</Typography>
                    <Typography style={styles.guideDescription}>{item.description}</Typography>
                  </View>
                </View>
              ))}
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={() =>
                showToast({
                  type: 'info',
                  message: 'Guia completo de cuidados disponível em breve.',
                })
              }
              style={styles.guideMoreRow}>
              <Typography style={styles.guideMoreText}>Ver orientações completas</Typography>
              <SymbolView
                accessibilityElementsHidden
                importantForAccessibility="no"
                name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
                size={16}
                tintColor={colors.semantic.actionPrimary}
              />
            </Pressable>

            <View style={styles.disclaimerBox}>
              <Typography style={styles.disclaimerText}>
                Orientações ilustrativas. Confirme a espécie e os cuidados em uma fonte botânica
                confiável.
              </Typography>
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

            <Typography style={styles.sectionTitle}>Diário de evolução</Typography>
            <View style={styles.evolutionGrid}>
              {EVOLUTION_ENTRIES.map((entry) => (
                <View key={entry.id} style={styles.evolutionCard}>
                  <Image
                    accessibilityLabel={entry.note}
                    contentFit="cover"
                    source={entry.image}
                    style={styles.evolutionImage}
                  />
                  <Typography style={styles.evolutionDate}>{entry.date}</Typography>
                  <Typography style={styles.evolutionNote}>{entry.note}</Typography>
                </View>
              ))}
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={() =>
                showToast({
                  type: 'info',
                  message: 'Novo registro de evolução disponível em breve.',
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
            <Typography style={styles.captionNote}>Fotos e anotações ilustrativas.</Typography>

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
    backgroundColor: '#FFFFFF',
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
    backgroundColor: '#FFFFFF',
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
    gap: 12,
  },
  evolutionCard: {
    flex: 1,
    gap: 6,
  },
  evolutionImage: {
    width: '100%',
    height: 112,
    borderRadius: radius.lg,
    backgroundColor: colors.green[50],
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
    backgroundColor: '#FFFFFF',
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
    backgroundColor: '#FFFFFF',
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
});
