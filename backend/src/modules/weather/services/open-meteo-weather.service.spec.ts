import { TemperatureUnit } from '@prisma/client';
import type { CachePort } from '../../../common/contracts/cache.port';
import { OpenMeteoWeatherService } from './open-meteo-weather.service';

describe('OpenMeteoWeatherService', () => {
  let service: OpenMeteoWeatherService;
  let cache: {
    get: jest.Mock;
    set: jest.Mock;
    delete: jest.Mock;
  };
  const originalFetch = global.fetch;

  beforeEach(() => {
    cache = {
      get: jest.fn().mockResolvedValue(null),
      set: jest.fn().mockResolvedValue(undefined),
      delete: jest.fn().mockResolvedValue(undefined),
    };
    service = new OpenMeteoWeatherService(cache as unknown as CachePort);
  });

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('returns UNAVAILABLE without calling external API when source is UNSPECIFIED', async () => {
    const fetchMock = jest.fn();
    global.fetch = fetchMock as unknown as typeof fetch;

    const result = await service.getSummary({
      source: 'UNSPECIFIED',
      temperatureUnit: TemperatureUnit.CELSIUS,
    });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result).toMatchObject({
      available: false,
      status: 'UNAVAILABLE',
      source: 'UNSPECIFIED',
      forecastAvailable: false,
    });
  });

  it('fetches forecast for authorized user coordinates and caches by rounded region', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: jest.fn().mockResolvedValue({
        current: {
          temperature_2m: 24.5,
          precipitation: 0.2,
          precipitation_probability: 70,
          weather_code: 61,
        },
        daily: {
          time: ['2026-12-08', '2026-12-09'],
          weather_code: [61, 0],
          temperature_2m_min: [18.0, 17.5],
          temperature_2m_max: [26.0, 28.0],
          precipitation_probability_max: [75, 10],
          precipitation_sum: [5.4, 0],
        },
      }),
    }) as unknown as typeof fetch;

    const forecast = await service.getForecast({
      source: 'USER_LOCATION',
      latitude: -23.55052,
      longitude: -46.63331,
      temperatureUnit: TemperatureUnit.CELSIUS,
      days: 2,
    });

    expect(forecast).toMatchObject({
      provider: 'open-meteo',
      available: true,
      status: 'AVAILABLE',
      source: 'USER_LOCATION',
      locationLabel: '-23.55, -46.63',
      current: {
        temperature: 24.5,
        condition: 'Chuva',
        conditionCategory: 'RAIN',
        weatherCode: 61,
        precipitationProbability: 70,
        precipitationMm: 0.2,
      },
      rainAlert: {
        rainExpected: true,
        maxPrecipitationProbability: 75,
      },
    });
    expect(forecast.daily).toHaveLength(2);
    expect(cache.set).toHaveBeenCalledWith(
      'weather:forecast:-23.55:-46.63:CELSIUS:2',
      expect.objectContaining({ available: true }),
      900,
    );
  });

  it('resolves manual city via Open-Meteo geocoding and returns forecast', async () => {
    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: jest.fn().mockResolvedValue({
          results: [
            {
              name: 'Curitiba',
              admin1: 'Paraná',
              latitude: -25.4284,
              longitude: -49.2733,
            },
          ],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: jest.fn().mockResolvedValue({
          current: {
            temperature_2m: 68,
            precipitation: 0,
            precipitation_probability: 15,
            weather_code: 0,
          },
          daily: {
            time: ['2026-12-08'],
            weather_code: [0],
            temperature_2m_min: [55],
            temperature_2m_max: [72],
            precipitation_probability_max: [15],
            precipitation_sum: [0],
          },
        }),
      });
    global.fetch = fetchMock as unknown as typeof fetch;

    const summary = await service.getSummary({
      source: 'MANUAL_CITY',
      city: 'Curitiba',
      temperatureUnit: TemperatureUnit.FAHRENHEIT,
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(summary).toEqual({
      available: true,
      status: 'AVAILABLE',
      source: 'MANUAL_CITY',
      locationLabel: 'Curitiba, Paraná',
      temperatureUnit: TemperatureUnit.FAHRENHEIT,
      currentTemperature: 68,
      condition: 'Céu limpo',
      precipitationProbability: 15,
      forecastAvailable: true,
      message: null,
    });
  });

  it('returns UNAVAILABLE when manual city is not found in geocoding', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: jest.fn().mockResolvedValue({ results: [] }),
    }) as unknown as typeof fetch;

    const result = await service.getForecast({
      source: 'MANUAL_CITY',
      city: 'CidadeInexistenteXYZ',
      temperatureUnit: TemperatureUnit.CELSIUS,
    });

    expect(result.available).toBe(false);
    expect(result.status).toBe('UNAVAILABLE');
    expect(result.daily).toEqual([]);
  });

  it('returns cached forecast when available without hitting network', async () => {
    cache.get.mockResolvedValue({
      provider: 'open-meteo',
      available: true,
      status: 'AVAILABLE',
      source: 'USER_LOCATION',
      locationLabel: '-23.55, -46.63',
      temperatureUnit: TemperatureUnit.CELSIUS,
      current: {
        temperature: 22,
        condition: 'Céu limpo',
        conditionCategory: 'CLEAR',
        weatherCode: 0,
        precipitationProbability: 5,
        precipitationMm: 0,
      },
      daily: [],
      rainAlert: { rainExpected: false, maxPrecipitationProbability: 5 },
      message: null,
    });
    const fetchMock = jest.fn();
    global.fetch = fetchMock as unknown as typeof fetch;

    const result = await service.getSummary({
      source: 'USER_LOCATION',
      latitude: -23.55,
      longitude: -46.63,
      temperatureUnit: TemperatureUnit.CELSIUS,
    });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.available).toBe(true);
    expect(result.currentTemperature).toBe(22);
  });

  it('handles network error or HTTP 500 gracefully with UNAVAILABLE fallback', async () => {
    global.fetch = jest
      .fn()
      .mockRejectedValueOnce(new Error('ETIMEDOUT'))
      .mockResolvedValueOnce({
        ok: false,
        status: 500,
      }) as unknown as typeof fetch;

    const first = await service.getSummary({
      source: 'USER_LOCATION',
      latitude: -23.55,
      longitude: -46.63,
      temperatureUnit: TemperatureUnit.CELSIUS,
    });
    const second = await service.getSummary({
      source: 'USER_LOCATION',
      latitude: -23.55,
      longitude: -46.63,
      temperatureUnit: TemperatureUnit.CELSIUS,
    });

    expect(first.status).toBe('UNAVAILABLE');
    expect(second.status).toBe('UNAVAILABLE');
  });
});
