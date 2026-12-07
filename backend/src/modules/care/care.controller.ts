import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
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
import {
  CreateCareLogSwaggerDto,
  CreateCareScheduleSwaggerDto,
  UpdateCareScheduleSwaggerDto,
} from './dto/care-swagger.dto';
import { CareService } from './services/care.service';
import {
  type CreateCareLogInput,
  createCareLogSchema,
  type CreateCareScheduleInput,
  createCareScheduleSchema,
  type ListCareLogsQuery,
  listCareLogsQuerySchema,
  type ListCareSchedulesQuery,
  listCareSchedulesQuerySchema,
  type TodayCareQuery,
  todayCareQuerySchema,
  type UpdateCareScheduleInput,
  updateCareScheduleSchema,
} from './validators/care.schemas';

@ApiTags('Care')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AccountRole.CLIENT)
@Controller()
export class CareController {
  constructor(private readonly careService: CareService) {}

  @Post('plants/:plantId/care-logs')
  @ApiOperation({ summary: 'Record a completed care activity for a plant' })
  @ApiBody({ type: CreateCareLogSwaggerDto })
  createCareLog(
    @CurrentUser() user: AuthenticatedUser,
    @Param('plantId', ParseUUIDPipe) plantId: string,
    @Body(new ZodValidationPipe(createCareLogSchema)) body: CreateCareLogInput,
  ) {
    return this.careService.createCareLog(user.accountId, plantId, body);
  }

  @Get('plants/:plantId/care-logs')
  @ApiOperation({ summary: 'List care history for an owned plant' })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 20 })
  listCareLogs(
    @CurrentUser() user: AuthenticatedUser,
    @Param('plantId', ParseUUIDPipe) plantId: string,
    @Query(new ZodValidationPipe(listCareLogsQuerySchema))
    query: ListCareLogsQuery,
  ) {
    return this.careService.listCareLogs(user.accountId, plantId, query);
  }

  @Post('plants/:plantId/care-schedules')
  @ApiOperation({ summary: 'Create a care schedule/reminder for a plant' })
  @ApiBody({ type: CreateCareScheduleSwaggerDto })
  createSchedule(
    @CurrentUser() user: AuthenticatedUser,
    @Param('plantId', ParseUUIDPipe) plantId: string,
    @Body(new ZodValidationPipe(createCareScheduleSchema))
    body: CreateCareScheduleInput,
  ) {
    return this.careService.createSchedule(user.accountId, plantId, body);
  }

  @Get('plants/:plantId/care-schedules')
  @ApiOperation({ summary: 'List care schedules for an owned plant' })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: ['PENDING', 'COMPLETED', 'CANCELLED'],
  })
  listSchedules(
    @CurrentUser() user: AuthenticatedUser,
    @Param('plantId', ParseUUIDPipe) plantId: string,
    @Query(new ZodValidationPipe(listCareSchedulesQuerySchema))
    query: ListCareSchedulesQuery,
  ) {
    return this.careService.listSchedules(user.accountId, plantId, query);
  }

  @Get('care/today')
  @ApiOperation({
    summary:
      'List pending care schedules due today and overdue tasks for the client',
  })
  @ApiQuery({
    name: 'tzOffsetMinutes',
    required: false,
    example: -180,
    description: 'UTC offset in minutes (e.g. -180 for UTC-3)',
  })
  getTodayAndOverdue(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(todayCareQuerySchema)) query: TodayCareQuery,
  ) {
    return this.careService.getTodayAndOverdue(
      user.accountId,
      query.tzOffsetMinutes,
    );
  }

  @Patch('care-schedules/:scheduleId')
  @ApiOperation({ summary: 'Update a pending care schedule' })
  @ApiBody({ type: UpdateCareScheduleSwaggerDto })
  updateSchedule(
    @CurrentUser() user: AuthenticatedUser,
    @Param('scheduleId', ParseUUIDPipe) scheduleId: string,
    @Body(new ZodValidationPipe(updateCareScheduleSchema))
    body: UpdateCareScheduleInput,
  ) {
    return this.careService.updateSchedule(user.accountId, scheduleId, body);
  }

  @Post('care-schedules/:scheduleId/complete')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Complete a pending care schedule, log history, and create next recurrence if configured',
  })
  completeSchedule(
    @CurrentUser() user: AuthenticatedUser,
    @Param('scheduleId', ParseUUIDPipe) scheduleId: string,
  ) {
    return this.careService.completeSchedule(user.accountId, scheduleId);
  }

  @Post('care-schedules/:scheduleId/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel a pending care schedule' })
  cancelSchedule(
    @CurrentUser() user: AuthenticatedUser,
    @Param('scheduleId', ParseUUIDPipe) scheduleId: string,
  ) {
    return this.careService.cancelSchedule(user.accountId, scheduleId);
  }

  @Delete('care-schedules/:scheduleId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a care schedule' })
  removeSchedule(
    @CurrentUser() user: AuthenticatedUser,
    @Param('scheduleId', ParseUUIDPipe) scheduleId: string,
  ) {
    return this.careService.removeSchedule(user.accountId, scheduleId);
  }
}
