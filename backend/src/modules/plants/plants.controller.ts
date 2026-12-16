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
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { AccountRole } from '@prisma/client';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import {
  MAX_IMAGE_SIZE_BYTES,
  type UploadedImageFile,
} from '../../infrastructure/storage/image-upload.validator';
import type { AuthenticatedUser } from '../auth/contracts/auth-user.interface';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import {
  CreatePlantSwaggerDto,
  IdentifyPlantSwaggerDto,
  UpdatePlantSwaggerDto,
} from './dto/plants-swagger.dto';
import { PlantsService } from './services/plants.service';
import {
  type CareRecommendationQuery,
  careRecommendationQuerySchema,
  type CreatePlantInput,
  createPlantSchema,
  type IdentifyPlantInput,
  identifyPlantSchema,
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

  @Post('identify')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor('photo', { limits: { fileSize: MAX_IMAGE_SIZE_BYTES } }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary:
      'Identify a plant species from a photo (JPG/PNG) without altering saved plants',
  })
  @ApiBody({ type: IdentifyPlantSwaggerDto })
  identifyFromPhoto(
    @Body(new ZodValidationPipe(identifyPlantSchema)) body: IdentifyPlantInput,
    @UploadedFile() file?: UploadedImageFile,
  ) {
    return this.plantsService.identifyPlantFromImage(file, body);
  }

  @Post(':id/identify')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor('photo', { limits: { fileSize: MAX_IMAGE_SIZE_BYTES } }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary:
      'Identify an owned plant species from a photo without overwriting its name automatically',
  })
  @ApiBody({ type: IdentifyPlantSwaggerDto })
  identifyOwnedPlant(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(identifyPlantSchema)) body: IdentifyPlantInput,
    @UploadedFile() file?: UploadedImageFile,
  ) {
    return this.plantsService.identifyOwnedPlantFromImage(
      user.accountId,
      id,
      file,
      body,
    );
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

  @Get('care-recommendations')
  @ApiOperation({
    summary:
      'Get plant care recommendations by species, popular name, genus, or family',
  })
  @ApiQuery({ name: 'species', required: false, example: 'Monstera deliciosa' })
  @ApiQuery({ name: 'popularName', required: false, example: 'Costela-de-adão' })
  @ApiQuery({ name: 'genus', required: false, example: 'Monstera' })
  @ApiQuery({ name: 'family', required: false, example: 'Araceae' })
  @ApiQuery({ name: 'lang', required: false, example: 'pt' })
  getCareRecommendations(
    @Query(new ZodValidationPipe(careRecommendationQuerySchema))
    query: CareRecommendationQuery,
  ) {
    return this.plantsService.getCareRecommendation(query);
  }

  @Get(':id/care-recommendations')
  @ApiOperation({
    summary: 'Get care recommendations for a specific owned plant',
  })
  @ApiQuery({ name: 'lang', required: false, example: 'pt' })
  getOwnedPlantCareRecommendations(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Query('lang') lang?: string,
  ) {
    return this.plantsService.getOwnedPlantCareRecommendation(
      user.accountId,
      id,
      lang,
    );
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
