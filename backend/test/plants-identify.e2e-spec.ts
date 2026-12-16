import 'dotenv/config';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AccountStatus } from '@prisma/client';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { AllExceptionsFilter } from '../src/common/filters/all-exceptions.filter';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service';
import {
  PLANT_IDENTIFIER_PORT,
  type PlantIdentifierPort,
} from '../src/modules/plants/contracts/plant-identifier.port';

describe('Plants Identification (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  const uniqueSuffix = Date.now();
  const ownerEmail = `identify.owner.${uniqueSuffix}@example.com`;
  const otherEmail = `identify.other.${uniqueSuffix}@example.com`;
  const password = 'Password123';

  const validJpegBuffer = Buffer.from([
    0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
  ]);

  let ownerToken: string;
  let otherToken: string;
  let plantId: string;

  const mockIdentifier: PlantIdentifierPort = {
    identify: jest.fn().mockResolvedValue({
      provider: 'plantnet',
      identified: true,
      popularName: 'Costela-de-adão',
      commonNames: ['Costela-de-adão'],
      scientificName: 'Monstera deliciosa',
      scientificNameWithAuthor: 'Monstera deliciosa Liebm.',
      family: 'Araceae',
      genus: 'Monstera',
      score: 0.94,
      careGuidance: null,
      careRecommendation: null,
      alternatives: [],
    }),
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PLANT_IDENTIFIER_PORT)
      .useValue(mockIdentifier)
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.init();

    prisma = app.get(PrismaService);

    const registerAndLogin = async (email: string, name: string) => {
      await request(app.getHttpServer())
        .post('/api/auth/register/client')
        .send({ name, email, password, confirmPassword: password })
        .expect(201);

      await prisma.account.update({
        where: { email },
        data: { status: AccountStatus.ACTIVE, emailVerifiedAt: new Date() },
      });

      const loginRes = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email, password })
        .expect(200);

      return (loginRes.body as { accessToken: string }).accessToken;
    };

    ownerToken = await registerAndLogin(ownerEmail, 'Identify Owner');
    otherToken = await registerAndLogin(otherEmail, 'Identify Other');

    const plantRes = await request(app.getHttpServer())
      .post('/api/plants')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Minha Planta Customizada',
        environment: 'INDOOR',
      })
      .expect(201);

    plantId = (plantRes.body as { id: string }).id;
  }, 30000);

  afterAll(async () => {
    await prisma.account.deleteMany({
      where: { email: { in: [ownerEmail, otherEmail] } },
    });
    await app.close();
  });

  it('rejects unauthenticated requests and missing photo file', async () => {
    await request(app.getHttpServer()).post('/api/plants/identify').expect(401);

    await request(app.getHttpServer())
      .post('/api/plants/identify')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(400);
  });

  it('identifies a plant without automatically overwriting user-defined name, and allows manual correction', async () => {
    const standaloneRes = await request(app.getHttpServer())
      .post('/api/plants/identify')
      .set('Authorization', `Bearer ${ownerToken}`)
      .field('organ', 'leaf')
      .attach('photo', validJpegBuffer, {
        filename: 'leaf.jpg',
        contentType: 'image/jpeg',
      })
      .expect(200);

    expect(standaloneRes.body).toMatchObject({
      provider: 'plantnet',
      identified: true,
      popularName: 'Costela-de-adão',
      scientificName: 'Monstera deliciosa',
      careGuidance: expect.any(String),
      careRecommendation: expect.objectContaining({
        source: 'catalog',
        matchLevel: 'SPECIES',
        recommendedEnvironment: 'INDOOR',
      }),
    });

    await request(app.getHttpServer())
      .post(`/api/plants/${plantId}/identify`)
      .set('Authorization', `Bearer ${otherToken}`)
      .attach('photo', validJpegBuffer, {
        filename: 'leaf.jpg',
        contentType: 'image/jpeg',
      })
      .expect(403);

    await request(app.getHttpServer())
      .post(`/api/plants/${plantId}/identify`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .attach('photo', validJpegBuffer, {
        filename: 'leaf.jpg',
        contentType: 'image/jpeg',
      })
      .expect(200);

    const plantAfterIdentify = await request(app.getHttpServer())
      .get(`/api/plants/${plantId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);

    expect(
      (plantAfterIdentify.body as { name: string; species: string | null })
        .name,
    ).toBe('Minha Planta Customizada');
    expect(
      (plantAfterIdentify.body as { name: string; species: string | null })
        .species,
    ).toBeNull();

    const correctedRes = await request(app.getHttpServer())
      .patch(`/api/plants/${plantId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Costela-de-adão da Sala',
        species: 'Monstera deliciosa',
      })
      .expect(200);

    expect(correctedRes.body).toMatchObject({
      name: 'Costela-de-adão da Sala',
      species: 'Monstera deliciosa',
    });

    const ownedCareRes = await request(app.getHttpServer())
      .get(`/api/plants/${plantId}/care-recommendations`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);

    expect(ownedCareRes.body).toMatchObject({
      source: 'catalog',
      matchLevel: 'SPECIES',
      watering: { intervalDays: 7 },
    });

    const queryCareRes = await request(app.getHttpServer())
      .get('/api/plants/care-recommendations')
      .query({ family: 'Cactaceae' })
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);

    expect(queryCareRes.body).toMatchObject({
      source: 'taxonomy_fallback',
      matchLevel: 'FAMILY',
      rainSensitive: true,
    });

    await request(app.getHttpServer())
      .get('/api/plants/care-recommendations')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(400);
  });
});
