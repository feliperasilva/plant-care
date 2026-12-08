import { Module } from '@nestjs/common';
import { CareModule } from '../care/care.module';
import { DiscoveryModule } from '../discovery/discovery.module';
import { PlantsModule } from '../plants/plants.module';
import { ProfileModule } from '../profile/profile.module';
import { OpenMeteoWeatherService } from '../weather/services/open-meteo-weather.service';
import { WeatherModule } from '../weather/weather.module';
import { WEATHER_PROVIDER_PORT } from './contracts/weather-provider.port';
import { HomeController } from './home.controller';
import { HomeService } from './services/home.service';

@Module({
  imports: [
    ProfileModule,
    PlantsModule,
    CareModule,
    DiscoveryModule,
    WeatherModule,
  ],
  controllers: [HomeController],
  providers: [
    HomeService,
    {
      provide: WEATHER_PROVIDER_PORT,
      useExisting: OpenMeteoWeatherService,
    },
  ],
})
export class HomeModule {}
