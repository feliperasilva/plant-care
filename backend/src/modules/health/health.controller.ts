import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { HealthResponseDto } from './dto/health-response.dto';
import { HealthService } from './health.service';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @ApiOperation({ summary: 'Check API and dependency health' })
  @ApiOkResponse({
    description: 'Health status of the API and its dependencies',
  })
  check(): Promise<HealthResponseDto> {
    return this.healthService.check();
  }
}
