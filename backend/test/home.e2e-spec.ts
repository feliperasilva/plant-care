import 'dotenv/config';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import {
  AccountRole,
  AccountStatus,
  CareScheduleStatus,
  CareType,
  PlantEnvironment,
  RecurrenceType,
} from '@prisma/client';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { AllExceptionsFilter } from '../src/common/filters/all-exceptions.filter';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service';
import { PASSWORD_HASHER_PORT } from '../src/modules/auth/contracts/password-hasher.port';
import type { PasswordHasherPort } from '../src/modules/auth/contracts/password-hasher.port';
import { WEATHER_PROVIDER_PORT } from '../src/modules/home/contracts/weather-provider.port';
import { UnavailableWeatherProviderService } from '../src/modules/home/services/unavailable-weather-provider.service';

describe('HomeModule (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  const uniqueSuffix = Date.now();
  const mainClientEmail = `home.main.${uniqueSuffix}@example.com`;
  const emptyClientEmail = `home.empty.${uniqueSuffix}@example.com`;
  const floristEmail = `home.florist.${uniqueSuffix}@example.com`;
  const password = 'Password123';

  let mainToken: string;
  let emptyToken: string;
  let floristToken: string;
  let mainAccountId: string;
  let floristId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(WEATHER_PROVIDER_PORT)
      .useValue(new UnavailableWeatherProviderService())
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.init();

    prisma = app.get(PrismaService);
    const hasher = app.get<PasswordHasherPort>(PASSWORD_HASHER_PORT);
    const passwordHash = await hasher.hash(password);

    const registerClient = async (email: string, name: string) => {
      await request(app.getHttpServer())
        .post('/api/auth/register/client')
        .send({
          name,
          email,
          password,
          confirmPassword: password,
        })
        .expect(201);

      const account = await prisma.account.update({
        where: { email },
        data: { status: AccountStatus.ACTIVE, emailVerifiedAt: new Date() },
      });

      const loginRes = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email, password })
        .expect(200);

      return {
        accountId: account.id,
        accessToken: (loginRes.body as { accessToken: string }).accessToken,
      };
    };

    const mainClient = await registerClient(mainClientEmail, 'Ana Jardim');
    mainAccountId = mainClient.accountId;
    mainToken = mainClient.accessToken;

    const emptyClient = await registerClient(emptyClientEmail, 'Bruno Novo');
    emptyToken = emptyClient.accessToken;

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

    const cnpjSuffix = String(uniqueSuffix).slice(-8).padStart(8, '0');
    const florist = await prisma.florist.create({
      data: {
        name: `Home Floricultura ${uniqueSuffix}`,
        cnpj: `40${cnpjSuffix}0004`,
        commercialPhone: '(11) 97777-1111',
        commercialEmail: `home.florist.store.${uniqueSuffix}@example.com`,
        zipCode: '01310100',
        state: 'SP',
        city: 'São Paulo',
        neighborhood: 'Bela Vista',
        street: 'Av. Paulista',
        number: '300',
        registrationStep: 2,
      },
    });
    floristId = florist.id;

    const plant = await prisma.plant.create({
      data: {
        ownerAccountId: mainAccountId,
        name: 'Zamioculca',
        environment: PlantEnvironment.INDOOR,
      },
    });

    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);
    const tenMinutesAhead = new Date(Date.now() + 10 * 60 * 1000);

    await prisma.careSchedule.createMany({
      data: [
        {
          plantId: plant.id,
          type: CareType.WATERING,
          scheduledAt: twoHoursAgo,
          recurrenceType: RecurrenceType.DAILY,
          status: CareScheduleStatus.PENDING,
        },
        {
          plantId: plant.id,
          type: CareType.PRUNING,
          scheduledAt: tenMinutesAhead,
          recurrenceType: RecurrenceType.NONE,
          status: CareScheduleStatus.PENDING,
        },
      ],
    });
  });

  afterAll(async () => {
    if (floristId) {
      await prisma.florist.deleteMany({ where: { id: floristId } });
    }
    await prisma.account.deleteMany({
      where: {
        email: { in: [mainClientEmail, emptyClientEmail, floristEmail] },
      },
    });
    await app.close();
  });

  it('rejects unauthenticated and non-client requests', async () => {
    await request(app.getHttpServer()).get('/api/home').expect(401);

    await request(app.getHttpServer())
      .get('/api/home')
      .set('Authorization', `Bearer ${floristToken}`)
      .expect(403);
  });

  it('returns isolated empty state for client without plants or tasks', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/home')
      .set('Authorization', `Bearer ${emptyToken}`)
      .query({ city: 'Curitiba' })
      .expect(200);

    const body = res.body as {
      greeting: { userName: string };
      garden: { plantsCount: number; hasPlants: boolean };
      tasks: { today: unknown[]; overdue: unknown[] };
      weather: { available: boolean; status: string; locationLabel: string };
      productRecommendation: { available: boolean; status: string };
    };

    expect(body.greeting.userName).toBe('Bruno Novo');
    expect(body.garden.plantsCount).toBe(0);
    expect(body.garden.hasPlants).toBe(false);
    expect(body.tasks.today).toEqual([]);
    expect(body.tasks.overdue).toEqual([]);
    expect(body.weather).toMatchObject({
      available: false,
      status: 'UNAVAILABLE',
      locationLabel: 'Curitiba',
    });
    expect(body.productRecommendation).toMatchObject({
      available: false,
      status: 'PENDING_RULE',
    });
  });

  it('aggregates user plants, separated today/overdue tasks, and published florists', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/home')
      .set('Authorization', `Bearer ${mainToken}`)
      .query({ tzOffsetMinutes: 0 })
      .expect(200);

    const body = res.body as {
      greeting: { userName: string };
      garden: {
        plantsCount: number;
        todayTasksCount: number;
        overdueTasksCount: number;
        pendingTasksCount: number;
      };
      tasks: {
        today: Array<{ isOverdue: boolean; type: string }>;
        overdue: Array<{ isOverdue: boolean; type: string }>;
      };
      featuredFlorists: {
        items: Array<{ id: string }>;
        total: number;
      };
    };

    expect(body.greeting.userName).toBe('Ana Jardim');
    expect(body.garden.plantsCount).toBe(1);
    expect(body.garden.overdueTasksCount).toBe(1);
    expect(body.garden.todayTasksCount).toBe(1);
    expect(body.garden.pendingTasksCount).toBe(2);
    expect(body.tasks.overdue[0]).toMatchObject({
      isOverdue: true,
      type: CareType.WATERING,
    });
    expect(body.tasks.today[0]).toMatchObject({
      isOverdue: false,
      type: CareType.PRUNING,
    });
    expect(body.featuredFlorists.total).toBeGreaterThanOrEqual(1);
  });
});
