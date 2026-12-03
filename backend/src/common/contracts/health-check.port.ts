export type DependencyStatus = 'up' | 'down';

export interface HealthCheckResult {
  name: string;
  status: DependencyStatus;
}

export const HEALTH_INDICATORS = Symbol('HEALTH_INDICATORS');

/**
 * Contract for pluggable infrastructure health indicators (OCP + DIP).
 */
export interface HealthIndicatorPort {
  readonly name: string;
  check(): Promise<HealthCheckResult>;
}
