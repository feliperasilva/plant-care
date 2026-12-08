export interface WeatherConfig {
  forecastUrl: string;
  geocodingUrl: string;
  timeoutMs: number;
  cacheTtlSeconds: number;
}

const DEFAULT_FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const DEFAULT_GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const DEFAULT_TIMEOUT_MS = 8_000;
const DEFAULT_CACHE_TTL_SECONDS = 900; // 15 minutes

/**
 * Loads Open-Meteo API endpoints, timeout, and cache TTL settings.
 */
export function loadWeatherConfig(
  env: NodeJS.ProcessEnv = process.env,
): WeatherConfig {
  const rawTimeout = Number(env.OPEN_METEO_TIMEOUT_MS);
  const timeoutMs =
    Number.isFinite(rawTimeout) && rawTimeout > 0
      ? rawTimeout
      : DEFAULT_TIMEOUT_MS;

  const rawTtl = Number(env.WEATHER_CACHE_TTL_SECONDS);
  const cacheTtlSeconds =
    Number.isFinite(rawTtl) && rawTtl >= 0 ? rawTtl : DEFAULT_CACHE_TTL_SECONDS;

  return {
    forecastUrl: env.OPEN_METEO_FORECAST_URL?.trim() || DEFAULT_FORECAST_URL,
    geocodingUrl: env.OPEN_METEO_GEOCODING_URL?.trim() || DEFAULT_GEOCODING_URL,
    timeoutMs,
    cacheTtlSeconds,
  };
}
