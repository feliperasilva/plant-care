import 'dotenv/config';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { AllExceptionsFilter } from '../src/common/filters/all-exceptions.filter';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service';

describe('PlantsModule (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  const uniqueSuffix = Date.now();
  const ownerEmail = `plants.owner.${uniqueSuffix}@example.com`;
  const otherEmail = `plants.other.${uniqueSuffix}@example.com`;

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
      where: { email: { in: [ownerEmail, otherEmail] } },
    });
    await app.close();
  });

  it('rejects unauthenticated access to /plants', async () => {
    await request(app.getHttpServer()).get('/api/plants').expect(401);
  });

  it('supports CRUD, validation, pagination, search, filters, and ownership isolation', async () => {
    const ownerRes = await request(app.getHttpServer())
      .post('/api/auth/register/client')
      .send({
        name: 'Plant Owner',
        email: ownerEmail,
        password: 'Password123',
        confirmPassword: 'Password123',
      })
      .expect(201);

    const otherRes = await request(app.getHttpServer())
      .post('/api/auth/register/client')
      .send({
        name: 'Other User',
        email: otherEmail,
        password: 'Password123',
        confirmPassword: 'Password123',
      })
      .expect(201);

    const ownerToken = (ownerRes.body as { accessToken: string }).accessToken;
    const otherToken = (otherRes.body as { accessToken: string }).accessToken;

    // Validation failures
    await request(app.getHttpServer())
      .post('/api/plants')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: '', environment: 'INDOOR' })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/plants')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Samambaia', environment: 'INVALID_ENV' })
      .expect(400);

    // Create 3 plants for owner (ignoring any arbitrary ownerAccountId)
    const plant1Res = await request(app.getHttpServer())
      .post('/api/plants')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        ownerAccountId: '00000000-0000-0000-0000-000000000000',
        name: 'Costela-de-adão',
        photoUrl: 'https://cdn.plantcare.local/plants/monstera.jpg',
        location: 'Sala de estar',
        environment: 'INDOOR',
        notes: 'Luz indireta',
      })
      .expect(201);

    const plant1Id = (plant1Res.body as { id: string }).id;

    await request(app.getHttpServer())
      .post('/api/plants')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Jiboia', environment: 'INDOOR' })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/plants')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Alecrim', environment: 'OUTDOOR' })
      .expect(201);

    // Pagination (page 1 & page 2)
    const page1Res = await request(app.getHttpServer())
      .get('/api/plants?page=1&limit=2')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);

    expect(page1Res.body).toEqual(
      expect.objectContaining({
        items: expect.arrayContaining([expect.any(Object)]),
        meta: { page: 1, limit: 2, total: 3, totalPages: 2 },
      }),
    );

    const page2Res = await request(app.getHttpServer())
      .get('/api/plants?page=2&limit=2')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);

    expect((page2Res.body as { items: unknown[] }).items).toHaveLength(1);

    // Search by name
    const searchRes = await request(app.getHttpServer())
      .get('/api/plants?search=Costela')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);

    expect(
      (searchRes.body as { items: Array<{ name: string }> }).items,
    ).toEqual([expect.objectContaining({ name: 'Costela-de-adão' })]);

    // Health filters
    const needsCareRes = await request(app.getHttpServer())
      .get('/api/plants?health=NEEDS_CARE')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);

    expect((needsCareRes.body as { items: unknown[] }).items).toHaveLength(0);

    // Ownership isolation: other user cannot view, edit, or delete
    await request(app.getHttpServer())
      .get(`/api/plants/${plant1Id}`)
      .set('Authorization', `Bearer ${otherToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .patch(`/api/plants/${plant1Id}`)
      .set('Authorization', `Bearer ${otherToken}`)
      .send({ name: 'Hacked' })
      .expect(403);

    await request(app.getHttpServer())
      .delete(`/api/plants/${plant1Id}`)
      .set('Authorization', `Bearer ${otherToken}`)
      .expect(403);

    // Owner edits plant and clears optional photoUrl, location, and notes
    const updateRes = await request(app.getHttpServer())
      .patch(`/api/plants/${plant1Id}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Costela-de-adão Grande',
        photoUrl: null,
        location: null,
        notes: null,
        environment: 'BOTH',
      })
      .expect(200);

    expect(updateRes.body).toEqual(
      expect.objectContaining({
        id: plant1Id,
        name: 'Costela-de-adão Grande',
        photoUrl: null,
        location: null,
        notes: null,
        environment: 'BOTH',
      }),
    );

    // Owner deletes plant
    await request(app.getHttpServer())
      .delete(`/api/plants/${plant1Id}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(204);

    await request(app.getHttpServer())
      .get(`/api/plants/${plant1Id}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(404);
  });
});
