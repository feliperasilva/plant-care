import { Controller, Get, Res } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { MetricsService } from './metrics.service';

@ApiTags('Metrics')
@Controller('metrics')
export class MetricsController {
  constructor(private readonly metricsService: MetricsService) {}

  @Get()
  @ApiOperation({ summary: 'Expose Prometheus runtime and HTTP metrics' })
  @ApiOkResponse({ description: 'Prometheus text exposition format metrics' })
  async getMetrics(@Res() response: Response): Promise<void> {
    const payload = await this.metricsService.getMetrics();
    response.setHeader('Content-Type', this.metricsService.getContentType());
    response.send(payload);
  }
}
