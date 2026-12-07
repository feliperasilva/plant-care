import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { AccountRole } from '@prisma/client';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthenticatedUser } from '../auth/contracts/auth-user.interface';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { HomeService } from './services/home.service';
import { type HomeQuery, homeQuerySchema } from './validators/home.schemas';

@ApiTags('Home')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AccountRole.CLIENT)
@Controller('home')
export class HomeController {
  constructor(private readonly homeService: HomeService) {}

  @Get()
  @ApiOperation({
    summary: 'Get aggregated home dashboard data for the authenticated client',
  })
  @ApiQuery({ name: 'tzOffsetMinutes', required: false, type: Number })
  @ApiQuery({ name: 'lat', required: false, type: Number })
  @ApiQuery({ name: 'lon', required: false, type: Number })
  @ApiQuery({ name: 'city', required: false, type: String })
  @ApiQuery({ name: 'floristsLimit', required: false, type: Number })
  getClientHome(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(homeQuerySchema)) query: HomeQuery,
  ) {
    return this.homeService.getClientHome(user.accountId, query);
  }
}
