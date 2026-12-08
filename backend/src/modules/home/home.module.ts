import { Module } from '@nestjs/common';
import { CareModule } from '../care/care.module';
import { DiscoveryModule } from '../discovery/discovery.module';
import { PlantsModule } from '../plants/plants.module';
import { ProfileModule } from '../profile/profile.module';
import { WEATHER_PROVIDER_PORT } from './contracts/weather-provider.port';
import { HomeController } from './home.controller';
import { HomeService } from './services/home.service';
import { UnavailableWeatherProviderService } from './services/unavailable-weather-provider.service';

@Module({
  imports: [ProfileModule, PlantsModule, CareModule, DiscoveryModule],
  controllers: [HomeController],
  providers: [
    HomeService,
    UnavailableWeatherProviderService,
    {
      provide: WEATHER_PROVIDER_PORT,
      useExisting: UnavailableWeatherProviderService,
    },
  ],
})
export class HomeModule {}
