import { Module } from '@nestjs/common';
import { ProfileModule } from '../profile/profile.module';
import { OpenMeteoWeatherService } from './services/open-meteo-weather.service';
import { WeatherController } from './weather.controller';

@Module({
  imports: [ProfileModule],
  controllers: [WeatherController],
  providers: [OpenMeteoWeatherService],
  exports: [OpenMeteoWeatherService],
})
export class WeatherModule {}
