import {
  Inject,
  Injectable,
  Logger,
  OnModuleDestroy,
  Optional,
} from '@nestjs/common';
import { Redis } from 'ioredis';
import { CachePort } from '../../common/contracts/cache.port';
import { loadInfrastructureConfig } from '../../config/infrastructure.config';

export const REDIS_CLIENT = Symbol('REDIS_CLIENT');

/**
 * Redis-backed implementation of CachePort using ioredis.
 */
@Injectable()
export class RedisCacheService implements CachePort, OnModuleDestroy {
  private readonly logger = new Logger(RedisCacheService.name);
  private readonly client: Redis;

  constructor(@Optional() @Inject(REDIS_CLIENT) client?: Redis) {
    if (client) {
      this.client = client;
    } else {
      const { redisUrl } = loadInfrastructureConfig();
      this.client = new Redis(redisUrl, {
        maxRetriesPerRequest: 1,
      });
    }

    this.client.on('error', (error: Error) => {
      this.logger.warn(`Redis connection error: ${error.message}`);
    });
  }

  async get<T>(key: string): Promise<T | null> {
    try {
      const rawValue = await this.client.get(key);
      if (rawValue === null) {
        return null;
      }

      return JSON.parse(rawValue) as T;
    } catch (error) {
      this.logger.warn(
        `Failed to read cache key "${key}": ${(error as Error).message}`,
      );
      return null;
    }
  }

  async set<T>(key: string, value: T, ttlSeconds?: number): Promise<void> {
    try {
      const serialized = JSON.stringify(value);
      if (ttlSeconds !== undefined && ttlSeconds > 0) {
        await this.client.set(key, serialized, 'EX', ttlSeconds);
        return;
      }

      await this.client.set(key, serialized);
    } catch (error) {
      this.logger.warn(
        `Failed to write cache key "${key}": ${(error as Error).message}`,
      );
    }
  }

  async delete(key: string): Promise<void> {
    try {
      await this.client.del(key);
    } catch (error) {
      this.logger.warn(
        `Failed to delete cache key "${key}": ${(error as Error).message}`,
      );
    }
  }

  async ping(): Promise<string> {
    return this.client.ping();
  }

  async onModuleDestroy(): Promise<void> {
    await this.client.quit();
  }
}
