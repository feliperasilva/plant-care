import { Injectable } from '@nestjs/common';
import type {
  WeatherProviderPort,
  WeatherSummaryRequest,
  WeatherSummaryResult,
} from '../contracts/weather-provider.port';

/**
 * Fallback weather provider used until an external meteorological integration is configured.
 */
@Injectable()
export class UnavailableWeatherProviderService implements WeatherProviderPort {
  getSummary(request: WeatherSummaryRequest): Promise<WeatherSummaryResult> {
    const locationLabel =
      request.source === 'MANUAL_CITY'
        ? (request.city ?? null)
        : request.source === 'USER_LOCATION' &&
            request.latitude !== undefined &&
            request.longitude !== undefined
          ? `${request.latitude.toFixed(2)}, ${request.longitude.toFixed(2)}`
          : null;

    return Promise.resolve({
      available: false,
      status: 'UNAVAILABLE',
      source: request.source,
      locationLabel,
      temperatureUnit: request.temperatureUnit,
      currentTemperature: null,
      condition: null,
      precipitationProbability: null,
      forecastAvailable: false,
      message: 'Weather integration is currently unavailable',
    });
  }
}
