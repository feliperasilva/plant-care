import { apiClient } from '../api/client';
import { toApiError } from '../api/errors';

export type CareType = 'WATERING' | 'MISTING' | 'FERTILIZING' | 'PRUNING' | 'REPOTTING' | 'OTHER';

export interface HomeCareItemDto {
  id: string;
  plantId: string;
  plantName: string;
  type: CareType;
  scheduledAt: string;
  recurrenceType: string;
  recurrenceIntervalDays: number | null;
  status: string;
  notes: string | null;
  isOverdue: boolean;
}

export interface HomeFloristItemDto {
  id: string;
  name: string;
  coverImageUrl: string | null;
  shortDescription: string | null;
  location: {
    city: string;
    state: string;
    summary: string;
  };
  isFollowing: boolean;
}

export interface HomeWeatherDto {
  available: boolean;
  status: 'AVAILABLE' | 'UNAVAILABLE';
  source: 'USER_LOCATION' | 'MANUAL_CITY' | 'UNSPECIFIED';
  locationLabel: string | null;
  temperatureUnit: 'CELSIUS' | 'FAHRENHEIT';
  currentTemperature: number | null;
  condition: string | null;
  precipitationProbability: number | null;
  forecastAvailable: boolean;
  message: string | null;
}

export interface HomeResponseDto {
  greeting: {
    userName: string;
    avatarUrl: string | null;
    message: string;
  };
  garden: {
    plantsCount: number;
    todayTasksCount: number;
    overdueTasksCount: number;
    pendingTasksCount: number;
    hasPlants: boolean;
  };
  tasks: {
    today: HomeCareItemDto[];
    overdue: HomeCareItemDto[];
    summary: {
      total: number;
      overdueCount: number;
      todayCount: number;
    };
  };
  featuredFlorists: {
    items: HomeFloristItemDto[];
    total: number;
    isEmpty: boolean;
  };
  weather: HomeWeatherDto;
  productRecommendation: {
    available: boolean;
    status: string;
    item: null;
    message: string;
  };
}

export interface FetchHomeParams {
  tzOffsetMinutes?: number;
  lat?: number;
  lon?: number;
  city?: string;
  floristsLimit?: number;
}

export async function fetchHomeRequest(params?: FetchHomeParams): Promise<HomeResponseDto> {
  try {
    const response = await apiClient.get<HomeResponseDto>('/home', {
      params: {
        tzOffsetMinutes: params?.tzOffsetMinutes ?? -new Date().getTimezoneOffset(),
        lat: params?.lat,
        lon: params?.lon,
        city: params?.city,
        floristsLimit: params?.floristsLimit ?? 1,
      },
    });
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível carregar os dados da tela inicial.');
  }
}
