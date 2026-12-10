import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AccountRole, AccountStatus, OAuthProvider } from '@prisma/client';
import { randomUUID, timingSafeEqual } from 'node:crypto';
import {
  CACHE_PORT,
  type CachePort,
} from '../../../common/contracts/cache.port';
import {
  EMAIL_SENDER_PORT,
  type EmailSenderPort,
} from '../../../common/contracts/email-sender.port';
import { loadAuthConfig } from '../../../config/auth.config';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import { AuthenticatedUser } from '../contracts/auth-user.interface';
import {
  GOOGLE_TOKEN_VERIFIER_PORT,
  type GoogleTokenVerifierPort,
} from '../contracts/google-token-verifier.port';
import {
  PASSWORD_HASHER_PORT,
  type PasswordHasherPort,
} from '../contracts/password-hasher.port';
import { REVOKED_JTI_CACHE_PREFIX } from '../guards/jwt-auth.guard';
import { assertResourceOwnership } from '../guards/roles.guard';
import {
  ChangePasswordInput,
  FloristStep1Input,
  FloristStep2Input,
  ForgotPasswordInput,
  GoogleLoginInput,
  LoginInput,
  RefreshTokenInput,
  RegisterClientInput,
  ResendVerificationInput,
  ResetPasswordInput,
  VerifyEmailInput,
} from '../validators/auth.schemas';
import { generateOpaqueToken, hashToken } from './token-crypto.util';

const MS_PER_SECOND = 1000;
const MS_PER_MINUTE = 60 * MS_PER_SECOND;
const MS_PER_HOUR = 60 * MS_PER_MINUTE;
const MS_PER_DAY = 24 * MS_PER_HOUR;

// Constant-time mitigation hash when an email does not exist during login.
const DUMMY_PASSWORD_HASH =
  '00000000000000000000000000000000:' + '0'.repeat(128);

export interface AuthTokensResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
}

export interface AuthProfileResponse {
  accountId: string;
  email: string;
  role: AccountRole;
  status: AccountStatus;
  emailVerifiedAt: Date | null;
  clientProfile: {
    id: string;
    name: string;
    avatarUrl: string | null;
  } | null;
  florist: {
    id: string;
    name: string;
    cnpj: string;
    commercialPhone: string;
    commercialEmail: string;
    ownerFullName: string | null;
    ownerPhone: string | null;
    registrationStep: number;
  } | null;
}

/**
 * Handles registration, authentication, token lifecycle, and password flows.
 */
@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    @Inject(PASSWORD_HASHER_PORT)
    private readonly passwordHasher: PasswordHasherPort,
    @Inject(CACHE_PORT) private readonly cache: CachePort,
    @Inject(EMAIL_SENDER_PORT) private readonly emailSender: EmailSenderPort,
    @Optional()
    @Inject(GOOGLE_TOKEN_VERIFIER_PORT)
    private readonly googleVerifier?: GoogleTokenVerifierPort,
  ) {}

  async registerClient(
    input: RegisterClientInput,
  ): Promise<AuthTokensResponse> {
    const existing = await this.prisma.account.findUnique({
      where: { email: input.email },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException('Email is already in use');
    }

    const passwordHash = await this.passwordHasher.hash(input.password);
    const account = await this.prisma.$transaction(async (tx) => {
      const createdAccount = await tx.account.create({
        data: {
          email: input.email,
          passwordHash,
          role: AccountRole.CLIENT,
          status: AccountStatus.ACTIVE,
        },
        select: { id: true, role: true },
      });

      await tx.clientProfile.create({
        data: {
          accountId: createdAccount.id,
          name: input.name,
        },
      });

      await tx.clientPreferences.create({
        data: {
          accountId: createdAccount.id,
        },
      });

      return createdAccount;
    });

    return this.issueTokens(account.id, account.role);
  }

  async createFloristStep1(input: FloristStep1Input) {
    const existingCnpj = await this.prisma.florist.findUnique({
      where: { cnpj: input.cnpj },
      select: { id: true },
    });
    if (existingCnpj) {
      throw new ConflictException('CNPJ is already registered');
    }

    const draftToken = generateOpaqueToken();
    const draftTokenHash = hashToken(draftToken);

    const florist = await this.prisma.florist.create({
      data: {
        name: input.name,
        cnpj: input.cnpj,
        commercialPhone: input.commercialPhone,
        commercialEmail: input.commercialEmail,
        zipCode: input.zipCode,
        state: input.state,
        city: input.city,
        neighborhood: input.neighborhood,
        street: input.street,
        number: input.number,
        complement: input.complement,
        registrationStep: 1,
        draftTokenHash,
      },
      select: {
        id: true,
        name: true,
        cnpj: true,
        registrationStep: true,
        createdAt: true,
      },
    });

    return {
      ...florist,
      registrationStatus: 'INCOMPLETE' as const,
      nextStep: 'STEP_2_RESPONSIBLE' as const,
      draftToken,
    };
  }

  async getFloristRegistration(floristId: string, draftToken?: string) {
    const florist = await this.prisma.florist.findUnique({
      where: { id: floristId },
      select: {
        id: true,
        name: true,
        cnpj: true,
        commercialPhone: true,
        commercialEmail: true,
        zipCode: true,
        state: true,
        city: true,
        neighborhood: true,
        street: true,
        number: true,
        complement: true,
        registrationStep: true,
        ownerAccountId: true,
        draftTokenHash: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!florist) {
      throw new NotFoundException('Florist registration draft not found');
    }

    if (florist.ownerAccountId || florist.registrationStep >= 2) {
      throw new ConflictException('Florist registration is already completed');
    }

    this.assertValidDraftToken(florist.draftTokenHash, draftToken);

    const {
      draftTokenHash: _hash,
      ownerAccountId: _owner,
      ...safeData
    } = florist;

    return {
      ...safeData,
      registrationStatus: 'INCOMPLETE' as const,
      nextStep: 'STEP_2_RESPONSIBLE' as const,
    };
  }

  async updateFloristStep1(
    floristId: string,
    draftToken: string | undefined,
    input: FloristStep1Input,
  ) {
    const florist = await this.prisma.florist.findUnique({
      where: { id: floristId },
      select: {
        id: true,
        ownerAccountId: true,
        registrationStep: true,
        draftTokenHash: true,
        cnpj: true,
      },
    });
    if (!florist) {
      throw new NotFoundException('Florist registration draft not found');
    }

    if (florist.ownerAccountId || florist.registrationStep >= 2) {
      throw new ConflictException('Florist registration is already completed');
    }

    this.assertValidDraftToken(florist.draftTokenHash, draftToken);

    if (input.cnpj !== florist.cnpj) {
      const cnpjInUse = await this.prisma.florist.findUnique({
        where: { cnpj: input.cnpj },
        select: { id: true },
      });
      if (cnpjInUse) {
        throw new ConflictException('CNPJ is already registered');
      }
    }

    const updated = await this.prisma.florist.update({
      where: { id: floristId },
      data: {
        name: input.name,
        cnpj: input.cnpj,
        commercialPhone: input.commercialPhone,
        commercialEmail: input.commercialEmail,
        zipCode: input.zipCode,
        state: input.state,
        city: input.city,
        neighborhood: input.neighborhood,
        street: input.street,
        number: input.number,
        complement: input.complement ?? null,
      },
      select: {
        id: true,
        name: true,
        cnpj: true,
        registrationStep: true,
        updatedAt: true,
      },
    });

    return {
      ...updated,
      registrationStatus: 'INCOMPLETE' as const,
      nextStep: 'STEP_2_RESPONSIBLE' as const,
    };
  }

  async completeFloristStep2(
    floristId: string,
    draftToken: string | undefined,
    input: FloristStep2Input,
  ) {
    const florist = await this.prisma.florist.findUnique({
      where: { id: floristId },
      select: {
        id: true,
        ownerAccountId: true,
        registrationStep: true,
        draftTokenHash: true,
      },
    });
    if (!florist) {
      throw new NotFoundException('Florist registration draft not found');
    }

    if (florist.ownerAccountId || florist.registrationStep >= 2) {
      throw new ConflictException('Florist registration is already completed');
    }

    this.assertValidDraftToken(florist.draftTokenHash, draftToken);

    const existingEmail = await this.prisma.account.findUnique({
      where: { email: input.email },
      select: { id: true },
    });
    if (existingEmail) {
      throw new ConflictException('Email is already in use');
    }

    const passwordHash = await this.passwordHasher.hash(input.password);
    const rawVerificationToken = generateOpaqueToken();
    const tokenHash = hashToken(rawVerificationToken);
    const { emailVerificationTtlHours } = loadAuthConfig();
    const expiresAt = new Date(
      Date.now() + emailVerificationTtlHours * MS_PER_HOUR,
    );

    const account = await this.prisma.$transaction(async (tx) => {
      const createdAccount = await tx.account.create({
        data: {
          email: input.email,
          passwordHash,
          role: AccountRole.FLORIST,
          status: AccountStatus.PENDING_EMAIL_VERIFICATION,
        },
        select: { id: true, email: true, role: true, status: true },
      });

      await tx.florist.update({
        where: { id: floristId },
        data: {
          ownerAccountId: createdAccount.id,
          ownerFullName: input.ownerFullName,
          ownerPhone: input.ownerPhone,
          registrationStep: 2,
          draftTokenHash: null,
        },
      });

      await tx.emailVerificationToken.create({
        data: {
          accountId: createdAccount.id,
          tokenHash,
          expiresAt,
        },
      });

      return createdAccount;
    });

    await this.dispatchVerificationEmailSafely(
      account.email,
      input.ownerFullName,
      rawVerificationToken,
    );

    return {
      message:
        'Florist registration completed. Please verify your email to activate access.',
      floristId,
      accountId: account.id,
      status: account.status,
      registrationStep: 2,
      registrationStatus: 'COMPLETED' as const,
      nextStep: 'EMAIL_VERIFICATION' as const,
      requiresEmailVerification: true,
    };
  }

  async verifyEmail(input: VerifyEmailInput): Promise<{ message: string }> {
    const tokenHash = hashToken(input.token);
    const record = await this.prisma.emailVerificationToken.findUnique({
      where: { tokenHash },
      include: { account: { select: { id: true, status: true } } },
    });

    const now = new Date();
    if (!record || record.usedAt || record.expiresAt <= now) {
      throw new BadRequestException('Invalid or expired verification token');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.emailVerificationToken.update({
        where: { id: record.id },
        data: { usedAt: now },
      });

      await tx.account.update({
        where: { id: record.accountId },
        data: {
          status: AccountStatus.ACTIVE,
          emailVerifiedAt: now,
        },
      });
    });

    return { message: 'Email verified successfully. Account is now active.' };
  }

  async resendVerificationEmail(
    input: ResendVerificationInput,
  ): Promise<{ message: string }> {
    const genericResponse = {
      message:
        'If the account is pending email verification, a new verification link has been sent.',
    };

    const account = await this.prisma.account.findUnique({
      where: { email: input.email },
      include: {
        florist: { select: { ownerFullName: true } },
      },
    });

    if (
      !account ||
      account.role !== AccountRole.FLORIST ||
      account.status !== AccountStatus.PENDING_EMAIL_VERIFICATION
    ) {
      return genericResponse;
    }

    const rawToken = generateOpaqueToken();
    const tokenHash = hashToken(rawToken);
    const { emailVerificationTtlHours } = loadAuthConfig();
    const expiresAt = new Date(
      Date.now() + emailVerificationTtlHours * MS_PER_HOUR,
    );

    await this.prisma.emailVerificationToken.create({
      data: {
        accountId: account.id,
        tokenHash,
        expiresAt,
      },
    });

    await this.dispatchVerificationEmailSafely(
      account.email,
      account.florist?.ownerFullName ?? 'Florist Responsible',
      rawToken,
    );

    return genericResponse;
  }

  async login(input: LoginInput): Promise<AuthTokensResponse> {
    const account = await this.prisma.account.findUnique({
      where: { email: input.email },
      select: { id: true, passwordHash: true, role: true, status: true },
    });

    if (!account || !account.passwordHash) {
      await this.passwordHasher.verify(input.password, DUMMY_PASSWORD_HASH);
      throw new UnauthorizedException('Invalid email or password');
    }

    const passwordMatches = await this.passwordHasher.verify(
      input.password,
      account.passwordHash,
    );
    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (account.status === AccountStatus.PENDING_EMAIL_VERIFICATION) {
      throw new ForbiddenException(
        'Email verification required before signing in',
      );
    }

    if (account.status === AccountStatus.BLOCKED) {
      throw new ForbiddenException('Account is blocked');
    }

    return this.issueTokens(account.id, account.role);
  }

  async loginWithGoogle(input: GoogleLoginInput): Promise<AuthTokensResponse> {
    if (!this.googleVerifier) {
      throw new ServiceUnavailableException(
        'Google authentication is not configured',
      );
    }

    const googleUser = await this.googleVerifier.verifyIdToken(input.idToken);

    const existingOAuth = await this.prisma.oAuthAccount.findUnique({
      where: {
        provider_providerAccountId: {
          provider: OAuthProvider.GOOGLE,
          providerAccountId: googleUser.sub,
        },
      },
      include: {
        account: {
          select: {
            id: true,
            role: true,
            status: true,
            deletionRequestedAt: true,
          },
        },
      },
    });

    if (existingOAuth) {
      this.assertGoogleEligibleAccount(existingOAuth.account);
      return this.issueTokens(
        existingOAuth.account.id,
        existingOAuth.account.role,
      );
    }

    const existingAccount = await this.prisma.account.findUnique({
      where: { email: googleUser.email },
      select: {
        id: true,
        role: true,
        status: true,
        deletionRequestedAt: true,
        emailVerifiedAt: true,
        clientProfile: { select: { avatarUrl: true } },
      },
    });

    if (existingAccount) {
      this.assertGoogleEligibleAccount(existingAccount);

      const now = new Date();
      await this.prisma.$transaction(async (tx) => {
        await tx.oAuthAccount.create({
          data: {
            accountId: existingAccount.id,
            provider: OAuthProvider.GOOGLE,
            providerAccountId: googleUser.sub,
          },
        });

        if (
          existingAccount.status === AccountStatus.PENDING_EMAIL_VERIFICATION ||
          !existingAccount.emailVerifiedAt
        ) {
          await tx.account.update({
            where: { id: existingAccount.id },
            data: {
              status: AccountStatus.ACTIVE,
              emailVerifiedAt: existingAccount.emailVerifiedAt ?? now,
            },
          });
        }

        if (
          existingAccount.clientProfile &&
          !existingAccount.clientProfile.avatarUrl &&
          googleUser.picture
        ) {
          await tx.clientProfile.update({
            where: { accountId: existingAccount.id },
            data: { avatarUrl: googleUser.picture },
          });
        }
      });

      return this.issueTokens(existingAccount.id, existingAccount.role);
    }

    const createdAccount = await this.prisma.$transaction(async (tx) => {
      const account = await tx.account.create({
        data: {
          email: googleUser.email,
          passwordHash: null,
          role: AccountRole.CLIENT,
          status: AccountStatus.ACTIVE,
          emailVerifiedAt: new Date(),
        },
        select: { id: true, role: true },
      });

      await tx.clientProfile.create({
        data: {
          accountId: account.id,
          name: googleUser.name,
          avatarUrl: googleUser.picture,
        },
      });

      await tx.clientPreferences.create({
        data: {
          accountId: account.id,
        },
      });

      await tx.oAuthAccount.create({
        data: {
          accountId: account.id,
          provider: OAuthProvider.GOOGLE,
          providerAccountId: googleUser.sub,
        },
      });

      return account;
    });

    return this.issueTokens(createdAccount.id, createdAccount.role);
  }

  private assertGoogleEligibleAccount(account: {
    role: AccountRole;
    status: AccountStatus;
    deletionRequestedAt: Date | null;
  }): void {
    if (account.role !== AccountRole.CLIENT) {
      throw new ForbiddenException(
        'Google login is available only for client accounts',
      );
    }

    if (
      account.status === AccountStatus.BLOCKED ||
      account.deletionRequestedAt
    ) {
      throw new ForbiddenException(
        'Account is blocked or scheduled for deletion',
      );
    }
  }

  async refresh(input: RefreshTokenInput): Promise<AuthTokensResponse> {
    const tokenHash = hashToken(input.refreshToken);
    const session = await this.prisma.authSession.findUnique({
      where: { refreshTokenHash: tokenHash },
      include: {
        account: { select: { id: true, role: true, status: true } },
      },
    });

    const now = new Date();
    if (
      !session ||
      session.revokedAt ||
      session.expiresAt <= now ||
      session.account.status !== AccountStatus.ACTIVE
    ) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    await this.prisma.authSession.update({
      where: { id: session.id },
      data: { revokedAt: now },
    });

    return this.issueTokens(session.account.id, session.account.role);
  }

  async logout(
    user: AuthenticatedUser,
    refreshToken?: string,
  ): Promise<{ message: string }> {
    const { jwtAccessExpiresInSeconds } = loadAuthConfig();
    await this.cache.set(
      `${REVOKED_JTI_CACHE_PREFIX}${user.tokenId}`,
      true,
      jwtAccessExpiresInSeconds,
    );

    const now = new Date();
    if (refreshToken) {
      const tokenHash = hashToken(refreshToken);
      await this.prisma.authSession.updateMany({
        where: {
          accountId: user.accountId,
          refreshTokenHash: tokenHash,
          revokedAt: null,
        },
        data: { revokedAt: now },
      });
    } else {
      await this.prisma.authSession.updateMany({
        where: {
          accountId: user.accountId,
          revokedAt: null,
        },
        data: { revokedAt: now },
      });
    }

    return { message: 'Session terminated successfully' };
  }

  async getProfile(accountId: string): Promise<AuthProfileResponse> {
    const account = await this.prisma.account.findUnique({
      where: { id: accountId },
      select: {
        id: true,
        email: true,
        role: true,
        status: true,
        emailVerifiedAt: true,
        clientProfile: {
          select: { id: true, name: true, avatarUrl: true },
        },
        florist: {
          select: {
            id: true,
            ownerAccountId: true,
            name: true,
            cnpj: true,
            commercialPhone: true,
            commercialEmail: true,
            ownerFullName: true,
            ownerPhone: true,
            registrationStep: true,
          },
        },
      },
    });

    if (!account) {
      throw new NotFoundException('Account not found');
    }

    if (account.florist) {
      assertResourceOwnership(account.id, account.florist.ownerAccountId);
    }

    return {
      accountId: account.id,
      email: account.email,
      role: account.role,
      status: account.status,
      emailVerifiedAt: account.emailVerifiedAt,
      clientProfile: account.clientProfile,
      florist: account.florist
        ? {
            id: account.florist.id,
            name: account.florist.name,
            cnpj: account.florist.cnpj,
            commercialPhone: account.florist.commercialPhone,
            commercialEmail: account.florist.commercialEmail,
            ownerFullName: account.florist.ownerFullName,
            ownerPhone: account.florist.ownerPhone,
            registrationStep: account.florist.registrationStep,
          }
        : null,
    };
  }

  async changePassword(
    accountId: string,
    input: ChangePasswordInput,
  ): Promise<{ message: string }> {
    const account = await this.prisma.account.findUnique({
      where: { id: accountId },
      select: { id: true, passwordHash: true },
    });
    if (!account) {
      throw new NotFoundException('Account not found');
    }
    if (!account.passwordHash) {
      throw new BadRequestException(
        'Password login is not configured for this account',
      );
    }

    const currentMatches = await this.passwordHasher.verify(
      input.currentPassword,
      account.passwordHash,
    );
    if (!currentMatches) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    const newPasswordHash = await this.passwordHasher.hash(input.newPassword);
    const now = new Date();

    await this.prisma.$transaction(async (tx) => {
      await tx.account.update({
        where: { id: accountId },
        data: { passwordHash: newPasswordHash },
      });

      await tx.authSession.updateMany({
        where: { accountId, revokedAt: null },
        data: { revokedAt: now },
      });
    });

    return { message: 'Password updated successfully' };
  }

  async forgotPassword(
    input: ForgotPasswordInput,
  ): Promise<{ message: string }> {
    const genericResponse = {
      message:
        'If an account with that email exists, password reset instructions have been sent.',
    };

    const account = await this.prisma.account.findUnique({
      where: { email: input.email },
      select: { id: true, email: true, status: true },
    });

    if (!account || account.status === AccountStatus.BLOCKED) {
      return genericResponse;
    }

    const rawToken = generateOpaqueToken();
    const tokenHash = hashToken(rawToken);
    const { passwordResetTtlMinutes } = loadAuthConfig();
    const expiresAt = new Date(
      Date.now() + passwordResetTtlMinutes * MS_PER_MINUTE,
    );

    await this.prisma.passwordResetToken.create({
      data: {
        accountId: account.id,
        tokenHash,
        expiresAt,
      },
    });

    try {
      await this.emailSender.sendPasswordResetEmail({
        to: account.email,
        token: rawToken,
      });
    } catch (error) {
      this.logger.warn(
        `Failed to dispatch password reset email: ${(error as Error).message}`,
      );
    }

    return genericResponse;
  }

  async resetPassword(input: ResetPasswordInput): Promise<{ message: string }> {
    const tokenHash = hashToken(input.token);
    const record = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      select: { id: true, accountId: true, expiresAt: true, usedAt: true },
    });

    const now = new Date();
    if (!record || record.usedAt || record.expiresAt <= now) {
      throw new BadRequestException('Invalid or expired reset token');
    }

    const newPasswordHash = await this.passwordHasher.hash(input.newPassword);

    await this.prisma.$transaction(async (tx) => {
      await tx.passwordResetToken.update({
        where: { id: record.id },
        data: { usedAt: now },
      });

      await tx.account.update({
        where: { id: record.accountId },
        data: { passwordHash: newPasswordHash },
      });

      await tx.authSession.updateMany({
        where: { accountId: record.accountId, revokedAt: null },
        data: { revokedAt: now },
      });
    });

    return { message: 'Password reset successfully' };
  }

  private async issueTokens(
    accountId: string,
    role: AccountRole,
  ): Promise<AuthTokensResponse> {
    const authConfig = loadAuthConfig();
    const tokenId = randomUUID();
    const accessToken = await this.jwtService.signAsync(
      { sub: accountId, role, jti: tokenId },
      {
        secret: authConfig.jwtAccessSecret,
        expiresIn: authConfig.jwtAccessExpiresInSeconds,
      },
    );

    const rawRefreshToken = generateOpaqueToken();
    const refreshTokenHash = hashToken(rawRefreshToken);
    const expiresAt = new Date(
      Date.now() + authConfig.refreshTokenTtlDays * MS_PER_DAY,
    );

    await this.prisma.authSession.create({
      data: {
        accountId,
        refreshTokenHash,
        expiresAt,
      },
    });

    return {
      accessToken,
      refreshToken: rawRefreshToken,
      tokenType: 'Bearer',
      expiresIn: authConfig.jwtAccessExpiresInSeconds,
    };
  }

  private async dispatchVerificationEmailSafely(
    email: string,
    recipientName: string,
    token: string,
  ): Promise<void> {
    try {
      await this.emailSender.sendFloristVerificationEmail({
        to: email,
        recipientName,
        token,
      });
    } catch (error) {
      this.logger.warn(
        `Failed to dispatch florist verification email: ${(error as Error).message}`,
      );
    }
  }

  private assertValidDraftToken(
    storedHash: string | null,
    rawToken?: string,
  ): void {
    const normalized = rawToken?.trim();
    if (!storedHash || !normalized) {
      throw new UnauthorizedException('Missing or invalid florist draft token');
    }

    const incomingBuffer = Buffer.from(hashToken(normalized), 'hex');
    const storedBuffer = Buffer.from(storedHash, 'hex');
    if (
      incomingBuffer.length !== storedBuffer.length ||
      !timingSafeEqual(incomingBuffer, storedBuffer)
    ) {
      throw new UnauthorizedException('Missing or invalid florist draft token');
    }
  }
}
