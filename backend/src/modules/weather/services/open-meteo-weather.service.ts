import { Inject, Injectable, Logger } from '@nestjs/common';
import { TemperatureUnit } from '@prisma/client';
import {
  CACHE_PORT,
  type CachePort,
} from '../../../common/contracts/cache.port';
import { loadWeatherConfig } from '../../../config/weather.config';
import type {
  WeatherLocationSource,
  WeatherProviderPort,
  WeatherSummaryRequest,
  WeatherSummaryResult,
} from '../../home/contracts/weather-provider.port';
import { mapWmoWeatherCode } from './wmo-weather-code.util';

const GEOCODING_CACHE_TTL_SECONDS = 24 * 60 * 60;
const WEATHER_FORECAST_CACHE_PREFIX = 'weather:forecast:';
const WEATHER_GEO_CACHE_PREFIX = 'weather:geo:';
const RAIN_ALERT_PROBABILITY_THRESHOLD = 50;

interface ResolvedCoordinates {
  latitude: number;
  longitude: number;
  locationLabel: string | null;
}

interface OpenMeteoGeoResponse {
  results?: Array<{
    name?: unknown;
    admin1?: unknown;
    country?: unknown;
    latitude?: unknown;
    longitude?: unknown;
  }>;
}

interface OpenMeteoForecastResponse {
  current?: {
    temperature_2m?: unknown;
    precipitation?: unknown;
    precipitation_probability?: unknown;
    weather_code?: unknown;
  };
  daily?: {
    time?: unknown[];
    weather_code?: unknown[];
    temperature_2m_max?: unknown[];
    temperature_2m_min?: unknown[];
    precipitation_probability_max?: unknown[];
    precipitation_sum?: unknown[];
  };
}

export interface DailyForecastItem {
  date: string;
  weatherCode: number | null;
  condition: string | null;
  conditionCategory: string | null;
  tempMin: number | null;
  tempMax: number | null;
  precipitationProbabilityMax: number | null;
  precipitationSumMm: number | null;
}

export interface WeatherForecastResponse {
  provider: 'open-meteo';
  available: boolean;
  status: 'AVAILABLE' | 'UNAVAILABLE';
  source: WeatherLocationSource;
  locationLabel: string | null;
  temperatureUnit: TemperatureUnit;
  current: {
    temperature: number | null;
    condition: string | null;
    conditionCategory: string | null;
    weatherCode: number | null;
    precipitationProbability: number | null;
    precipitationMm: number | null;
  };
  daily: DailyForecastItem[];
  rainAlert: {
    rainExpected: boolean;
    maxPrecipitationProbability: number | null;
  };
  message: string | null;
}

/**
 * Integrates with Open-Meteo (Forecast + Geocoding) with regional Redis caching and graceful fallbacks.
 */
@Injectable()
export class OpenMeteoWeatherService implements WeatherProviderPort {
  private readonly logger = new Logger(OpenMeteoWeatherService.name);

  constructor(@Inject(CACHE_PORT) private readonly cache: CachePort) {}

  async getSummary(
    request: WeatherSummaryRequest,
  ): Promise<WeatherSummaryResult> {
    const forecast = await this.getForecast({ ...request, days: 1 });

    return {
      available: forecast.available,
      status: forecast.status,
      source: forecast.source,
      locationLabel: forecast.locationLabel,
      temperatureUnit: forecast.temperatureUnit,
      currentTemperature: forecast.current.temperature,
      condition: forecast.current.condition,
      precipitationProbability: forecast.current.precipitationProbability,
      forecastAvailable: forecast.available,
      message: forecast.message,
    };
  }

  async getForecast(
    request: WeatherSummaryRequest & { days?: number },
  ): Promise<WeatherForecastResponse> {
    const days = request.days ?? 5;

    if (request.source === 'UNSPECIFIED') {
      return this.buildUnavailableResponse(
        request,
        null,
        'Location permission or manual city is required for weather data',
      );
    }

    const coordinates = await this.resolveCoordinates(request);
    if (!coordinates) {
      return this.buildUnavailableResponse(
        request,
        request.source === 'MANUAL_CITY' ? (request.city ?? null) : null,
        request.source === 'MANUAL_CITY'
          ? 'Could not resolve the informed city'
          : 'Weather location is unavailable',
      );
    }

    const config = loadWeatherConfig();
    const roundedLat = coordinates.latitude.toFixed(2);
    const roundedLon = coordinates.longitude.toFixed(2);
    const cacheKey = `${WEATHER_FORECAST_CACHE_PREFIX}${roundedLat}:${roundedLon}:${request.temperatureUnit}:${days}`;

    const cached = await this.cache.get<WeatherForecastResponse>(cacheKey);
    if (cached) {
      return {
        ...cached,
        source: request.source,
        locationLabel: coordinates.locationLabel ?? cached.locationLabel,
      };
    }

    const endpoint = new URL(config.forecastUrl);
    endpoint.searchParams.set('latitude', String(coordinates.latitude));
    endpoint.searchParams.set('longitude', String(coordinates.longitude));
    endpoint.searchParams.set(
      'current',
      'temperature_2m,precipitation,precipitation_probability,weather_code',
    );
    endpoint.searchParams.set(
      'daily',
      'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum',
    );
    endpoint.searchParams.set('forecast_days', String(days));
    endpoint.searchParams.set('timezone', 'auto');
    endpoint.searchParams.set(
      'temperature_unit',
      request.temperatureUnit === TemperatureUnit.FAHRENHEIT
        ? 'fahrenheit'
        : 'celsius',
    );

    const payload = await this.fetchJson<OpenMeteoForecastResponse>(
      endpoint,
      config.timeoutMs,
    );
    if (!payload) {
      return this.buildUnavailableResponse(
        request,
        coordinates.locationLabel,
        'Weather integration is currently unavailable',
      );
    }

    const mapped = this.mapForecastResponse(
      request,
      coordinates.locationLabel,
      payload,
    );

    if (config.cacheTtlSeconds > 0 && mapped.available) {
      await this.cache.set(cacheKey, mapped, config.cacheTtlSeconds);
    }

    return mapped;
  }

  private async resolveCoordinates(
    request: WeatherSummaryRequest,
  ): Promise<ResolvedCoordinates | null> {
    if (request.source === 'USER_LOCATION') {
      if (request.latitude === undefined || request.longitude === undefined) {
        return null;
      }
      return {
        latitude: request.latitude,
        longitude: request.longitude,
        locationLabel: `${request.latitude.toFixed(2)}, ${request.longitude.toFixed(2)}`,
      };
    }

    const city = request.city?.trim();
    if (!city) {
      return null;
    }

    const normalizedCity = city.toLowerCase();
    const geoCacheKey = `${WEATHER_GEO_CACHE_PREFIX}${normalizedCity}`;
    const cachedGeo = await this.cache.get<ResolvedCoordinates>(geoCacheKey);
    if (cachedGeo) {
      return cachedGeo;
    }

    const config = loadWeatherConfig();
    const endpoint = new URL(config.geocodingUrl);
    endpoint.searchParams.set('name', city);
    endpoint.searchParams.set('count', '1');
    endpoint.searchParams.set('language', 'pt');

    const geoPayload = await this.fetchJson<OpenMeteoGeoResponse>(
      endpoint,
      config.timeoutMs,
    );
    const first = Array.isArray(geoPayload?.results)
      ? geoPayload.results[0]
      : undefined;

    if (
      !first ||
      typeof first.latitude !== 'number' ||
      typeof first.longitude !== 'number'
    ) {
      return null;
    }

    const cityName = typeof first.name === 'string' ? first.name : city;
    const region = typeof first.admin1 === 'string' ? first.admin1 : null;
    const resolved: ResolvedCoordinates = {
      latitude: first.latitude,
      longitude: first.longitude,
      locationLabel: region ? `${cityName}, ${region}` : cityName,
    };

    await this.cache.set(geoCacheKey, resolved, GEOCODING_CACHE_TTL_SECONDS);
    return resolved;
  }

  private async fetchJson<T>(
    endpoint: URL,
    timeoutMs: number,
  ): Promise<T | null> {
    try {
      const response = await fetch(endpoint, {
        method: 'GET',
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!response.ok) {
        this.logger.warn(
          `Open-Meteo returned HTTP ${response.status} for ${endpoint.pathname}`,
        );
        return null;
      }

      return (await response.json()) as T;
    } catch {
      this.logger.warn(`Open-Meteo request failed for ${endpoint.pathname}`);
      return null;
    }
  }

  private mapForecastResponse(
    request: WeatherSummaryRequest,
    locationLabel: string | null,
    payload: OpenMeteoForecastResponse,
  ): WeatherForecastResponse {
    const current = payload.current ?? {};
    const mappedCondition = mapWmoWeatherCode(current.weather_code);

    const dailyTimes = Array.isArray(payload.daily?.time)
      ? payload.daily.time
      : [];
    const dailyItems: DailyForecastItem[] = dailyTimes
      .filter((date): date is string => typeof date === 'string')
      .map((date, index) => {
        const dayCode = this.asNumber(payload.daily?.weather_code?.[index]);
        const dayCondition = mapWmoWeatherCode(dayCode);
        return {
          date,
          weatherCode: dayCode,
          condition: dayCondition?.label ?? null,
          conditionCategory: dayCondition?.category ?? null,
          tempMin: this.asNumber(payload.daily?.temperature_2m_min?.[index]),
          tempMax: this.asNumber(payload.daily?.temperature_2m_max?.[index]),
          precipitationProbabilityMax: this.asNumber(
            payload.daily?.precipitation_probability_max?.[index],
          ),
          precipitationSumMm: this.asNumber(
            payload.daily?.precipitation_sum?.[index],
          ),
        };
      });

    const currentProb = this.asNumber(current.precipitation_probability);
    const dailyProbs = dailyItems
      .map((d) => d.precipitationProbabilityMax)
      .filter((val): val is number => val !== null);
    const allProbs = [
      ...(currentProb !== null ? [currentProb] : []),
      ...dailyProbs,
    ];
    const maxProb = allProbs.length > 0 ? Math.max(...allProbs) : null;

    return {
      provider: 'open-meteo',
      available: true,
      status: 'AVAILABLE',
      source: request.source,
      locationLabel,
      temperatureUnit: request.temperatureUnit,
      current: {
        temperature: this.asNumber(current.temperature_2m),
        condition: mappedCondition?.label ?? null,
        conditionCategory: mappedCondition?.category ?? null,
        weatherCode: mappedCondition?.code ?? null,
        precipitationProbability: currentProb,
        precipitationMm: this.asNumber(current.precipitation),
      },
      daily: dailyItems,
      rainAlert: {
        rainExpected:
          maxProb !== null && maxProb >= RAIN_ALERT_PROBABILITY_THRESHOLD,
        maxPrecipitationProbability: maxProb,
      },
      message: null,
    };
  }

  private buildUnavailableResponse(
    request: WeatherSummaryRequest,
    locationLabel: string | null,
    message: string,
  ): WeatherForecastResponse {
    return {
      provider: 'open-meteo',
      available: false,
      status: 'UNAVAILABLE',
      source: request.source,
      locationLabel,
      temperatureUnit: request.temperatureUnit,
      current: {
        temperature: null,
        condition: null,
        conditionCategory: null,
        weatherCode: null,
        precipitationProbability: null,
        precipitationMm: null,
      },
      daily: [],
      rainAlert: {
        rainExpected: false,
        maxPrecipitationProbability: null,
      },
      message,
    };
  }

  private asNumber(value: unknown): number | null {
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
  }
}
