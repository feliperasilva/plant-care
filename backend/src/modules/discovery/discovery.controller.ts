import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { AccountRole } from '@prisma/client';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthenticatedUser } from '../auth/contracts/auth-user.interface';
import {
  CurrentUser,
  type RequestWithUser,
} from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { DiscoveryService } from './services/discovery.service';
import {
  type ListFloristsQuery,
  listFloristsQuerySchema,
  type PaginationQuery,
  paginationQuerySchema,
} from './validators/discovery.schemas';

@ApiTags('Florists Discovery')
@Controller('florists')
export class DiscoveryController {
  constructor(private readonly discoveryService: DiscoveryService) {}

  @Get()
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({
    summary:
      'List published florists in alphabetical order with optional name search',
  })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  listFlorists(
    @Query(new ZodValidationPipe(listFloristsQuerySchema))
    query: ListFloristsQuery,
    @Req() request: RequestWithUser,
  ) {
    const clientAccountId =
      request.user?.role === AccountRole.CLIENT
        ? request.user.accountId
        : undefined;
    return this.discoveryService.listFlorists(query, clientAccountId);
  }

  @Get('following')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(AccountRole.CLIENT)
  @ApiOperation({
    summary: 'List florists followed by the authenticated client',
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  listFollowedFlorists(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(paginationQuerySchema))
    query: PaginationQuery,
  ) {
    return this.discoveryService.listFollowedFlorists(user.accountId, query);
  }

  @Get(':floristId')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({
    summary:
      'Get public profile, contact/map info, and catalog summary for a florist',
  })
  getFloristPublicProfile(
    @Param('floristId', ParseUUIDPipe) floristId: string,
    @Req() request: RequestWithUser,
  ) {
    const clientAccountId =
      request.user?.role === AccountRole.CLIENT
        ? request.user.accountId
        : undefined;
    return this.discoveryService.getFloristPublicProfile(
      floristId,
      clientAccountId,
    );
  }

  @Get(':floristId/products')
  @ApiOperation({
    summary: 'Get paginated product catalog (or empty state) for a florist',
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  getFloristCatalog(
    @Param('floristId', ParseUUIDPipe) floristId: string,
    @Query(new ZodValidationPipe(paginationQuerySchema))
    query: PaginationQuery,
  ) {
    return this.discoveryService.getFloristCatalog(floristId, query);
  }

  @Post(':floristId/follow')
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(AccountRole.CLIENT)
  @ApiOperation({ summary: 'Follow a florist as the authenticated client' })
  followFlorist(
    @CurrentUser() user: AuthenticatedUser,
    @Param('floristId', ParseUUIDPipe) floristId: string,
  ) {
    return this.discoveryService.followFlorist(user.accountId, floristId);
  }

  @Delete(':floristId/follow')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(AccountRole.CLIENT)
  @ApiOperation({ summary: 'Unfollow a florist as the authenticated client' })
  unfollowFlorist(
    @CurrentUser() user: AuthenticatedUser,
    @Param('floristId', ParseUUIDPipe) floristId: string,
  ) {
    return this.discoveryService.unfollowFlorist(user.accountId, floristId);
  }
}
