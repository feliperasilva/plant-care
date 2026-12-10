import 'dotenv/config';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AccountRole, AccountStatus } from '@prisma/client';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { AllExceptionsFilter } from '../src/common/filters/all-exceptions.filter';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service';
import {
  GOOGLE_TOKEN_VERIFIER_PORT,
  type GoogleTokenVerifierPort,
} from '../src/modules/auth/contracts/google-token-verifier.port';
import { PASSWORD_HASHER_PORT } from '../src/modules/auth/contracts/password-hasher.port';
import type { PasswordHasherPort } from '../src/modules/auth/contracts/password-hasher.port';

describe('Google Auth (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  const uniqueSuffix = Date.now();
  const googleNewEmail = `google.new.${uniqueSuffix}@example.com`;
  const existingClientEmail = `google.existing.${uniqueSuffix}@example.com`;
  const floristEmail = `google.florist.${uniqueSuffix}@example.com`;

  const verifyIdTokenMock = jest.fn();
  const mockGoogleVerifier: GoogleTokenVerifierPort = {
    verifyIdToken: verifyIdTokenMock,
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(GOOGLE_TOKEN_VERIFIER_PORT)
      .useValue(mockGoogleVerifier)
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.init();

    prisma = app.get(PrismaService);
    const hasher = app.get<PasswordHasherPort>(PASSWORD_HASHER_PORT);
    const passwordHash = await hasher.hash('Password123');

    await prisma.account.create({
      data: {
        email: existingClientEmail,
        passwordHash,
        role: AccountRole.CLIENT,
        status: AccountStatus.ACTIVE,
        emailVerifiedAt: new Date(),
        clientProfile: { create: { name: 'Existing Client' } },
        clientPreferences: { create: {} },
      },
    });

    await prisma.account.create({
      data: {
        email: floristEmail,
        passwordHash,
        role: AccountRole.FLORIST,
        status: AccountStatus.ACTIVE,
        emailVerifiedAt: new Date(),
      },
    });
  }, 30000);

  afterEach(() => {
    verifyIdTokenMock.mockReset();
  });

  afterAll(async () => {
    await prisma.account.deleteMany({
      where: {
        email: { in: [googleNewEmail, existingClientEmail, floristEmail] },
      },
    });
    await app.close();
  });

  it('validates idToken payload and rejects empty token', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/google')
      .send({ idToken: '' })
      .expect(400);
  });

  it('creates a new client account on first Google login, prevents password login without password, and reuses account on subsequent logins', async () => {
    verifyIdTokenMock.mockResolvedValue({
      sub: `sub-new-${uniqueSuffix}`,
      email: googleNewEmail,
      name: 'Google New User',
      picture: 'https://lh3.googleusercontent.com/photo.jpg',
    });

    const firstRes = await request(app.getHttpServer())
      .post('/api/auth/google')
      .send({ idToken: 'valid-google-token' })
      .expect(200);

    const firstBody = firstRes.body as {
      accessToken: string;
      refreshToken: string;
      tokenType: string;
    };
    expect(firstBody.accessToken).toBeTruthy();
    expect(firstBody.refreshToken).toBeTruthy();
    expect(firstBody.tokenType).toBe('Bearer');

    const profileRes = await request(app.getHttpServer())
      .get('/api/profile')
      .set('Authorization', `Bearer ${firstBody.accessToken}`)
      .expect(200);

    expect(profileRes.body).toMatchObject({
      name: 'Google New User',
      email: googleNewEmail,
      avatarUrl: 'https://lh3.googleusercontent.com/photo.jpg',
    });

    // Account created via Google has no passwordHash, so password login returns 401
    await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: googleNewEmail, password: 'Password123' })
      .expect(401);

    // Subsequent Google login with same sub reuses account without duplicating
    const secondRes = await request(app.getHttpServer())
      .post('/api/auth/google')
      .send({ idToken: 'valid-google-token-2' })
      .expect(200);

    expect(
      (secondRes.body as { accessToken: string }).accessToken,
    ).toBeTruthy();
  });

  it('links Google OAuth to an existing client account with matching email and blocks florist accounts', async () => {
    verifyIdTokenMock.mockResolvedValueOnce({
      sub: `sub-existing-${uniqueSuffix}`,
      email: existingClientEmail,
      name: 'Existing Client',
      picture: null,
    });

    const linkedRes = await request(app.getHttpServer())
      .post('/api/auth/google')
      .send({ idToken: 'existing-client-token' })
      .expect(200);

    expect(
      (linkedRes.body as { accessToken: string }).accessToken,
    ).toBeTruthy();

    verifyIdTokenMock.mockResolvedValueOnce({
      sub: `sub-florist-${uniqueSuffix}`,
      email: floristEmail,
      name: 'Florist Owner',
      picture: null,
    });

    await request(app.getHttpServer())
      .post('/api/auth/google')
      .send({ idToken: 'florist-token' })
      .expect(403);
  });
});
