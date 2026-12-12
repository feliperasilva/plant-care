import { useFocusEffect, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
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
import { HomeBottomNavigation } from '@/features/home/components/HomeBottomNavigation';
import { toApiError } from '@/services/api/errors';
import { getDeviceWeatherLocation } from '@/services/location/deviceLocation';
import {
  getWeatherForecast,
  type DailyForecastDto,
  type WeatherForecastDto,
} from '@/services/weather/weatherApi';
import { colors, radius, spacing, typography } from '@/theme';

const DEVICE_LOCATION_OPTION = 'Usar localização atual';
const FALLBACK_CITY = 'Igarassu, PE';

const PRESET_CITIES = [
  DEVICE_LOCATION_OPTION,
  'Igarassu, PE',
  'Recife, PE',
  'São Paulo, SP',
  'Rio de Janeiro, RJ',
  'Belo Horizonte, MG',
] as const;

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
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const { width } = useWindowDimensions();
  const isCompact = width < 380;

  const [selectedOption, setSelectedOption] = useState<string>(DEVICE_LOCATION_OPTION);
  const [resolvedLocationLabel, setResolvedLocationLabel] = useState<string>('Minha localização');
  const [isLocationOpen, setIsLocationOpen] = useState(false);
  const [forecast, setForecast] = useState<WeatherForecastDto | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadWeather = useCallback(
    async (option: string, mode: 'initial' | 'refresh' = 'initial') => {
      if (mode === 'refresh') {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setErrorMessage(null);

      try {
        let result: WeatherForecastDto;

        if (option === DEVICE_LOCATION_OPTION) {
          const deviceLocation = await getDeviceWeatherLocation();
          if (deviceLocation.coords) {
            result = await getWeatherForecast({
              lat: deviceLocation.coords.lat,
              lon: deviceLocation.coords.lon,
              days: 6,
            });

            if (result.available) {
              setResolvedLocationLabel(
                deviceLocation.label ?? result.locationLabel ?? 'Minha localização'
              );
            } else {
              // Fallback to default city if user disabled location in profile preferences.
              result = await getWeatherForecast({ city: FALLBACK_CITY, days: 6 });
              setResolvedLocationLabel(FALLBACK_CITY);
            }
          } else {
            if (deviceLocation.permissionDenied) {
              showToast({
                type: 'info',
                message: 'Permissão de localização negada. Exibindo previsão padrão.',
              });
            }
            result = await getWeatherForecast({ city: FALLBACK_CITY, days: 6 });
            setResolvedLocationLabel(FALLBACK_CITY);
          }
        } else {
          setResolvedLocationLabel(option);
          result = await getWeatherForecast({ city: option, days: 6 });
        }

        setForecast(result);
        if (!result.available && result.message) {
          setErrorMessage(result.message);
        }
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
    [showToast]
  );

  useFocusEffect(
    useCallback(() => {
      void loadWeather(selectedOption, 'initial');
    }, [loadWeather, selectedOption])
  );

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/');
  };

  const handleSelectCity = (city: string) => {
    setSelectedOption(city);
    setIsLocationOpen(false);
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
            onRefresh={() => void loadWeather(selectedOption, 'refresh')}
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

        <View style={styles.locationWrapper}>
          <Pressable
            accessibilityLabel={`Localização selecionada: ${resolvedLocationLabel}`}
            accessibilityRole="button"
            accessibilityState={{ expanded: isLocationOpen }}
            onPress={() => setIsLocationOpen((current) => !current)}
            style={styles.locationSelector}>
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
            <SymbolView
              accessibilityElementsHidden
              importantForAccessibility="no"
              name={
                isLocationOpen
                  ? { ios: 'chevron.up', android: 'expand_less', web: 'expand_less' }
                  : { ios: 'chevron.down', android: 'expand_more', web: 'expand_more' }
              }
              size={18}
              tintColor={colors.semantic.actionPrimary}
            />
          </Pressable>

          {isLocationOpen ? (
            <View style={styles.locationDropdown}>
              {PRESET_CITIES.map((city, index) => {
                const isSelected = city === selectedOption;
                return (
                  <Pressable
                    key={city}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: isSelected }}
                    onPress={() => handleSelectCity(city)}
                    style={[
                      styles.presetRow,
                      index < PRESET_CITIES.length - 1 && styles.presetDivider,
                    ]}>
                    <Typography
                      style={[
                        styles.presetLabel,
                        isSelected && styles.presetLabelSelected,
                      ]}>
                      {city}
                    </Typography>
                    {isSelected ? (
                      <SymbolView
                        accessibilityElementsHidden
                        importantForAccessibility="no"
                        name={{ ios: 'checkmark', android: 'check', web: 'check' }}
                        size={16}
                        tintColor={colors.semantic.actionPrimary}
                      />
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          ) : null}
        </View>

        {isLoading && !forecast ? (
          <View style={styles.loadingBanner}>
            <ActivityIndicator color={colors.semantic.actionPrimary} size="small" />
            <Typography style={styles.loadingText}>Atualizando previsão...</Typography>
          </View>
        ) : null}

        <FeedbackBanner message={errorMessage} variant="error" />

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
        </View>
      </ScrollView>

      <HomeBottomNavigation activeTab="weather" bottomInset={insets.bottom} />
    </View>
  );
}

const styles = StyleSheet.create({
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
  locationWrapper: {
    marginTop: 14,
    position: 'relative',
    zIndex: 50,
  },
  locationSelector: {
    minHeight: 48,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: '#FFFFFF',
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
  loadingBanner: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  loadingText: {
    color: colors.semantic.textMuted,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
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
    backgroundColor: '#FFFFFF',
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
    backgroundColor: '#FFFFFF',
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
    backgroundColor: '#FFFFFF',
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
    backgroundColor: '#FFFFFF',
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
  locationDropdown: {
    position: 'absolute',
    top: 54,
    left: 0,
    right: 0,
    zIndex: 60,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.semantic.border,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    shadowColor: colors.neutral.gray900,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 6,
  },
  presetRow: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  presetDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral.gray200,
  },
  presetLabel: {
    color: colors.semantic.textPrimary,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
  },
  presetLabelSelected: {
    color: colors.semantic.actionPrimary,
    fontFamily: typography.fontFamily.semibold,
  },
});
