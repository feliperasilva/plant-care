import { ConflictException, NotFoundException } from '@nestjs/common';
import { AccountRole, AccountStatus, TemperatureUnit } from '@prisma/client';
import { CachePort } from '../../../common/contracts/cache.port';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import { ProfileService } from './profile.service';

describe('ProfileService', () => {
  const createMocks = () => {
    const prisma = {
      account: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      clientProfile: {
        update: jest.fn(),
      },
      clientPreferences: {
        upsert: jest.fn(),
      },
      authSession: {
        updateMany: jest.fn(),
      },
      $transaction: jest.fn(),
    } as unknown as PrismaService;

    const setCache = jest.fn().mockResolvedValue(undefined);
    const cache: CachePort = {
      get: jest.fn(),
      set: setCache,
      delete: jest.fn(),
    };

    const service = new ProfileService(prisma, cache);
    return { prisma, setCache, service };
  };

  it('throws NotFoundException when client profile does not exist', async () => {
    const { prisma, service } = createMocks();
    (prisma.account.findUnique as jest.Mock).mockResolvedValue(null);

    await expect(service.getProfile('missing-id')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('rejects updating profile email to an email already in use', async () => {
    const { prisma, service } = createMocks();
    (prisma.account.findUnique as jest.Mock)
      .mockResolvedValueOnce({
        id: 'acc-1',
        email: 'current@example.com',
        clientProfile: { id: 'prof-1' },
      })
      .mockResolvedValueOnce({ id: 'acc-2' });

    await expect(
      service.updateProfile('acc-1', { email: 'taken@example.com' }),
    ).rejects.toThrow(ConflictException);
  });

  it('updates preferences via upsert', async () => {
    const { prisma, service } = createMocks();
    const updated = {
      notificationsEnabled: false,
      locationEnabled: true,
      temperatureUnit: TemperatureUnit.FAHRENHEIT,
      updatedAt: new Date(),
    };
    (prisma.clientPreferences.upsert as jest.Mock).mockResolvedValue(updated);

    const result = await service.updatePreferences('acc-1', {
      notificationsEnabled: false,
      locationEnabled: true,
      temperatureUnit: 'FAHRENHEIT',
    });

    expect(result).toEqual(updated);
  });

  it('registers account deletion request and revokes JWT + sessions', async () => {
    const { prisma, setCache, service } = createMocks();
    (prisma.account.findUnique as jest.Mock).mockResolvedValue({
      id: 'acc-1',
      deletionRequestedAt: null,
    });
    (prisma.$transaction as jest.Mock).mockImplementation(
      async (cb: (tx: PrismaService) => Promise<unknown>) => cb(prisma),
    );

    const result = await service.requestAccountDeletion({
      accountId: 'acc-1',
      email: 'client@example.com',
      role: AccountRole.CLIENT,
      status: AccountStatus.ACTIVE,
      tokenId: 'jti-123',
    });

    expect(result.deletionRequestedAt).toBeInstanceOf(Date);
    expect(setCache).toHaveBeenCalledWith(
      'auth:revoked:jti:jti-123',
      true,
      expect.any(Number),
    );
  });
});
