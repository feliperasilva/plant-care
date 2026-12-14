import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useAuth } from '@/features/auth/AuthContext';
import { hydrateLocalPlantPhotos, useLocalPlantPhotos } from '@/features/plant/plantPhotoStore';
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

function mapCareTypeToKind(type: CareType): CareTaskKind {
  switch (type) {
    case 'WATERING':
      return 'watering';
    case 'MISTING':
      return 'misting';
    case 'FERTILIZING':
      return 'fertilizing';
    case 'PRUNING':
      return 'pruning';
    case 'REPOTTING':
      return 'repotting';
    default:
      return 'other';
  }
}

function mapCareItemToView(
  item: HomeCareItemDto,
  localPhotos: Record<string, string>
): CareTaskDemo {
  const kind = mapCareTypeToKind(item.type);
  const baseLabel = CARE_TYPE_LABELS[item.type] ?? 'Cuidado agendado';
  const taskLabel = item.isOverdue ? `${baseLabel} · Atrasado` : baseLabel;

  return {
    id: item.id,
    plantId: item.plantId,
    plantName: item.plantName,
    taskLabel,
    kind,
    imageSource: kind === 'misting' ? DEFAULT_MISTING_IMAGE : DEFAULT_PLANT_IMAGE,
    imageUri: localPhotos[item.plantId] ?? null,
  };
}

function mapHomeResponseToView(
  response: HomeResponseDto,
  localPhotos: Record<string, string>
): HomeViewData {
  const combinedTasks = [...response.tasks.overdue, ...response.tasks.today];
  const firstFlorist = response.featuredFlorists.items[0] ?? null;

  const weatherTemperature =
    response.weather.available && response.weather.currentTemperature !== null
      ? `${Math.round(response.weather.currentTemperature)}°`
      : '--°';

  const weatherCondition = response.weather.available
    ? (response.weather.condition ?? 'Previsão disponível')
    : 'Permita o acesso à localização para ver o clima da sua região.';

  const tasksTodayTotal = response.tasks.summary?.total ?? combinedTasks.length;

  return {
    greetingName: response.greeting.userName.trim() || 'Visitante',
    plantsCount: formatTwoDigits(response.garden.plantsCount),
    tasksTodayCount: formatTwoDigits(tasksTodayTotal),
    pendingTasksLabel: formatPendingTasksLabel(
      Math.max(response.garden.pendingTasksCount, tasksTodayTotal)
    ),
    careTasks: combinedTasks.map((item) => mapCareItemToView(item, localPhotos)),
    florist: firstFlorist
      ? {
          name: firstFlorist.name,
          locationLabel: firstFlorist.location.summary,
          disclosureLabel: 'Floricultura em destaque',
        }
      : null,
    weather: {
      title: response.weather.available ? 'Clima hoje' : 'Clima da sua região',
      temperatureLabel: weatherTemperature,
      conditionLabel: weatherCondition,
      forecastLabel: response.weather.available ? 'Ver previsão' : 'Ativar local',
    },
  };
}

async function fetchHomeWithDeviceLocation(): Promise<HomeResponseDto> {
  const deviceLocation = await getDeviceWeatherLocation();
  const response = await fetchHomeRequest(
    deviceLocation.coords
      ? { lat: deviceLocation.coords.lat, lon: deviceLocation.coords.lon }
      : undefined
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
  const localPhotos = useLocalPlantPhotos();
  const [rawData, setRawData] = useState<HomeResponseDto | null>(null);
  const [isFetching, setIsFetching] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const isRefreshingRef = useRef(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadHome = useCallback(async (isRefreshCall = false) => {
    if (isRefreshCall) {
      isRefreshingRef.current = true;
      setIsRefreshing(true);
    } else {
      setIsFetching(true);
    }
    setErrorMessage(null);

    try {
      const [response] = await Promise.all([
        fetchHomeWithDeviceLocation(),
        hydrateLocalPlantPhotos(),
      ]);
      setRawData(response);
    } catch (error) {
      setErrorMessage(toApiError(error).message);
    } finally {
      isRefreshingRef.current = false;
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
        const [response] = await Promise.all([
          fetchHomeWithDeviceLocation(),
          hydrateLocalPlantPhotos(),
        ]);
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
    () => (isAuthenticated && rawData ? mapHomeResponseToView(rawData, localPhotos) : null),
    [isAuthenticated, localPhotos, rawData],
  );

  const refresh = useCallback(() => {
    if (!isAuthenticated || isRefreshingRef.current) {
      return;
    }
    void loadHome(true);
  }, [isAuthenticated, loadHome]);

  return {
    data,
    isLoading:
      isRestoring || (isAuthenticated && !rawData && !errorMessage) || (isFetching && !rawData),
    isRefreshing,
    errorMessage: isAuthenticated ? errorMessage : null,
    refresh,
  };
}
