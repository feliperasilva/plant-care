import { apiClient } from '../api/client';
import { toApiError } from '../api/errors';

export interface DailyForecastDto {
  date: string;
  weatherCode: number | null;
  condition: string | null;
  conditionCategory: string | null;
  tempMin: number | null;
  tempMax: number | null;
  precipitationProbabilityMax: number | null;
  precipitationSumMm: number | null;
}

export interface WeatherForecastDto {
  provider: 'open-meteo';
  available: boolean;
  status: 'AVAILABLE' | 'UNAVAILABLE';
  source: 'USER_LOCATION' | 'MANUAL_CITY' | 'UNSPECIFIED';
  locationLabel: string | null;
  temperatureUnit: 'CELSIUS' | 'FAHRENHEIT';
  current: {
    temperature: number | null;
    condition: string | null;
    conditionCategory: string | null;
    weatherCode: number | null;
    precipitationProbability: number | null;
    precipitationMm: number | null;
  };
  daily: DailyForecastDto[];
  rainAlert: {
    rainExpected: boolean;
    maxPrecipitationProbability: number | null;
  };
  message: string | null;
}

export async function getWeatherForecast(params: {
  lat?: number;
  lon?: number;
  city?: string;
  days?: number;
}): Promise<WeatherForecastDto> {
  try {
    const hasCoords = params.lat !== undefined && params.lon !== undefined;
    const response = await apiClient.get<WeatherForecastDto>('/weather', {
      params: {
        ...(hasCoords
          ? { lat: params.lat, lon: params.lon }
          : params.city?.trim()
            ? { city: params.city.trim() }
            : {}),
        days: params.days ?? 6,
      },
    });
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível carregar a previsão do tempo.');
  }
}
