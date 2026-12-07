import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AccountRole } from '@prisma/client';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthenticatedUser } from '../auth/contracts/auth-user.interface';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { ChangePasswordSwaggerDto } from '../auth/dto/auth-swagger.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AuthService } from '../auth/services/auth.service';
import {
  type ChangePasswordInput,
  changePasswordSchema,
} from '../auth/validators/auth.schemas';
import {
  UpdatePreferencesSwaggerDto,
  UpdateProfileSwaggerDto,
} from './dto/profile-swagger.dto';
import { ProfileService } from './services/profile.service';
import {
  type UpdatePreferencesInput,
  updatePreferencesSchema,
  type UpdateProfileInput,
  updateProfileSchema,
} from './validators/profile.schemas';

@ApiTags('Profile')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AccountRole.CLIENT)
@Controller('profile')
export class ProfileController {
  constructor(
    private readonly profileService: ProfileService,
    private readonly authService: AuthService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Get authenticated client profile and preferences' })
  getProfile(@CurrentUser() user: AuthenticatedUser) {
    return this.profileService.getProfile(user.accountId);
  }

  @Patch()
  @ApiOperation({ summary: 'Update client name, email, or avatar URL' })
  @ApiBody({ type: UpdateProfileSwaggerDto })
  updateProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(updateProfileSchema)) body: UpdateProfileInput,
  ) {
    return this.profileService.updateProfile(user.accountId, body);
  }

  @Patch('password')
  @ApiOperation({ summary: 'Change authenticated client password' })
  @ApiBody({ type: ChangePasswordSwaggerDto })
  changePassword(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(changePasswordSchema))
    body: ChangePasswordInput,
  ) {
    return this.authService.changePassword(user.accountId, body);
  }

  @Get('preferences')
  @ApiOperation({ summary: 'Get authenticated client preferences' })
  getPreferences(@CurrentUser() user: AuthenticatedUser) {
    return this.profileService.getPreferences(user.accountId);
  }

  @Patch('preferences')
  @ApiOperation({ summary: 'Update authenticated client preferences' })
  @ApiBody({ type: UpdatePreferencesSwaggerDto })
  updatePreferences(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(updatePreferencesSchema))
    body: UpdatePreferencesInput,
  ) {
    return this.profileService.updatePreferences(user.accountId, body);
  }

  @Post('deletion-request')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Register account deletion request and terminate active sessions',
  })
  requestAccountDeletion(@CurrentUser() user: AuthenticatedUser) {
    return this.profileService.requestAccountDeletion(user);
  }
}
