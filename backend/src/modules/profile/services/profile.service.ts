import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { TemperatureUnit } from '@prisma/client';
import {
  CACHE_PORT,
  type CachePort,
} from '../../../common/contracts/cache.port';
import { loadAuthConfig } from '../../../config/auth.config';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import { AuthenticatedUser } from '../../auth/contracts/auth-user.interface';
import { REVOKED_JTI_CACHE_PREFIX } from '../../auth/guards/jwt-auth.guard';
import {
  UpdatePreferencesInput,
  UpdateProfileInput,
} from '../validators/profile.schemas';

export interface ClientPreferencesResponse {
  notificationsEnabled: boolean;
  locationEnabled: boolean;
  temperatureUnit: TemperatureUnit;
  updatedAt: Date;
}

export interface ClientProfileResponse {
  accountId: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  deletionRequestedAt: Date | null;
  preferences: ClientPreferencesResponse;
}

/**
 * Manages authenticated client profile, preferences, and account deletion requests.
 */
@Injectable()
export class ProfileService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(CACHE_PORT) private readonly cache: CachePort,
  ) {}

  async getProfile(accountId: string): Promise<ClientProfileResponse> {
    const account = await this.prisma.account.findUnique({
      where: { id: accountId },
      select: {
        id: true,
        email: true,
        deletionRequestedAt: true,
        clientProfile: {
          select: { name: true, avatarUrl: true },
        },
        clientPreferences: {
          select: {
            notificationsEnabled: true,
            locationEnabled: true,
            temperatureUnit: true,
            updatedAt: true,
          },
        },
      },
    });

    if (!account || !account.clientProfile) {
      throw new NotFoundException('Client profile not found');
    }

    const preferences =
      account.clientPreferences ?? (await this.ensurePreferences(account.id));

    return {
      accountId: account.id,
      name: account.clientProfile.name,
      email: account.email,
      avatarUrl: account.clientProfile.avatarUrl,
      deletionRequestedAt: account.deletionRequestedAt,
      preferences,
    };
  }

  async updateProfile(
    accountId: string,
    input: UpdateProfileInput,
  ): Promise<ClientProfileResponse> {
    const account = await this.prisma.account.findUnique({
      where: { id: accountId },
      select: {
        id: true,
        email: true,
        clientProfile: { select: { id: true } },
      },
    });

    if (!account || !account.clientProfile) {
      throw new NotFoundException('Client profile not found');
    }

    if (input.email && input.email !== account.email) {
      const emailInUse = await this.prisma.account.findUnique({
        where: { email: input.email },
        select: { id: true },
      });
      if (emailInUse) {
        throw new ConflictException('Email is already in use');
      }
    }

    await this.prisma.$transaction(async (tx) => {
      if (input.email && input.email !== account.email) {
        await tx.account.update({
          where: { id: accountId },
          data: { email: input.email },
        });
      }

      if (input.name !== undefined || input.avatarUrl !== undefined) {
        await tx.clientProfile.update({
          where: { accountId },
          data: {
            ...(input.name !== undefined ? { name: input.name } : {}),
            ...(input.avatarUrl !== undefined
              ? { avatarUrl: input.avatarUrl }
              : {}),
          },
        });
      }
    });

    return this.getProfile(accountId);
  }

  async getPreferences(accountId: string): Promise<ClientPreferencesResponse> {
    return this.ensurePreferences(accountId);
  }

  async updatePreferences(
    accountId: string,
    input: UpdatePreferencesInput,
  ): Promise<ClientPreferencesResponse> {
    return this.prisma.clientPreferences.upsert({
      where: { accountId },
      create: {
        accountId,
        notificationsEnabled: input.notificationsEnabled ?? true,
        locationEnabled: input.locationEnabled ?? false,
        temperatureUnit: input.temperatureUnit ?? TemperatureUnit.CELSIUS,
      },
      update: {
        ...(input.notificationsEnabled !== undefined
          ? { notificationsEnabled: input.notificationsEnabled }
          : {}),
        ...(input.locationEnabled !== undefined
          ? { locationEnabled: input.locationEnabled }
          : {}),
        ...(input.temperatureUnit !== undefined
          ? { temperatureUnit: input.temperatureUnit }
          : {}),
      },
      select: {
        notificationsEnabled: true,
        locationEnabled: true,
        temperatureUnit: true,
        updatedAt: true,
      },
    });
  }

  async requestAccountDeletion(
    user: AuthenticatedUser,
  ): Promise<{ message: string; deletionRequestedAt: Date }> {
    const account = await this.prisma.account.findUnique({
      where: { id: user.accountId },
      select: { id: true, deletionRequestedAt: true },
    });

    if (!account) {
      throw new NotFoundException('Account not found');
    }

    const requestedAt = account.deletionRequestedAt ?? new Date();
    const { jwtAccessExpiresInSeconds } = loadAuthConfig();

    await this.prisma.$transaction(async (tx) => {
      if (!account.deletionRequestedAt) {
        await tx.account.update({
          where: { id: user.accountId },
          data: { deletionRequestedAt: requestedAt },
        });
      }

      await tx.authSession.updateMany({
        where: { accountId: user.accountId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    });

    await this.cache.set(
      `${REVOKED_JTI_CACHE_PREFIX}${user.tokenId}`,
      true,
      jwtAccessExpiresInSeconds,
    );

    return {
      message:
        'Account deletion request registered and active sessions terminated',
      deletionRequestedAt: requestedAt,
    };
  }

  private async ensurePreferences(
    accountId: string,
  ): Promise<ClientPreferencesResponse> {
    return this.prisma.clientPreferences.upsert({
      where: { accountId },
      create: { accountId },
      update: {},
      select: {
        notificationsEnabled: true,
        locationEnabled: true,
        temperatureUnit: true,
        updatedAt: true,
      },
    });
  }
}
