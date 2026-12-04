import { Module } from '@nestjs/common';
import { HEALTH_INDICATORS } from '../../common/contracts/health-check.port';
import { PrismaHealthIndicator } from '../../infrastructure/prisma/prisma-health.indicator';
import { RedisHealthIndicator } from '../../infrastructure/redis/redis-health.indicator';
import { HealthController } from './health.controller';
import { HealthService } from './health.service';

@Module({
  controllers: [HealthController],
  providers: [
    {
      provide: HEALTH_INDICATORS,
      useFactory: (
        prismaIndicator: PrismaHealthIndicator,
        redisIndicator: RedisHealthIndicator,
      ) => [prismaIndicator, redisIndicator],
      inject: [PrismaHealthIndicator, RedisHealthIndicator],
    },
    HealthService,
  ],
})
export class HealthModule {}
