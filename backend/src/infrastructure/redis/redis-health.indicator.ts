import { Injectable } from '@nestjs/common';
import {
  HealthCheckResult,
  HealthIndicatorPort,
} from '../../common/contracts/health-check.port';
import { RedisCacheService } from './redis-cache.service';

@Injectable()
export class RedisHealthIndicator implements HealthIndicatorPort {
  readonly name = 'redis';

  constructor(private readonly redisCache: RedisCacheService) {}

  async check(): Promise<HealthCheckResult> {
    try {
      const response = await this.redisCache.ping();
      return {
        name: this.name,
        status: response === 'PONG' ? 'up' : 'down',
      };
    } catch {
      return { name: this.name, status: 'down' };
    }
  }
}
