import { TemperatureUnit } from '@prisma/client';

export const WEATHER_PROVIDER_PORT = Symbol('WEATHER_PROVIDER_PORT');

export type WeatherLocationSource =
  'USER_LOCATION' | 'MANUAL_CITY' | 'UNSPECIFIED';

export interface WeatherSummaryRequest {
  source: WeatherLocationSource;
  latitude?: number;
  longitude?: number;
  city?: string;
  temperatureUnit: TemperatureUnit;
}

export interface WeatherSummaryResult {
  available: boolean;
  status: 'AVAILABLE' | 'UNAVAILABLE';
  source: WeatherLocationSource;
  locationLabel: string | null;
  temperatureUnit: TemperatureUnit;
  currentTemperature: number | null;
  condition: string | null;
  precipitationProbability: number | null;
  forecastAvailable: boolean;
  message: string | null;
}

export interface WeatherProviderPort {
  getSummary(request: WeatherSummaryRequest): Promise<WeatherSummaryResult>;
}
