import { useCallback, useEffect, useMemo, useState } from 'react';

import { useAuth } from '@/features/auth/AuthContext';
import { toApiError } from '@/services/api/errors';
import {
  type CareType,
  fetchHomeRequest,
  type HomeCareItemDto,
  type HomeResponseDto,
} from '@/services/home/homeApi';
import { getDeviceWeatherLocation } from '@/services/location/deviceLocation';

import type {
  CareTaskDemo,
  CareTaskKind,
  FloristDemo,
  WeatherDemo,
} from './data/homeDemoData';

const DEFAULT_PLANT_IMAGE = require('../../../assets/images/home/care-monstera.png') as number;
const DEFAULT_MISTING_IMAGE = require('../../../assets/images/home/care-peace-lily.png') as number;

export interface HomeViewData {
  greetingName: string;
  plantsCount: string;
  tasksTodayCount: string;
  pendingTasksLabel: string;
  careTasks: CareTaskDemo[];
  florist: FloristDemo | null;
  weather: WeatherDemo;
}

const CARE_TYPE_LABELS: Record<CareType, string> = {
  WATERING: 'Regar o solo',
  MISTING: 'Borrifar as folhas',
  FERTILIZING: 'Adubar o solo',
  PRUNING: 'Podar a planta',
  REPOTTING: 'Trocar de vaso',
  OTHER: 'Cuidado agendado',
};

function formatTwoDigits(value: number): string {
  return String(Math.max(0, value)).padStart(2, '0');
}

function formatPendingTasksLabel(count: number): string {
  if (count === 0) {
    return 'Nenhuma pendente';
  }
  if (count === 1) {
    return '1 pendente';
  }
  return `${count} pendentes`;
}

function mapCareItemToView(item: HomeCareItemDto): CareTaskDemo {
  const kind: CareTaskKind = item.type === 'MISTING' ? 'misting' : 'watering';
  const baseLabel = CARE_TYPE_LABELS[item.type] ?? 'Cuidado agendado';
  const taskLabel = item.isOverdue ? `${baseLabel} · Atrasado` : baseLabel;

  return {
    id: item.id,
    plantName: item.plantName,
    taskLabel,
    kind,
    imageSource: kind === 'misting' ? DEFAULT_MISTING_IMAGE : DEFAULT_PLANT_IMAGE,
  };
}

function mapHomeResponseToView(response: HomeResponseDto): HomeViewData {
  const combinedTasks = [...response.tasks.overdue, ...response.tasks.today];
  const firstFlorist = response.featuredFlorists.items[0] ?? null;

  const weatherTemperature =
    response.weather.available && response.weather.currentTemperature !== null
      ? `${Math.round(response.weather.currentTemperature)}°`
      : '--°';

  const weatherCondition = response.weather.available
    ? (response.weather.condition ?? 'Previsão disponível')
    : (response.weather.message ?? 'Clima indisponível no momento');

  return {
    greetingName: response.greeting.userName.trim() || 'Visitante',
    plantsCount: formatTwoDigits(response.garden.plantsCount),
    tasksTodayCount: formatTwoDigits(response.garden.todayTasksCount),
    pendingTasksLabel: formatPendingTasksLabel(response.garden.pendingTasksCount),
    careTasks: combinedTasks.map(mapCareItemToView),
    florist: firstFlorist
      ? {
          name: firstFlorist.name,
          locationLabel: firstFlorist.location.summary,
          disclosureLabel: 'Floricultura em destaque',
        }
      : null,
    weather: {
      title: response.weather.locationLabel
        ? `Clima em ${response.weather.locationLabel}`
        : 'Clima de hoje',
      temperatureLabel: weatherTemperature,
      conditionLabel: weatherCondition,
      forecastLabel: response.weather.forecastAvailable ? 'Ver previsão' : 'Atualizar local',
    },
  };
}

async function fetchHomeWithDeviceLocation(): Promise<HomeResponseDto> {
  const deviceLocation = await getDeviceWeatherLocation();
  const response = await fetchHomeRequest(
    deviceLocation.coords
      ? { lat: deviceLocation.coords.lat, lon: deviceLocation.coords.lon }
      : { city: 'Igarassu, PE' }
  );

  if (response.weather.available && !response.weather.locationLabel && deviceLocation.label) {
    return {
      ...response,
      weather: {
        ...response.weather,
        locationLabel: deviceLocation.label,
      },
    };
  }

  return response;
}

export function useHomeData() {
  const { isAuthenticated, isRestoring } = useAuth();
  const [rawData, setRawData] = useState<HomeResponseDto | null>(null);
  const [isFetching, setIsFetching] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadHome = useCallback(async (isRefreshCall = false) => {
    if (isRefreshCall) {
      setIsRefreshing(true);
    } else {
      setIsFetching(true);
    }
    setErrorMessage(null);

    try {
      const response = await fetchHomeWithDeviceLocation();
      setRawData(response);
    } catch (error) {
      setErrorMessage(toApiError(error).message);
    } finally {
      setIsFetching(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (isRestoring || !isAuthenticated) {
      return;
    }

    let isCancelled = false;

    async function fetchInitial() {
      try {
        const response = await fetchHomeWithDeviceLocation();
        if (!isCancelled) {
          setRawData(response);
          setErrorMessage(null);
        }
      } catch (error) {
        if (!isCancelled) {
          setErrorMessage(toApiError(error).message);
        }
      }
    }

    void fetchInitial();

    return () => {
      isCancelled = true;
    };
  }, [isAuthenticated, isRestoring]);

  const data = useMemo(
    () => (isAuthenticated && rawData ? mapHomeResponseToView(rawData) : null),
    [isAuthenticated, rawData],
  );

  const refresh = useCallback(() => {
    if (!isAuthenticated || isRefreshing) {
      return;
    }
    void loadHome(true);
  }, [isAuthenticated, isRefreshing, loadHome]);

  return {
    data,
    isLoading: isRestoring || (isAuthenticated && !rawData && !errorMessage) || isFetching,
    isRefreshing,
    errorMessage: isAuthenticated ? errorMessage : null,
    refresh,
  };
}
