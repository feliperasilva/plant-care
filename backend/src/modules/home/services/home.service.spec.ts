import { TemperatureUnit } from '@prisma/client';
import { CareService } from '../../care/services/care.service';
import { DiscoveryService } from '../../discovery/services/discovery.service';
import { PlantsService } from '../../plants/services/plants.service';
import { ProfileService } from '../../profile/services/profile.service';
import type { WeatherProviderPort } from '../contracts/weather-provider.port';
import { HomeService } from './home.service';
import { UnavailableWeatherProviderService } from './unavailable-weather-provider.service';

describe('HomeService', () => {
  let service: HomeService;
  let profileService: { getProfile: jest.Mock };
  let plantsService: { countByOwner: jest.Mock };
  let careService: { getTodayAndOverdue: jest.Mock };
  let discoveryService: { listFlorists: jest.Mock };
  let weatherProvider: WeatherProviderPort;

  const baseProfile = {
    accountId: 'acc-1',
    name: 'Maria',
    email: 'maria@example.com',
    avatarUrl: null,
    deletionRequestedAt: null,
    preferences: {
      notificationsEnabled: true,
      locationEnabled: true,
      temperatureUnit: TemperatureUnit.CELSIUS,
      updatedAt: new Date('2026-01-01T00:00:00Z'),
    },
  };

  beforeEach(() => {
    profileService = { getProfile: jest.fn().mockResolvedValue(baseProfile) };
    plantsService = { countByOwner: jest.fn().mockResolvedValue(0) };
    careService = {
      getTodayAndOverdue: jest.fn().mockResolvedValue({
        items: [],
        summary: { total: 0, overdueCount: 0, todayCount: 0 },
      }),
    };
    discoveryService = {
      listFlorists: jest.fn().mockResolvedValue({
        items: [],
        pagination: {
          page: 1,
          limit: 5,
          total: 0,
          totalPages: 0,
          hasNextPage: false,
        },
        isEmpty: true,
      }),
    };
    weatherProvider = new UnavailableWeatherProviderService();

    service = new HomeService(
      profileService as unknown as ProfileService,
      plantsService as unknown as PlantsService,
      careService as unknown as CareService,
      discoveryService as unknown as DiscoveryService,
      weatherProvider,
    );
  });

  it('returns greeting, zero plants/tasks, unavailable weather, and pending recommendation when user has no data', async () => {
    const result = await service.getClientHome('acc-1', {
      tzOffsetMinutes: -180,
      floristsLimit: 5,
    });

    expect(result.greeting).toEqual({
      userName: 'Maria',
      avatarUrl: null,
      message: 'Olá, Maria',
    });
    expect(result.garden).toEqual({
      plantsCount: 0,
      todayTasksCount: 0,
      overdueTasksCount: 0,
      pendingTasksCount: 0,
      hasPlants: false,
    });
    expect(result.tasks.today).toEqual([]);
    expect(result.tasks.overdue).toEqual([]);
    expect(result.featuredFlorists).toEqual({
      items: [],
      total: 0,
      isEmpty: true,
    });
    expect(result.weather).toMatchObject({
      available: false,
      status: 'UNAVAILABLE',
      source: 'UNSPECIFIED',
      temperatureUnit: TemperatureUnit.CELSIUS,
    });
    expect(result.productRecommendation).toEqual({
      available: false,
      status: 'PENDING_RULE',
      item: null,
      message: 'Product recommendation criteria not yet defined',
    });
  });

  it('separates today tasks from overdue tasks', async () => {
    plantsService.countByOwner.mockResolvedValue(2);
    careService.getTodayAndOverdue.mockResolvedValue({
      items: [
        {
          id: 'task-overdue',
          plantId: 'plant-1',
          plantName: 'Samambaia',
          type: 'WATERING',
          scheduledAt: new Date('2026-01-01T10:00:00Z'),
          recurrenceType: 'DAILY',
          recurrenceIntervalDays: null,
          status: 'PENDING',
          notes: null,
          isOverdue: true,
        },
        {
          id: 'task-today',
          plantId: 'plant-2',
          plantName: 'Jiboia',
          type: 'FERTILIZING',
          scheduledAt: new Date('2026-01-02T15:00:00Z'),
          recurrenceType: 'NONE',
          recurrenceIntervalDays: null,
          status: 'PENDING',
          notes: 'Adubo líquido',
          isOverdue: false,
        },
      ],
      summary: { total: 2, overdueCount: 1, todayCount: 1 },
    });

    const result = await service.getClientHome('acc-1', {
      tzOffsetMinutes: -180,
      floristsLimit: 5,
    });

    expect(result.garden.plantsCount).toBe(2);
    expect(result.garden.hasPlants).toBe(true);
    expect(result.tasks.overdue).toHaveLength(1);
    expect(result.tasks.overdue[0].id).toBe('task-overdue');
    expect(result.tasks.today).toHaveLength(1);
    expect(result.tasks.today[0].id).toBe('task-today');
  });

  it('uses manual city when location permission is disabled even if coordinates are passed', async () => {
    profileService.getProfile.mockResolvedValue({
      ...baseProfile,
      preferences: {
        ...baseProfile.preferences,
        locationEnabled: false,
      },
    });
    const spy = jest.spyOn(weatherProvider, 'getSummary');

    const result = await service.getClientHome('acc-1', {
      tzOffsetMinutes: -180,
      floristsLimit: 5,
      lat: -23.55,
      lon: -46.63,
      city: 'Campinas',
    });

    expect(spy).toHaveBeenCalledWith({
      source: 'MANUAL_CITY',
      latitude: undefined,
      longitude: undefined,
      city: 'Campinas',
      temperatureUnit: TemperatureUnit.CELSIUS,
    });
    expect(result.weather.source).toBe('MANUAL_CITY');
    expect(result.weather.locationLabel).toBe('Campinas');
  });

  it('falls back to UNAVAILABLE if weather provider throws', async () => {
    const failingWeather: WeatherProviderPort = {
      getSummary: jest.fn().mockRejectedValue(new Error('API timeout')),
    };
    const resilientService = new HomeService(
      profileService as unknown as ProfileService,
      plantsService as unknown as PlantsService,
      careService as unknown as CareService,
      discoveryService as unknown as DiscoveryService,
      failingWeather,
    );

    const result = await resilientService.getClientHome('acc-1', {
      tzOffsetMinutes: -180,
      floristsLimit: 5,
      lat: -23.55,
      lon: -46.63,
    });

    expect(result.weather).toMatchObject({
      available: false,
      status: 'UNAVAILABLE',
      source: 'USER_LOCATION',
      forecastAvailable: false,
    });
  });
});
