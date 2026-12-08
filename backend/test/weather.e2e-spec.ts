import 'dotenv/config';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AccountRole, AccountStatus } from '@prisma/client';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { AllExceptionsFilter } from '../src/common/filters/all-exceptions.filter';
import { CACHE_PORT, type CachePort } from '../src/common/contracts/cache.port';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service';
import { PASSWORD_HASHER_PORT } from '../src/modules/auth/contracts/password-hasher.port';
import type { PasswordHasherPort } from '../src/modules/auth/contracts/password-hasher.port';

describe('WeatherModule (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  const uniqueSuffix = Date.now();
  const clientEmail = `weather.client.${uniqueSuffix}@example.com`;
  const floristEmail = `weather.florist.${uniqueSuffix}@example.com`;
  const password = 'Password123';
  const originalFetch = global.fetch;

  let clientToken: string;
  let floristToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.init();

    prisma = app.get(PrismaService);
    const cache = app.get<CachePort>(CACHE_PORT);
    await Promise.all([
      cache.delete('weather:geo:florianópolis'),
      cache.delete('weather:forecast:-27.60:-48.55:CELSIUS:1'),
      cache.delete('weather:forecast:-23.55:-46.63:CELSIUS:1'),
    ]);
    const hasher = app.get<PasswordHasherPort>(PASSWORD_HASHER_PORT);
    const passwordHash = await hasher.hash(password);

    await request(app.getHttpServer())
      .post('/api/auth/register/client')
      .send({
        name: 'Weather Client',
        email: clientEmail,
        password,
        confirmPassword: password,
      })
      .expect(201);

    await prisma.account.update({
      where: { email: clientEmail },
      data: { status: AccountStatus.ACTIVE, emailVerifiedAt: new Date() },
    });

    const clientLogin = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: clientEmail, password })
      .expect(200);
    clientToken = (clientLogin.body as { accessToken: string }).accessToken;

    await prisma.account.create({
      data: {
        email: floristEmail,
        passwordHash,
        role: AccountRole.FLORIST,
        status: AccountStatus.ACTIVE,
        emailVerifiedAt: new Date(),
      },
    });

    const floristLogin = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: floristEmail, password })
      .expect(200);
    floristToken = (floristLogin.body as { accessToken: string }).accessToken;
  }, 30000);

  afterEach(() => {
    global.fetch = originalFetch;
  });

  afterAll(async () => {
    await prisma.account.deleteMany({
      where: { email: { in: [clientEmail, floristEmail] } },
    });
    await app.close();
  });

  it('rejects unauthenticated and non-client requests', async () => {
    await request(app.getHttpServer()).get('/api/weather').expect(401);

    await request(app.getHttpServer())
      .get('/api/weather')
      .set('Authorization', `Bearer ${floristToken}`)
      .expect(403);
  });

  it('supports authorized coordinates, manual city when location permission is disabled, and fallback on error', async () => {
    await request(app.getHttpServer())
      .patch('/api/profile/preferences')
      .set('Authorization', `Bearer ${clientToken}`)
      .send({ locationEnabled: true })
      .expect(200);

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: jest.fn().mockResolvedValue({
        current: {
          temperature_2m: 25,
          precipitation: 0,
          precipitation_probability: 20,
          weather_code: 1,
        },
        daily: {
          time: ['2026-12-08'],
          weather_code: [1],
          temperature_2m_min: [19],
          temperature_2m_max: [27],
          precipitation_probability_max: [20],
          precipitation_sum: [0],
        },
      }),
    }) as unknown as typeof fetch;

    const coordsRes = await request(app.getHttpServer())
      .get('/api/weather')
      .set('Authorization', `Bearer ${clientToken}`)
      .query({ lat: -23.55, lon: -46.63, days: 1 })
      .expect(200);

    expect(coordsRes.body).toMatchObject({
      provider: 'open-meteo',
      available: true,
      status: 'AVAILABLE',
      source: 'USER_LOCATION',
    });

    await request(app.getHttpServer())
      .patch('/api/profile/preferences')
      .set('Authorization', `Bearer ${clientToken}`)
      .send({ locationEnabled: false })
      .expect(200);

    global.fetch = jest
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: jest.fn().mockResolvedValue({
          results: [
            {
              name: 'Florianópolis',
              admin1: 'Santa Catarina',
              latitude: -27.5954,
              longitude: -48.548,
            },
          ],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: jest.fn().mockResolvedValue({
          current: {
            temperature_2m: 23,
            precipitation: 1.2,
            precipitation_probability: 80,
            weather_code: 61,
          },
          daily: {
            time: ['2026-12-08'],
            weather_code: [61],
            temperature_2m_min: [20],
            temperature_2m_max: [25],
            precipitation_probability_max: [80],
            precipitation_sum: [4.5],
          },
        }),
      }) as unknown as typeof fetch;

    const cityRes = await request(app.getHttpServer())
      .get('/api/weather')
      .set('Authorization', `Bearer ${clientToken}`)
      .query({ lat: -23.55, lon: -46.63, city: 'Florianópolis', days: 1 })
      .expect(200);

    expect(cityRes.body).toMatchObject({
      provider: 'open-meteo',
      available: true,
      source: 'MANUAL_CITY',
      locationLabel: 'Florianópolis, Santa Catarina',
      rainAlert: {
        rainExpected: true,
        maxPrecipitationProbability: 80,
      },
    });

    global.fetch = jest
      .fn()
      .mockRejectedValue(new Error('Network down')) as unknown as typeof fetch;

    const fallbackRes = await request(app.getHttpServer())
      .get('/api/weather')
      .set('Authorization', `Bearer ${clientToken}`)
      .query({ city: 'Porto Alegre', days: 1 })
      .expect(200);

    expect(fallbackRes.body).toMatchObject({
      provider: 'open-meteo',
      available: false,
      status: 'UNAVAILABLE',
      daily: [],
    });
  });
});
