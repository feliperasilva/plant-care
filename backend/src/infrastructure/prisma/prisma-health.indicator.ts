import { Injectable } from '@nestjs/common';
import {
  HealthCheckResult,
  HealthIndicatorPort,
} from '../../common/contracts/health-check.port';
import { PrismaService } from './prisma.service';

@Injectable()
export class PrismaHealthIndicator implements HealthIndicatorPort {
  readonly name = 'mysql';

  constructor(private readonly prisma: PrismaService) {}

  async check(): Promise<HealthCheckResult> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { name: this.name, status: 'up' };
    } catch {
      return { name: this.name, status: 'down' };
    }
  }
}
