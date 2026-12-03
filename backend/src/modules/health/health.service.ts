import { Inject, Injectable, Optional } from '@nestjs/common';
import {
  DependencyStatus,
  HEALTH_INDICATORS,
  HealthCheckResult,
  HealthIndicatorPort,
} from '../../common/contracts/health-check.port';
import { loadAppConfig } from '../../config/app.config';
import { HealthResponseDto } from './dto/health-response.dto';

/**
 * Evaluates application and pluggable dependency health status.
 */
@Injectable()
export class HealthService {
  constructor(
    @Optional()
    @Inject(HEALTH_INDICATORS)
    private readonly indicators: HealthIndicatorPort[] = [],
  ) {}

  async check(): Promise<HealthResponseDto> {
    const { nodeEnv } = loadAppConfig();
    const dependencies: Record<string, DependencyStatus> = {};

    const results = await Promise.all(
      this.indicators.map((indicator) => this.checkIndicator(indicator)),
    );

    let hasDegradedDependency = false;
    for (const result of results) {
      dependencies[result.name] = result.status;
      if (result.status === 'down') {
        hasDegradedDependency = true;
      }
    }

    return {
      status: hasDegradedDependency ? 'degraded' : 'ok',
      timestamp: new Date().toISOString(),
      environment: nodeEnv,
      dependencies,
    };
  }

  private async checkIndicator(
    indicator: HealthIndicatorPort,
  ): Promise<HealthCheckResult> {
    try {
      return await indicator.check();
    } catch {
      return { name: indicator.name, status: 'down' };
    }
  }
}
