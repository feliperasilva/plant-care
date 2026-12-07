import { RedisCacheService } from './redis-cache.service';
import { RedisHealthIndicator } from './redis-health.indicator';

describe('RedisHealthIndicator', () => {
  it('returns up when Redis responds with PONG', async () => {
    const mockCache = {
      ping: jest.fn().mockResolvedValue('PONG'),
    } as unknown as RedisCacheService;

    const indicator = new RedisHealthIndicator(mockCache);
    const result = await indicator.check();

    expect(result).toEqual({ name: 'redis', status: 'up' });
  });

  it('returns down when Redis ping fails', async () => {
    const mockCache = {
      ping: jest.fn().mockRejectedValue(new Error('Timeout')),
    } as unknown as RedisCacheService;

    const indicator = new RedisHealthIndicator(mockCache);
    const result = await indicator.check();

    expect(result).toEqual({ name: 'redis', status: 'down' });
  });
});
