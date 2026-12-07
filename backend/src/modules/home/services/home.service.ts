import { Inject, Injectable } from '@nestjs/common';
import {
  CareService,
  type TodayCareItem,
  type TodayCareResponse,
} from '../../care/services/care.service';
import {
  DiscoveryService,
  type FloristSummaryItem,
} from '../../discovery/services/discovery.service';
import { PlantsService } from '../../plants/services/plants.service';
import { ProfileService } from '../../profile/services/profile.service';
import {
  WEATHER_PROVIDER_PORT,
  type WeatherLocationSource,
  type WeatherProviderPort,
  type WeatherSummaryResult,
} from '../contracts/weather-provider.port';
import type { HomeQuery } from '../validators/home.schemas';

export interface HomeResponse {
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
    today: TodayCareItem[];
    overdue: TodayCareItem[];
    summary: TodayCareResponse['summary'];
  };
  featuredFlorists: {
    items: FloristSummaryItem[];
    total: number;
    isEmpty: boolean;
  };
  weather: WeatherSummaryResult;
  productRecommendation: {
    available: false;
    status: 'PENDING_RULE';
    item: null;
    message: string;
  };
}

/**
 * Aggregates client home data from existing domain modules without duplicating business rules.
 */
@Injectable()
export class HomeService {
  constructor(
    private readonly profileService: ProfileService,
    private readonly plantsService: PlantsService,
    private readonly careService: CareService,
    private readonly discoveryService: DiscoveryService,
    @Inject(WEATHER_PROVIDER_PORT)
    private readonly weatherProvider: WeatherProviderPort,
  ) {}

  async getClientHome(
    accountId: string,
    query: HomeQuery,
  ): Promise<HomeResponse> {
    const [profile, plantsCount, careToday, floristsPage] = await Promise.all([
      this.profileService.getProfile(accountId),
      this.plantsService.countByOwner(accountId),
      this.careService.getTodayAndOverdue(accountId, query.tzOffsetMinutes),
      this.discoveryService.listFlorists(
        { page: 1, limit: query.floristsLimit },
        accountId,
      ),
    ]);

    const weather = await this.resolveWeatherSummary(
      profile.preferences.locationEnabled,
      profile.preferences.temperatureUnit,
      query,
    );

    const overdueTasks = careToday.items.filter((item) => item.isOverdue);
    const todayTasks = careToday.items.filter((item) => !item.isOverdue);

    return {
      greeting: {
        userName: profile.name,
        avatarUrl: profile.avatarUrl,
        message: `Olá, ${profile.name}`,
      },
      garden: {
        plantsCount,
        todayTasksCount: careToday.summary.todayCount,
        overdueTasksCount: careToday.summary.overdueCount,
        pendingTasksCount: careToday.summary.total,
        hasPlants: plantsCount > 0,
      },
      tasks: {
        today: todayTasks,
        overdue: overdueTasks,
        summary: careToday.summary,
      },
      featuredFlorists: {
        items: floristsPage.items,
        total: floristsPage.pagination.total,
        isEmpty: floristsPage.isEmpty,
      },
      weather,
      productRecommendation: {
        available: false,
        status: 'PENDING_RULE',
        item: null,
        message: 'Product recommendation criteria not yet defined',
      },
    };
  }

  private async resolveWeatherSummary(
    locationEnabled: boolean,
    temperatureUnit: 'CELSIUS' | 'FAHRENHEIT',
    query: HomeQuery,
  ): Promise<WeatherSummaryResult> {
    const hasCoordinates = query.lat !== undefined && query.lon !== undefined;

    let source: WeatherLocationSource = 'UNSPECIFIED';
    if (locationEnabled && hasCoordinates) {
      source = 'USER_LOCATION';
    } else if (query.city) {
      source = 'MANUAL_CITY';
    }

    try {
      return await this.weatherProvider.getSummary({
        source,
        latitude: source === 'USER_LOCATION' ? query.lat : undefined,
        longitude: source === 'USER_LOCATION' ? query.lon : undefined,
        city: source === 'MANUAL_CITY' ? query.city : undefined,
        temperatureUnit,
      });
    } catch {
      return {
        available: false,
        status: 'UNAVAILABLE',
        source,
        locationLabel: source === 'MANUAL_CITY' ? (query.city ?? null) : null,
        temperatureUnit,
        currentTemperature: null,
        condition: null,
        precipitationProbability: null,
        forecastAvailable: false,
        message: 'Weather integration is currently unavailable',
      };
    }
  }
}
