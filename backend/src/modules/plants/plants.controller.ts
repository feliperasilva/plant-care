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
  CreatePlantSwaggerDto,
  UpdatePlantSwaggerDto,
} from './dto/plants-swagger.dto';
import { PlantsService } from './services/plants.service';
import {
  type CreatePlantInput,
  createPlantSchema,
  type ListPlantsQuery,
  listPlantsQuerySchema,
  type UpdatePlantInput,
  updatePlantSchema,
} from './validators/plants.schemas';

@ApiTags('Plants')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AccountRole.CLIENT)
@Controller('plants')
export class PlantsController {
  constructor(private readonly plantsService: PlantsService) {}

  @Post()
  @ApiOperation({
    summary: 'Register a new plant for the authenticated client',
  })
  @ApiBody({ type: CreatePlantSwaggerDto })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createPlantSchema)) body: CreatePlantInput,
  ) {
    return this.plantsService.create(user.accountId, body);
  }

  @Get()
  @ApiOperation({
    summary:
      'List authenticated client plants with search, filter, and pagination',
  })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 20 })
  @ApiQuery({ name: 'search', required: false, example: 'Costela' })
  @ApiQuery({
    name: 'health',
    required: false,
    enum: ['ALL', 'NEEDS_CARE', 'HEALTHY'],
  })
  findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(listPlantsQuerySchema)) query: ListPlantsQuery,
  ) {
    return this.plantsService.findAll(user.accountId, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get details of a specific owned plant' })
  findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.plantsService.findOne(user.accountId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an owned plant' })
  @ApiBody({ type: UpdatePlantSwaggerDto })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(updatePlantSchema)) body: UpdatePlantInput,
  ) {
    return this.plantsService.update(user.accountId, id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an owned plant' })
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.plantsService.remove(user.accountId, id);
  }
}
