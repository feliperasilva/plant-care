import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { MailModule } from './infrastructure/mail/mail.module';
import { PrismaModule } from './infrastructure/prisma/prisma.module';
import { RedisModule } from './infrastructure/redis/redis.module';
import { StorageModule } from './infrastructure/storage/storage.module';
import { AuthModule } from './modules/auth/auth.module';
import { CareModule } from './modules/care/care.module';
import { DiscoveryModule } from './modules/discovery/discovery.module';
import { EvolutionModule } from './modules/evolution/evolution.module';
import { HealthModule } from './modules/health/health.module';
import { HomeModule } from './modules/home/home.module';
import { MetricsModule } from './modules/metrics/metrics.module';
import { PlantsModule } from './modules/plants/plants.module';
import { ProfileModule } from './modules/profile/profile.module';
import { WeatherModule } from './modules/weather/weather.module';

@Module({
  imports: [
    PrismaModule,
    RedisModule,
    MailModule,
    StorageModule,
    HealthModule,
    MetricsModule,
    AuthModule,
    ProfileModule,
    PlantsModule,
    CareModule,
    EvolutionModule,
    DiscoveryModule,
    HomeModule,
    WeatherModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
