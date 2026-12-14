import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiHeader,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { AccountRole } from '@prisma/client';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthenticatedUser } from './contracts/auth-user.interface';
import { CurrentUser } from './decorators/current-user.decorator';
import { Roles } from './decorators/roles.decorator';
import {
  ChangePasswordSwaggerDto,
  FloristStep1SwaggerDto,
  FloristStep2SwaggerDto,
  ForgotPasswordSwaggerDto,
  GoogleLoginSwaggerDto,
  LoginSwaggerDto,
  LogoutSwaggerDto,
  RefreshTokenSwaggerDto,
  RegisterClientSwaggerDto,
  ResendVerificationSwaggerDto,
  ResetPasswordSwaggerDto,
  VerifyEmailSwaggerDto,
} from './dto/auth-swagger.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RolesGuard } from './guards/roles.guard';
import { AuthService } from './services/auth.service';
import {
  type ChangePasswordInput,
  changePasswordSchema,
  type FloristStep1Input,
  floristStep1Schema,
  type FloristStep2Input,
  floristStep2Schema,
  type ForgotPasswordInput,
  forgotPasswordSchema,
  type GoogleLoginInput,
  googleLoginSchema,
  type LoginInput,
  loginSchema,
  type RefreshTokenInput,
  refreshTokenSchema,
  type RegisterClientInput,
  registerClientSchema,
  type ResendVerificationInput,
  resendVerificationSchema,
  type ResetPasswordInput,
  resetPasswordSchema,
  type VerifyEmailInput,
  verifyEmailSchema,
} from './validators/auth.schemas';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register/client')
  @ApiOperation({ summary: 'Register a new client account' })
  @ApiBody({ type: RegisterClientSwaggerDto })
  registerClient(
    @Body(new ZodValidationPipe(registerClientSchema))
    body: RegisterClientInput,
  ) {
    return this.authService.registerClient(body);
  }

  @Post('florists/step-1')
  @ApiOperation({ summary: 'Florist registration step 1: establishment data' })
  @ApiBody({ type: FloristStep1SwaggerDto })
  createFloristStep1(
    @Body(new ZodValidationPipe(floristStep1Schema)) body: FloristStep1Input,
  ) {
    return this.authService.createFloristStep1(body);
  }

  @Get('florists/:floristId')
  @ApiOperation({
    summary: 'Retrieve incomplete florist registration step 1 draft',
  })
  @ApiHeader({
    name: 'X-Florist-Draft-Token',
    required: true,
    description: 'Draft token returned by POST /api/auth/florists/step-1',
  })
  getFloristRegistration(
    @Param('floristId', ParseUUIDPipe) floristId: string,
    @Headers('x-florist-draft-token') draftToken?: string,
  ) {
    return this.authService.getFloristRegistration(floristId, draftToken);
  }

  @Put('florists/:floristId/step-1')
  @ApiOperation({
    summary: 'Update florist registration step 1 draft before step 2',
  })
  @ApiHeader({
    name: 'X-Florist-Draft-Token',
    required: true,
    description: 'Draft token returned by POST /api/auth/florists/step-1',
  })
  @ApiBody({ type: FloristStep1SwaggerDto })
  updateFloristStep1(
    @Param('floristId', ParseUUIDPipe) floristId: string,
    @Headers('x-florist-draft-token') draftToken: string | undefined,
    @Body(new ZodValidationPipe(floristStep1Schema)) body: FloristStep1Input,
  ) {
    return this.authService.updateFloristStep1(floristId, draftToken, body);
  }

  @Post('florists/:floristId/step-2')
  @ApiOperation({
    summary:
      'Florist registration step 2: responsible person and access credentials',
  })
  @ApiHeader({
    name: 'X-Florist-Draft-Token',
    required: true,
    description: 'Draft token returned by POST /api/auth/florists/step-1',
  })
  @ApiBody({ type: FloristStep2SwaggerDto })
  completeFloristStep2(
    @Param('floristId', ParseUUIDPipe) floristId: string,
    @Headers('x-florist-draft-token') draftToken: string | undefined,
    @Body(new ZodValidationPipe(floristStep2Schema)) body: FloristStep2Input,
  ) {
    return this.authService.completeFloristStep2(floristId, draftToken, body);
  }

  @Post('email/verify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify florist account email using token' })
  @ApiBody({ type: VerifyEmailSwaggerDto })
  verifyEmail(
    @Body(new ZodValidationPipe(verifyEmailSchema)) body: VerifyEmailInput,
  ) {
    return this.authService.verifyEmail(body);
  }

  @Post('google')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Sign in or register a client account using a Google ID token',
  })
  @ApiBody({ type: GoogleLoginSwaggerDto })
  loginWithGoogle(
    @Body(new ZodValidationPipe(googleLoginSchema)) body: GoogleLoginInput,
  ) {
    return this.authService.loginWithGoogle(body);
  }

  @Post('email/resend')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Resend florist email verification link' })
  @ApiBody({ type: ResendVerificationSwaggerDto })
  resendVerification(
    @Body(new ZodValidationPipe(resendVerificationSchema))
    body: ResendVerificationInput,
  ) {
    return this.authService.resendVerificationEmail(body);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Authenticate with email and password' })
  @ApiBody({ type: LoginSwaggerDto })
  login(@Body(new ZodValidationPipe(loginSchema)) body: LoginInput) {
    return this.authService.login(body);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rotate refresh token and issue new access token' })
  @ApiBody({ type: RefreshTokenSwaggerDto })
  refresh(
    @Body(new ZodValidationPipe(refreshTokenSchema)) body: RefreshTokenInput,
  ) {
    return this.authService.refresh(body);
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Invalidate current access token and session' })
  @ApiBody({ type: LogoutSwaggerDto, required: false })
  logout(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body?: { refreshToken?: string },
  ) {
    return this.authService.logout(user, body?.refreshToken);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get authenticated account profile' })
  getProfile(@CurrentUser() user: AuthenticatedUser) {
    return this.authService.getProfile(user.accountId);
  }

  @Get('client/me')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(AccountRole.CLIENT)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get authenticated client profile (CLIENT role)' })
  getClientProfile(@CurrentUser() user: AuthenticatedUser) {
    return this.authService.getProfile(user.accountId);
  }

  @Get('florist/me')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(AccountRole.FLORIST)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get authenticated florist profile (FLORIST role)' })
  getFloristProfile(@CurrentUser() user: AuthenticatedUser) {
    return this.authService.getProfile(user.accountId);
  }

  @Patch('password')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Change authenticated user password' })
  @ApiBody({ type: ChangePasswordSwaggerDto })
  changePassword(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(changePasswordSchema))
    body: ChangePasswordInput,
  ) {
    return this.authService.changePassword(user.accountId, body);
  }

  @Post('password/forgot')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Request password reset email' })
  @ApiBody({ type: ForgotPasswordSwaggerDto })
  forgotPassword(
    @Body(new ZodValidationPipe(forgotPasswordSchema))
    body: ForgotPasswordInput,
  ) {
    return this.authService.forgotPassword(body);
  }

  @Post('password/reset')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reset password using reset token' })
  @ApiBody({ type: ResetPasswordSwaggerDto })
  resetPassword(
    @Body(new ZodValidationPipe(resetPasswordSchema)) body: ResetPasswordInput,
  ) {
    return this.authService.resetPassword(body);
  }
}
