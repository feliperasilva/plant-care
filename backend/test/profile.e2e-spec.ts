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
  PASSWORD_HASHER_PORT,
  type PasswordHasherPort,
} from '../src/modules/auth/contracts/password-hasher.port';

describe('ProfileModule (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  const uniqueSuffix = Date.now();
  const clientEmail = `profile.client.${uniqueSuffix}@example.com`;
  const updatedEmail = `profile.updated.${uniqueSuffix}@example.com`;
  const secondClientEmail = `profile.other.${uniqueSuffix}@example.com`;
  const floristEmail = `profile.florist.${uniqueSuffix}@example.com`;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.init();

    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await prisma.account.deleteMany({
      where: {
        email: {
          in: [clientEmail, updatedEmail, secondClientEmail, floristEmail],
        },
      },
    });
    await app.close();
  });

  it('rejects unauthenticated access to /profile', async () => {
    await request(app.getHttpServer()).get('/api/profile').expect(401);
  });

  it('reads/updates own profile, preferences, password, and blocks florist access', async () => {
    // Register second client to test email uniqueness conflict
    await request(app.getHttpServer())
      .post('/api/auth/register/client')
      .send({
        name: 'Other Client',
        email: secondClientEmail,
        password: 'Password123',
        confirmPassword: 'Password123',
      })
      .expect(201);

    // Register primary client
    const registerRes = await request(app.getHttpServer())
      .post('/api/auth/register/client')
      .send({
        name: 'Maria Silva',
        email: clientEmail,
        password: 'Password123',
        confirmPassword: 'Password123',
      })
      .expect(201);

    const { accessToken } = registerRes.body as { accessToken: string };

    // Read own profile & default preferences
    const getRes = await request(app.getHttpServer())
      .get('/api/profile')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(getRes.body).toEqual(
      expect.objectContaining({
        name: 'Maria Silva',
        email: clientEmail,
        avatarUrl: null,
        deletionRequestedAt: null,
        preferences: expect.objectContaining({
          notificationsEnabled: true,
          locationEnabled: false,
          temperatureUnit: 'CELSIUS',
        }),
      }),
    );
    expect(getRes.body).not.toHaveProperty('passwordHash');

    // Reject duplicate email
    await request(app.getHttpServer())
      .patch('/api/profile')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ email: secondClientEmail })
      .expect(409);

    // Reject invalid avatarUrl
    await request(app.getHttpServer())
      .patch('/api/profile')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ avatarUrl: 'ftp://invalid.example.com/pic.png' })
      .expect(400);

    // Update profile fields
    const patchRes = await request(app.getHttpServer())
      .patch('/api/profile')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        name: 'Maria Oliveira',
        email: updatedEmail,
        avatarUrl: 'https://cdn.plantcare.local/avatars/maria.jpg',
      })
      .expect(200);

    expect(patchRes.body).toEqual(
      expect.objectContaining({
        name: 'Maria Oliveira',
        email: updatedEmail,
        avatarUrl: 'https://cdn.plantcare.local/avatars/maria.jpg',
      }),
    );

    // Update preferences
    const prefRes = await request(app.getHttpServer())
      .patch('/api/profile/preferences')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        notificationsEnabled: false,
        locationEnabled: true,
        temperatureUnit: 'FAHRENHEIT',
      })
      .expect(200);

    expect(prefRes.body).toEqual(
      expect.objectContaining({
        notificationsEnabled: false,
        locationEnabled: true,
        temperatureUnit: 'FAHRENHEIT',
      }),
    );

    // Reject wrong current password
    await request(app.getHttpServer())
      .patch('/api/profile/password')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        currentPassword: 'WrongPassword1',
        newPassword: 'NewPassword123',
        confirmNewPassword: 'NewPassword123',
      })
      .expect(401);

    // Change password validly
    await request(app.getHttpServer())
      .patch('/api/profile/password')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        currentPassword: 'Password123',
        newPassword: 'NewPassword123',
        confirmNewPassword: 'NewPassword123',
      })
      .expect(200);

    // Login with new password
    const reloginRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: updatedEmail, password: 'NewPassword123' })
      .expect(200);

    const newAccessToken = (reloginRes.body as { accessToken: string })
      .accessToken;

    // Create an active florist account and verify FLORIST cannot access /profile
    const passwordHasher = app.get<PasswordHasherPort>(PASSWORD_HASHER_PORT);
    const floristPasswordHash = await passwordHasher.hash('Florista123');
    await prisma.account.create({
      data: {
        email: floristEmail,
        passwordHash: floristPasswordHash,
        role: AccountRole.FLORIST,
        status: AccountStatus.ACTIVE,
      },
    });

    const floristLoginRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: floristEmail, password: 'Florista123' })
      .expect(200);

    const floristToken = (floristLoginRes.body as { accessToken: string })
      .accessToken;

    await request(app.getHttpServer())
      .get('/api/profile')
      .set('Authorization', `Bearer ${floristToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .patch('/api/profile')
      .set('Authorization', `Bearer ${floristToken}`)
      .send({ name: 'Should Not Work' })
      .expect(403);

    // Test account deletion request & session revocation on client token:
    const delRes = await request(app.getHttpServer())
      .post('/api/profile/deletion-request')
      .set('Authorization', `Bearer ${newAccessToken}`)
      .expect(200);

    expect(delRes.body).toEqual(
      expect.objectContaining({
        deletionRequestedAt: expect.any(String),
      }),
    );

    // Session was terminated on deletion request
    await request(app.getHttpServer())
      .get('/api/profile')
      .set('Authorization', `Bearer ${newAccessToken}`)
      .expect(401);
  });
});
