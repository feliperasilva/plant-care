import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { AccountRole } from '@prisma/client';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthenticatedUser } from '../auth/contracts/auth-user.interface';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import type { WeatherLocationSource } from '../home/contracts/weather-provider.port';
import { ProfileService } from '../profile/services/profile.service';
import { OpenMeteoWeatherService } from './services/open-meteo-weather.service';
import {
  type GetWeatherQuery,
  getWeatherQuerySchema,
} from './validators/weather.schemas';

@ApiTags('Weather')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AccountRole.CLIENT)
@Controller('weather')
export class WeatherController {
  constructor(
    private readonly weatherService: OpenMeteoWeatherService,
    private readonly profileService: ProfileService,
  ) {}

  @Get()
  @ApiOperation({
    summary:
      'Get current weather and multi-day forecast using authorized coordinates or manual city',
  })
  @ApiQuery({ name: 'lat', required: false, type: Number })
  @ApiQuery({ name: 'lon', required: false, type: Number })
  @ApiQuery({ name: 'city', required: false, type: String })
  @ApiQuery({ name: 'days', required: false, type: Number })
  async getWeather(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(getWeatherQuerySchema)) query: GetWeatherQuery,
  ) {
    const profile = await this.profileService.getProfile(user.accountId);
    const hasCoordinates = query.lat !== undefined && query.lon !== undefined;

    let source: WeatherLocationSource = 'UNSPECIFIED';
    if (profile.preferences.locationEnabled && hasCoordinates) {
      source = 'USER_LOCATION';
    } else if (query.city) {
      source = 'MANUAL_CITY';
    }

    return this.weatherService.getForecast({
      source,
      latitude: source === 'USER_LOCATION' ? query.lat : undefined,
      longitude: source === 'USER_LOCATION' ? query.lon : undefined,
      city: source === 'MANUAL_CITY' ? query.city : undefined,
      temperatureUnit: profile.preferences.temperatureUnit,
      days: query.days,
    });
  }
}
