import {
  ConflictException,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AccountRole, AccountStatus } from '@prisma/client';
import { CachePort } from '../../../common/contracts/cache.port';
import { EmailSenderPort } from '../../../common/contracts/email-sender.port';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import { PasswordHasherPort } from '../contracts/password-hasher.port';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  const createMocks = () => {
    const prisma = {
      account: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      clientProfile: {
        create: jest.fn(),
      },
      florist: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      authSession: {
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
      },
      emailVerificationToken: {
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      passwordResetToken: {
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      $transaction: jest.fn(),
    } as unknown as PrismaService;

    const jwtService = {
      signAsync: jest.fn().mockResolvedValue('signed.jwt.token'),
    } as unknown as JwtService;

    const verifyMock = jest.fn().mockResolvedValue(true);
    const passwordHasher: PasswordHasherPort = {
      hash: jest.fn().mockResolvedValue('salt:hashed'),
      verify: verifyMock,
    };

    const cache: CachePort = {
      get: jest.fn().mockResolvedValue(null),
      set: jest.fn().mockResolvedValue(undefined),
      delete: jest.fn().mockResolvedValue(undefined),
    };

    const sendPasswordResetEmailMock = jest.fn().mockResolvedValue(undefined);
    const emailSender: EmailSenderPort = {
      sendFloristVerificationEmail: jest.fn().mockResolvedValue(undefined),
      sendPasswordResetEmail: sendPasswordResetEmailMock,
    };

    const service = new AuthService(
      prisma,
      jwtService,
      passwordHasher,
      cache,
      emailSender,
    );

    return {
      prisma,
      jwtService,
      verifyMock,
      cache,
      sendPasswordResetEmailMock,
      service,
    };
  };

  it('rejects duplicate client email with ConflictException', async () => {
    const { prisma, service } = createMocks();
    (prisma.account.findUnique as jest.Mock).mockResolvedValue({
      id: 'acc-existing',
    });

    await expect(
      service.registerClient({
        name: 'Maria',
        email: 'maria@example.com',
        password: 'Password123',
        confirmPassword: 'Password123',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('rejects invalid credentials with generic UnauthorizedException', async () => {
    const { prisma, verifyMock, service } = createMocks();
    (prisma.account.findUnique as jest.Mock).mockResolvedValue(null);

    await expect(
      service.login({ email: 'missing@example.com', password: 'Password123' }),
    ).rejects.toThrow(UnauthorizedException);
    expect(verifyMock).toHaveBeenCalled();
  });

  it('blocks login for florist accounts pending email verification', async () => {
    const { prisma, service } = createMocks();
    (prisma.account.findUnique as jest.Mock).mockResolvedValue({
      id: 'acc-1',
      passwordHash: 'salt:hash',
      role: AccountRole.FLORIST,
      status: AccountStatus.PENDING_EMAIL_VERIFICATION,
    });

    await expect(
      service.login({
        email: 'florist@example.com',
        password: 'Password123',
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('returns generic response on forgotPassword without leaking account existence', async () => {
    const { prisma, sendPasswordResetEmailMock, service } = createMocks();
    (prisma.account.findUnique as jest.Mock).mockResolvedValue(null);

    const result = await service.forgotPassword({
      email: 'unknown@example.com',
    });

    expect(result.message).toContain('If an account with that email exists');
    expect(sendPasswordResetEmailMock).not.toHaveBeenCalled();
  });

  it('rejects reading florist draft with missing or invalid draft token', async () => {
    const { prisma, service } = createMocks();
    (prisma.florist.findUnique as jest.Mock).mockResolvedValue({
      id: 'florist-1',
      registrationStep: 1,
      ownerAccountId: null,
      draftTokenHash: '0'.repeat(64),
    });

    await expect(
      service.getFloristRegistration('florist-1', undefined),
    ).rejects.toThrow(UnauthorizedException);

    await expect(
      service.getFloristRegistration('florist-1', 'wrong-token'),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('rejects reading florist draft once registration is completed', async () => {
    const { prisma, service } = createMocks();
    (prisma.florist.findUnique as jest.Mock).mockResolvedValue({
      id: 'florist-1',
      registrationStep: 2,
      ownerAccountId: 'acc-1',
      draftTokenHash: null,
    });

    await expect(
      service.getFloristRegistration('florist-1', 'any-token'),
    ).rejects.toThrow(ConflictException);
  });
});
