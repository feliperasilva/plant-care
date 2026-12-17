import { useFocusEffect, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FeedbackBanner } from '@/components/ui/FeedbackBanner';
import { useToast } from '@/components/ui/ToastContext';
import { Typography } from '@/components/ui/Typography';
import { useAuth } from '@/features/auth/AuthContext';
import { HomeBottomNavigation } from '@/features/home/components/HomeBottomNavigation';
import { toApiError } from '@/services/api/errors';
import { getDeviceWeatherLocation } from '@/services/location/deviceLocation';
import { updateProfilePreferences } from '@/services/profile/profileApi';
import {
  getWeatherForecast,
  type DailyForecastDto,
  type WeatherForecastDto,
} from '@/services/weather/weatherApi';
import { type AppColors, radius, spacing, typography, useAppTheme } from '@/theme';

const HOURLY_DEMO_ITEMS = [
  {
    id: '08h',
    time: '08h',
    temp: 26,
    rain: 10,
    icon: { ios: 'cloud.sun', android: 'partly_cloudy_day', web: 'partly_cloudy_day' },
  },
  {
    id: '11h',
    time: '11h',
    temp: 28,
    rain: 5,
    icon: { ios: 'sun.max', android: 'wb_sunny', web: 'wb_sunny' },
  },
  {
    id: '14h',
    time: '14h',
    temp: 29,
    rain: 20,
    icon: { ios: 'cloud', android: 'cloud', web: 'cloud' },
  },
  {
    id: '17h',
    time: '17h',
    temp: 27,
    rain: 35,
    icon: { ios: 'cloud.rain', android: 'rainy', web: 'rainy' },
  },
  {
    id: '20h',
    time: '20h',
    temp: 24,
    rain: 15,
    icon: { ios: 'moon.stars', android: 'nights_stay', web: 'nights_stay' },
  },
] as const;

const FALLBACK_DAILY_ITEMS: readonly {
  date: string;
  weekday: string;
  dateLabel: string;
  tempMax: number;
  tempMin: number;
  rainProbability: number;
  category: string;
}[] = [
  {
    date: 'fallback-1',
    weekday: 'Seg',
    dateLabel: '30/10',
    tempMax: 27,
    tempMin: 22,
    rainProbability: 12,
    category: 'PARTLY_CLOUDY',
  },
  {
    date: 'fallback-2',
    weekday: 'Ter',
    dateLabel: '31/10',
    tempMax: 26,
    tempMin: 21,
    rainProbability: 18,
    category: 'CLOUDY',
  },
  {
    date: 'fallback-3',
    weekday: 'Qua',
    dateLabel: '01/11',
    tempMax: 28,
    tempMin: 23,
    rainProbability: 8,
    category: 'CLEAR',
  },
  {
    date: 'fallback-4',
    weekday: 'Qui',
    dateLabel: '02/11',
    tempMax: 25,
    tempMin: 20,
    rainProbability: 32,
    category: 'RAIN',
  },
  {
    date: 'fallback-5',
    weekday: 'Sex',
    dateLabel: '03/11',
    tempMax: 24,
    tempMin: 19,
    rainProbability: 22,
    category: 'CLOUDY',
  },
];

const WEEKDAY_SHORT_PT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'] as const;

function getWeatherIcon(category: string | null) {
  switch (category) {
    case 'CLEAR':
      return { ios: 'sun.max', android: 'wb_sunny', web: 'wb_sunny' } as const;
    case 'RAIN':
    case 'STORM':
    case 'DRIZZLE':
      return { ios: 'cloud.rain', android: 'rainy', web: 'rainy' } as const;
    case 'CLOUDY':
    case 'FOG':
      return { ios: 'cloud', android: 'cloud', web: 'cloud' } as const;
    default:
      return {
        ios: 'cloud.sun',
        android: 'partly_cloudy_day',
        web: 'partly_cloudy_day',
      } as const;
  }
}

function formatTodayLabel(): string {
  const now = new Date();
  const day = String(now.getDate()).padStart(2, '0');
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `Hoje, ${day}/${month}`;
}

function formatDailyItem(item: DailyForecastDto) {
  const parsed = new Date(`${item.date}T12:00:00`);
  const valid = !Number.isNaN(parsed.getTime());
  const weekday = valid ? WEEKDAY_SHORT_PT[parsed.getDay()] : item.date;
  const dateLabel = valid
    ? `${String(parsed.getDate()).padStart(2, '0')}/${String(parsed.getMonth() + 1).padStart(2, '0')}`
    : item.date;

  return {
    date: item.date,
    weekday,
    dateLabel,
    tempMax: Math.round(item.tempMax ?? 27),
    tempMin: Math.round(item.tempMin ?? 21),
    rainProbability: Math.round(item.precipitationProbabilityMax ?? 0),
    category: item.conditionCategory ?? 'PARTLY_CLOUDY',
  };
}

export function WeatherScreen() {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const { isAuthenticated, isRestoring } = useAuth();
  const { width } = useWindowDimensions();
  const isCompact = width < 380;

  const [resolvedLocationLabel, setResolvedLocationLabel] = useState<string>('Minha localização');
  const [locationAccessMissing, setLocationAccessMissing] = useState(false);
  const [isPermissionGuideVisible, setIsPermissionGuideVisible] = useState(false);
  const [forecast, setForecast] = useState<WeatherForecastDto | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadWeather = useCallback(
    async (mode: 'initial' | 'refresh' = 'initial') => {
      if (isRestoring || !isAuthenticated) {
        setIsLoading(false);
        setIsRefreshing(false);
        return;
      }

      if (mode === 'refresh') {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setErrorMessage(null);

      try {
        const deviceLocation = await getDeviceWeatherLocation();

        if (!deviceLocation.coords) {
          setResolvedLocationLabel('Localização não autorizada');
          setLocationAccessMissing(true);
          setForecast(null);
          return;
        }

        const result = await getWeatherForecast({
          lat: deviceLocation.coords.lat,
          lon: deviceLocation.coords.lon,
          days: 6,
        });

        if (!result.available) {
          setResolvedLocationLabel('Localização desativada');
          setLocationAccessMissing(true);
          setForecast(null);
          return;
        }

        setLocationAccessMissing(false);
        setResolvedLocationLabel(
          deviceLocation.label ?? result.locationLabel ?? 'Minha localização'
        );
        setForecast(result);
      } catch (error) {
        setForecast(null);
        setErrorMessage(
          toApiError(error, 'Não foi possível carregar a previsão do tempo.').message
        );
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [isAuthenticated, isRestoring]
  );

  useFocusEffect(
    useCallback(() => {
      void loadWeather('initial');
    }, [loadWeather])
  );

  const handleBack = () => {
    router.navigate('/');
  };

  const handleRequestLocationAccess = async () => {
    try {
      await updateProfilePreferences({ locationEnabled: true });
    } catch {
      // Proceed to check device location even if preference sync fails.
    }

    const deviceLocation = await getDeviceWeatherLocation();

    if (deviceLocation.coords) {
      await loadWeather('refresh');
      return;
    }

    if (deviceLocation.permissionDenied && !deviceLocation.canAskAgain) {
      setIsPermissionGuideVisible(true);
      return;
    }

    showToast({
      type: 'info',
      message: 'Permita o acesso à localização para ver a previsão da sua região.',
    });
  };

  const isApiAvailable = Boolean(forecast?.available);
  const currentTemp =
    isApiAvailable && forecast?.current.temperature != null
      ? Math.round(forecast.current.temperature)
      : 28;
  const currentCondition =
    isApiAvailable && forecast?.current.condition
      ? forecast.current.condition
      : 'Parcialmente nublado';
  const currentCategory = isApiAvailable
    ? forecast?.current.conditionCategory ?? 'PARTLY_CLOUDY'
    : 'PARTLY_CLOUDY';

  const feelsLikeTemp = Math.max(currentTemp - 2, 0);
  const humidityText =
    isApiAvailable && forecast?.current.precipitationProbability != null
      ? `${Math.max(40, Math.min(95, 60 + Math.round(forecast.current.precipitationProbability / 4)))}%`
      : '64%';

  const dailyList =
    isApiAvailable && forecast && forecast.daily.length > 0
      ? (forecast.daily.length > 1
          ? forecast.daily.slice(1, 6)
          : forecast.daily.slice(0, 5)
        ).map(formatDailyItem)
      : FALLBACK_DAILY_ITEMS;

  const careTip =
    isApiAvailable && forecast?.rainAlert.rainExpected
      ? 'Há previsão de chuva forte. Proteja suas plantas sensíveis e verifique a drenagem dos vasos.'
      : currentTemp >= 27
        ? 'O clima está quente. Verifique a umidade do solo antes de regar suas plantas.'
        : 'Clima ameno para suas plantas. Mantenha a rotina normal de rega e observação do solo.';

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: Math.max(44, insets.top),
            paddingBottom: spacing.lg,
            paddingHorizontal: isCompact ? spacing.md : spacing.lg,
          },
        ]}
        refreshControl={
          <RefreshControl
            colors={[colors.semantic.actionPrimary]}
            onRefresh={() => void loadWeather('refresh')}
            refreshing={isRefreshing}
            tintColor={colors.semantic.actionPrimary}
          />
        }
        showsVerticalScrollIndicator={false}>
        <View style={styles.innerContainer}>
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
            Clima
          </Typography>
        </View>

        <Typography style={styles.subtitle}>O clima ideal para suas plantas</Typography>

        <View style={styles.locationBadgeRow}>
          <SymbolView
            accessibilityElementsHidden
            importantForAccessibility="no"
            name={{ ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' }}
            size={18}
            tintColor={colors.semantic.actionPrimary}
          />
          <Typography numberOfLines={1} style={styles.locationText}>
            {resolvedLocationLabel}
          </Typography>
        </View>

        <FeedbackBanner message={errorMessage} variant="error" />

        {isLoading && !forecast && !locationAccessMissing ? (
          <View style={styles.initialLoadingState}>
            <ActivityIndicator color={colors.semantic.actionPrimary} size="large" />
            <Typography style={styles.loadingText}>Obtendo localização e previsão...</Typography>
          </View>
        ) : locationAccessMissing ? (
          <View style={styles.locationPromptCard}>
            <View style={styles.locationPromptIcon}>
              <SymbolView
                accessibilityElementsHidden
                importantForAccessibility="no"
                name={{ ios: 'location.fill', android: 'location_on', web: 'location_on' }}
                size={24}
                tintColor={colors.semantic.actionPrimary}
              />
            </View>
            <Typography style={styles.locationPromptTitle}>
              Acesso à localização necessário
            </Typography>
            <Typography style={styles.locationPromptText}>
              Para exibir a previsão do tempo exata da sua região e ajudar nos cuidados das suas
              plantas, permita o acesso à sua localização.
            </Typography>
            <Pressable
              accessibilityRole="button"
              onPress={() => void handleRequestLocationAccess()}
              style={({ pressed }) => [
                styles.locationPromptButton,
                pressed && styles.locationPromptButtonPressed,
              ]}>
              <Typography style={styles.locationPromptButtonText}>
                Permitir localização
              </Typography>
            </Pressable>
          </View>
        ) : (
          <>
            <View style={styles.heroCard}>
          <View style={styles.heroTopRow}>
            <View style={styles.heroMainInfo}>
              <Typography style={styles.todayLabel}>{formatTodayLabel()}</Typography>
              <Typography style={styles.heroTemp}>{currentTemp}°</Typography>
              <Typography style={styles.heroCondition}>{currentCondition}</Typography>
            </View>

            <View style={styles.heroIconCircle}>
              <SymbolView
                accessibilityElementsHidden
                importantForAccessibility="no"
                name={getWeatherIcon(currentCategory)}
                size={28}
                tintColor={colors.semantic.actionPrimary}
              />
            </View>
          </View>

          <View style={styles.metricsRow}>
            <View style={styles.metricCard}>
              <Typography style={styles.metricLabel}>Sensação</Typography>
              <Typography style={styles.metricValue}>{feelsLikeTemp}°</Typography>
            </View>
            <View style={styles.metricCard}>
              <Typography style={styles.metricLabel}>Umidade</Typography>
              <Typography style={styles.metricValue}>{humidityText}</Typography>
            </View>
            <View style={styles.metricCard}>
              <Typography style={styles.metricLabel}>Vento</Typography>
              <Typography style={styles.metricValue}>12 km/h</Typography>
            </View>
          </View>
        </View>

        <View style={styles.sectionHeaderRow}>
          <Typography style={styles.sectionTitleNoMargin}>Previsão de hoje</Typography>
          <Typography style={styles.demoLabel}>Demonstração</Typography>
        </View>

        <ScrollView
          contentContainerStyle={styles.hourlyRow}
          horizontal
          showsHorizontalScrollIndicator={false}>
          {HOURLY_DEMO_ITEMS.map((item) => (
            <View
              key={item.id}
              style={[styles.hourlyCard, isCompact && styles.hourlyCardCompact]}>
              <Typography style={styles.hourlyTime}>{item.time}</Typography>
              <SymbolView
                accessibilityElementsHidden
                importantForAccessibility="no"
                name={item.icon}
                size={20}
                tintColor={colors.semantic.actionPrimary}
              />
              <Typography style={styles.hourlyTemp}>{item.temp}°</Typography>
              <Typography style={styles.hourlyRain}>{item.rain}%</Typography>
            </View>
          ))}
        </ScrollView>

        <Typography style={styles.sectionTitle}>Próximos 5 dias</Typography>

        <View style={styles.dailyList}>
          {dailyList.map((item) => (
            <View key={item.date} style={styles.dailyCard}>
              <View style={styles.dailyDateColumn}>
                <Typography style={styles.dailyWeekday}>{item.weekday}</Typography>
                <Typography style={styles.dailyDate}>{item.dateLabel}</Typography>
              </View>

              <View style={styles.dailyIconSlot}>
                <SymbolView
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                  name={getWeatherIcon(item.category)}
                  size={22}
                  tintColor={colors.semantic.actionPrimary}
                />
              </View>

              <View style={styles.dailyTempColumn}>
                <Typography style={styles.dailyTempRange}>
                  {item.tempMax}° / {item.tempMin}°
                </Typography>
                <Typography style={styles.dailyRainText}>{item.rainProbability}% chuva</Typography>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.tipCard}>
          <View style={styles.tipIconBox}>
            <SymbolView
              accessibilityElementsHidden
              importantForAccessibility="no"
              name={{ ios: 'leaf', android: 'eco', web: 'eco' }}
              size={20}
              tintColor={colors.semantic.actionPrimary}
            />
          </View>
          <View style={styles.tipCopy}>
            <Typography style={styles.tipTitle}>Dica de cuidado</Typography>
            <Typography style={styles.tipText}>{careTip}</Typography>
          </View>
        </View>
          </>
        )}
        </View>
      </ScrollView>

      <HomeBottomNavigation activeTab="weather" bottomInset={insets.bottom} />

      <Modal
        animationType="fade"
        onRequestClose={() => setIsPermissionGuideVisible(false)}
        transparent
        visible={isPermissionGuideVisible}>
        <View style={styles.guideBackdrop}>
          <View style={styles.guideCard}>
            <Typography style={styles.guideTitle}>Permissão bloqueada no dispositivo</Typography>
            <Typography style={styles.guideText}>
              {Platform.OS === 'web'
                ? 'O navegador bloqueou a localização para este site. Clique no ícone de cadeado ao lado do endereço para permitir e tente novamente.'
                : 'O acesso à localização foi bloqueado anteriormente no sistema. Você pode liberá-lo nas configurações do aplicativo.'}
            </Typography>
            <View style={styles.guideActions}>
              <Pressable
                accessibilityRole="button"
                onPress={() => setIsPermissionGuideVisible(false)}
                style={styles.guideCloseButton}>
                <Typography style={styles.guideCloseText}>Entendi</Typography>
              </Pressable>
              {Platform.OS !== 'web' ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setIsPermissionGuideVisible(false);
                    void Linking.openSettings().catch(() => undefined);
                  }}
                  style={styles.guideSettingsButton}>
                  <Typography style={styles.guideSettingsText}>Configurações</Typography>
                </Pressable>
              ) : null}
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
    alignItems: 'center',
  },
  innerContainer: {
    width: '100%',
    maxWidth: 640,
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
  subtitle: {
    marginTop: 8,
    color: colors.semantic.textSecondary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    lineHeight: 21,
    letterSpacing: 0,
  },
  locationBadgeRow: {
    marginTop: 14,
    minHeight: 46,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: colors.semantic.surfaceSecondary,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  locationText: {
    flex: 1,
    color: colors.green[900],
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.md,
    lineHeight: 20,
  },
  initialLoadingState: {
    paddingVertical: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  loadingText: {
    color: colors.semantic.textMuted,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
  },
  guideBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(23, 34, 27, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  guideCard: {
    width: '100%',
    maxWidth: 400,
    borderRadius: radius.xl,
    backgroundColor: colors.semantic.surface,
    padding: spacing.lg,
    gap: 12,
  },
  guideTitle: {
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.lg,
    lineHeight: 24,
  },
  guideText: {
    color: colors.semantic.textSecondary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    lineHeight: 21,
  },
  guideActions: {
    marginTop: 4,
    flexDirection: 'row',
    gap: 10,
  },
  guideCloseButton: {
    flex: 1,
    minHeight: 46,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: colors.semantic.surfaceSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guideCloseText: {
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
  },
  guideSettingsButton: {
    flex: 1,
    minHeight: 46,
    borderRadius: 14,
    backgroundColor: colors.semantic.actionPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guideSettingsText: {
    color: colors.semantic.textInverse,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
  },
  locationPromptCard: {
    marginTop: 16,
    borderRadius: radius.xl,
    backgroundColor: colors.green[50],
    padding: spacing.lg,
    alignItems: 'center',
    gap: 10,
  },
  locationPromptIcon: {
    width: 48,
    height: 48,
    borderRadius: radius.full,
    backgroundColor: colors.semantic.surfaceSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationPromptTitle: {
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.lg,
    lineHeight: 24,
    textAlign: 'center',
  },
  locationPromptText: {
    color: colors.semantic.textSecondary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    lineHeight: 21,
    textAlign: 'center',
  },
  locationPromptButton: {
    marginTop: 6,
    minHeight: 46,
    borderRadius: 14,
    backgroundColor: colors.semantic.actionPrimary,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationPromptButtonPressed: {
    opacity: 0.9,
  },
  locationPromptButtonText: {
    color: colors.semantic.textInverse,
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
  },
  heroCard: {
    marginTop: 16,
    borderRadius: radius.xl,
    backgroundColor: colors.green[50],
    padding: spacing.md,
    gap: 16,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  heroMainInfo: {
    flex: 1,
  },
  todayLabel: {
    color: colors.semantic.actionPrimary,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.sm,
    lineHeight: 18,
  },
  heroTemp: {
    marginTop: 2,
    color: colors.green[800],
    fontFamily: typography.fontFamily.bold,
    fontSize: 38,
    lineHeight: 44,
  },
  heroCondition: {
    color: colors.semantic.textSecondary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    lineHeight: 20,
  },
  heroIconCircle: {
    width: 64,
    height: 64,
    borderRadius: radius.full,
    backgroundColor: colors.semantic.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.green[100],
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  metricCard: {
    flex: 1,
    borderRadius: radius.lg,
    backgroundColor: colors.semantic.surfaceSecondary,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 2,
  },
  metricLabel: {
    color: colors.semantic.textMuted,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    lineHeight: 16,
  },
  metricValue: {
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.base,
    lineHeight: 22,
  },
  sectionHeaderRow: {
    marginTop: 22,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitleNoMargin: {
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.lg,
    lineHeight: 24,
  },
  demoLabel: {
    color: colors.semantic.textMuted,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    lineHeight: 16.8,
  },
  sectionTitle: {
    marginTop: 22,
    marginBottom: 12,
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.lg,
    lineHeight: 24,
  },
  hourlyRow: {
    flexGrow: 1,
    flexDirection: 'row',
    gap: 8,
  },
  hourlyCard: {
    flex: 1,
    minWidth: 60,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: colors.semantic.surfaceSecondary,
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 6,
  },
  hourlyCardCompact: {
    minWidth: 56,
    paddingHorizontal: 4,
  },
  hourlyTime: {
    color: colors.semantic.textMuted,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    lineHeight: 16,
  },
  hourlyTemp: {
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.base,
    lineHeight: 20,
  },
  hourlyRain: {
    color: colors.semantic.textMuted,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    lineHeight: 16,
  },
  dailyList: {
    gap: 10,
  },
  dailyCard: {
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: colors.semantic.surfaceSecondary,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dailyDateColumn: {
    width: 68,
    gap: 2,
  },
  dailyWeekday: {
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
    lineHeight: 20,
  },
  dailyDate: {
    color: colors.semantic.textMuted,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    lineHeight: 16,
  },
  dailyIconSlot: {
    width: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dailyTempColumn: {
    flex: 1,
    gap: 2,
  },
  dailyTempRange: {
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
    lineHeight: 20,
  },
  dailyRainText: {
    color: colors.semantic.textMuted,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    lineHeight: 16,
  },
  tipCard: {
    marginTop: 20,
    borderRadius: radius.xl,
    backgroundColor: colors.green[50],
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  tipIconBox: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.green[100],
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipCopy: {
    flex: 1,
    gap: 4,
  },
  tipTitle: {
    color: colors.green[800],
    fontFamily: typography.fontFamily.semibold,
    fontSize: typography.fontSize.md,
    lineHeight: 20,
  },
  tipText: {
    color: colors.semantic.textSecondary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    lineHeight: 20,
  },
});
