import { HealthIndicatorPort } from '../../common/contracts/health-check.port';
import { HealthService } from './health.service';

describe('HealthService', () => {
  it('returns ok status when no external indicators are registered', async () => {
    const service = new HealthService();

    const result = await service.check();

    expect(result.status).toBe('ok');
    expect(result.dependencies).toEqual({});
    expect(typeof result.timestamp).toBe('string');
  });

  it('aggregates indicator statuses and reports degraded when any dependency is down', async () => {
    const upIndicator: HealthIndicatorPort = {
      name: 'mysql',
      check: async () => ({ name: 'mysql', status: 'up' }),
    };
    const throwingIndicator: HealthIndicatorPort = {
      name: 'redis',
      check: async () => {
        throw new Error('Connection refused');
      },
    };

    const service = new HealthService([upIndicator, throwingIndicator]);
    const result = await service.check();

    expect(result.status).toBe('degraded');
    expect(result.dependencies).toEqual({
      mysql: 'up',
      redis: 'down',
    });
  });
});
