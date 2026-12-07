import { Global, Module } from '@nestjs/common';
import { CACHE_PORT } from '../../common/contracts/cache.port';
import { RedisCacheService } from './redis-cache.service';
import { RedisHealthIndicator } from './redis-health.indicator';

@Global()
@Module({
  providers: [
    RedisCacheService,
    {
      provide: CACHE_PORT,
      useExisting: RedisCacheService,
    },
    RedisHealthIndicator,
  ],
  exports: [CACHE_PORT, RedisCacheService, RedisHealthIndicator],
})
export class RedisModule {}
