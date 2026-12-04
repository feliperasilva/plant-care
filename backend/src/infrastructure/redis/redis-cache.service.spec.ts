import { Redis } from 'ioredis';
import { RedisCacheService } from './redis-cache.service';

describe('RedisCacheService', () => {
  const createMockRedis = () => {
    const get = jest.fn();
    const set = jest.fn();
    const del = jest.fn();
    const ping = jest.fn();
    const quit = jest.fn();

    const client = {
      on: jest.fn(),
      get,
      set,
      del,
      ping,
      quit,
    } as unknown as Redis;

    return { client, get, set, del, ping, quit };
  };

  it('serializes and deserializes cached values', async () => {
    const { client, get, set } = createMockRedis();
    get.mockResolvedValue(JSON.stringify({ name: 'Monstera' }));
    const service = new RedisCacheService(client);

    await service.set('plants:1', { name: 'Monstera' }, 60);
    const result = await service.get<{ name: string }>('plants:1');

    expect(set).toHaveBeenCalledWith(
      'plants:1',
      JSON.stringify({ name: 'Monstera' }),
      'EX',
      60,
    );
    expect(result).toEqual({ name: 'Monstera' });
  });

  it('returns null gracefully when Redis read fails', async () => {
    const { client, get } = createMockRedis();
    get.mockRejectedValue(new Error('Redis offline'));
    const service = new RedisCacheService(client);

    const result = await service.get('plants:1');

    expect(result).toBeNull();
  });
});
