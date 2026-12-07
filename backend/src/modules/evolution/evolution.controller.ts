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
  CreateEvolutionEntrySwaggerDto,
  UpdateEvolutionEntrySwaggerDto,
} from './dto/evolution-swagger.dto';
import { EvolutionService } from './services/evolution.service';
import {
  type CreateEvolutionEntryInput,
  createEvolutionEntrySchema,
  type DeleteEvolutionEntryQuery,
  deleteEvolutionEntryQuerySchema,
  type ListEvolutionEntriesQuery,
  listEvolutionEntriesQuerySchema,
  type UpdateEvolutionEntryInput,
  updateEvolutionEntrySchema,
} from './validators/evolution.schemas';

@ApiTags('Evolution')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AccountRole.CLIENT)
@Controller()
export class EvolutionController {
  constructor(private readonly evolutionService: EvolutionService) {}

  @Post('plants/:plantId/evolution-entries')
  @UseInterceptors(
    FileInterceptor('photo', { limits: { fileSize: MAX_IMAGE_SIZE_BYTES } }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary:
      'Create a plant evolution diary entry (optional JPG/PNG/WEBP <= 10 MB)',
  })
  @ApiBody({ type: CreateEvolutionEntrySwaggerDto })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Param('plantId', ParseUUIDPipe) plantId: string,
    @Body(new ZodValidationPipe(createEvolutionEntrySchema))
    body: CreateEvolutionEntryInput,
    @UploadedFile() file?: UploadedImageFile,
  ) {
    return this.evolutionService.create(user.accountId, plantId, body, file);
  }

  @Get('plants/:plantId/evolution-entries')
  @ApiOperation({
    summary:
      'List plant evolution diary entries in chronological order (newest first by default)',
  })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 20 })
  @ApiQuery({ name: 'order', required: false, enum: ['desc', 'asc'] })
  findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Param('plantId', ParseUUIDPipe) plantId: string,
    @Query(new ZodValidationPipe(listEvolutionEntriesQuerySchema))
    query: ListEvolutionEntriesQuery,
  ) {
    return this.evolutionService.findAll(user.accountId, plantId, query);
  }

  @Get('evolution-entries/:entryId')
  @ApiOperation({ summary: 'Get a specific evolution diary entry' })
  findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('entryId', ParseUUIDPipe) entryId: string,
  ) {
    return this.evolutionService.findOne(user.accountId, entryId);
  }

  @Patch('evolution-entries/:entryId')
  @UseInterceptors(
    FileInterceptor('photo', { limits: { fileSize: MAX_IMAGE_SIZE_BYTES } }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Update an evolution diary entry or its photo' })
  @ApiBody({ type: UpdateEvolutionEntrySwaggerDto })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('entryId', ParseUUIDPipe) entryId: string,
    @Body(new ZodValidationPipe(updateEvolutionEntrySchema))
    body: UpdateEvolutionEntryInput,
    @UploadedFile() file?: UploadedImageFile,
  ) {
    return this.evolutionService.update(user.accountId, entryId, body, file);
  }

  @Delete('evolution-entries/:entryId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary:
      'Delete an evolution entry (requires confirm=true) and remove unused photo',
  })
  @ApiQuery({ name: 'confirm', required: true, example: 'true' })
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('entryId', ParseUUIDPipe) entryId: string,
    @Query(new ZodValidationPipe(deleteEvolutionEntryQuerySchema))
    _query: DeleteEvolutionEntryQuery,
  ) {
    return this.evolutionService.remove(user.accountId, entryId);
  }
}
