import { loadInfrastructureConfig } from './infrastructure.config';

describe('loadInfrastructureConfig', () => {
  const originalNodeEnv = process.env.NODE_ENV;

  afterEach(() => {
    process.env.NODE_ENV = originalNodeEnv;
  });

  it('returns configured DATABASE_URL and REDIS_URL', () => {
    const config = loadInfrastructureConfig({
      DATABASE_URL: 'mysql://user:pass@db:3306/app',
      REDIS_URL: 'redis://cache:6379',
    });

    expect(config).toEqual({
      databaseUrl: 'mysql://user:pass@db:3306/app',
      redisUrl: 'redis://cache:6379',
    });
  });

  it('uses development defaults when variables are omitted outside production', () => {
    process.env.NODE_ENV = 'development';

    const config = loadInfrastructureConfig({});

    expect(config.databaseUrl).toContain('mysql://');
    expect(config.redisUrl).toContain('redis://');
  });

  it('throws in production when required variables are missing', () => {
    process.env.NODE_ENV = 'production';

    expect(() => loadInfrastructureConfig({})).toThrow(
      'Missing required environment variable: DATABASE_URL',
    );
  });
});
