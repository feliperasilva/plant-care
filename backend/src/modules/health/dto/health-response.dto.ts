import { DependencyStatus } from '../../../common/contracts/health-check.port';

export type HealthStatus = 'ok' | 'degraded';

export interface HealthResponseDto {
  status: HealthStatus;
  timestamp: string;
  environment: string;
  dependencies: Record<string, DependencyStatus>;
}
