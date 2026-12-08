import 'dotenv/config';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { AllExceptionsFilter } from '../src/common/filters/all-exceptions.filter';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service';

describe('CareModule (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  const uniqueSuffix = Date.now();
  const ownerEmail = `care.owner.${uniqueSuffix}@example.com`;
  const otherEmail = `care.other.${uniqueSuffix}@example.com`;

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

  it('rejects unauthenticated access to /api/care/today', async () => {
    await request(app.getHttpServer()).get('/api/care/today').expect(401);
  });

  it('manages care logs, recurring schedules, today/overdue tasks, plant health, and ownership', async () => {
    const ownerRes = await request(app.getHttpServer())
      .post('/api/auth/register/client')
      .send({
        name: 'Care Owner',
        email: ownerEmail,
        password: 'Password123',
        confirmPassword: 'Password123',
      })
      .expect(201);

    const otherRes = await request(app.getHttpServer())
      .post('/api/auth/register/client')
      .send({
        name: 'Other Client',
        email: otherEmail,
        password: 'Password123',
        confirmPassword: 'Password123',
      })
      .expect(201);

    const ownerToken = (ownerRes.body as { accessToken: string }).accessToken;
    const otherToken = (otherRes.body as { accessToken: string }).accessToken;

    const plantRes = await request(app.getHttpServer())
      .post('/api/plants')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Costela-de-adão', environment: 'INDOOR' })
      .expect(201);

    const plantId = (plantRes.body as { id: string }).id;

    // 1. Record manual care log and list care history
    await request(app.getHttpServer())
      .post(`/api/plants/${plantId}/care-logs`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        type: 'WATERING',
        performedAt: '2026-12-06T12:00:00.000Z',
        notes: 'Rega inicial',
      })
      .expect(201);

    const logsRes = await request(app.getHttpServer())
      .get(`/api/plants/${plantId}/care-logs`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);

    expect((logsRes.body as { items: unknown[] }).items).toHaveLength(1);

    // 2. Create an overdue recurring schedule (3 days)
    const overdueAt = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
    const schedRes = await request(app.getHttpServer())
      .post(`/api/plants/${plantId}/care-schedules`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        type: 'WATERING',
        scheduledAt: overdueAt,
        recurrenceType: 'CUSTOM_DAYS',
        recurrenceIntervalDays: 3,
        notes: 'Regar a cada 3 dias',
      })
      .expect(201);

    const scheduleId = (schedRes.body as { schedule: { id: string } }).schedule
      .id;

    // Plant health filter NEEDS_CARE now finds this plant!
    const needsCareRes = await request(app.getHttpServer())
      .get('/api/plants?health=NEEDS_CARE')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);

    expect(
      (needsCareRes.body as { items: Array<{ id: string }> }).items,
    ).toEqual([
      expect.objectContaining({ id: plantId, healthStatus: 'NEEDS_CARE' }),
    ]);

    // 3. Today/overdue query includes the overdue item flagged as isOverdue: true
    const todayRes = await request(app.getHttpServer())
      .get('/api/care/today')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);

    expect(todayRes.body).toEqual(
      expect.objectContaining({
        items: [
          expect.objectContaining({
            id: scheduleId,
            plantId,
            isOverdue: true,
          }),
        ],
        summary: { total: 1, overdueCount: 1, todayCount: 0 },
      }),
    );

    // 4. Ownership isolation: other user cannot read/modify/complete owner's plant care
    await request(app.getHttpServer())
      .get(`/api/plants/${plantId}/care-logs`)
      .set('Authorization', `Bearer ${otherToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .post(`/api/care-schedules/${scheduleId}/complete`)
      .set('Authorization', `Bearer ${otherToken}`)
      .expect(403);

    // 5. Complete recurring schedule -> creates CareLog + next PENDING schedule + prevents duplicate completion
    const completeRes = await request(app.getHttpServer())
      .post(`/api/care-schedules/${scheduleId}/complete`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);

    const nextScheduleId = (
      completeRes.body as { nextSchedule: { id: string } }
    ).nextSchedule.id;
    expect(nextScheduleId).toBeTruthy();

    await request(app.getHttpServer())
      .post(`/api/care-schedules/${scheduleId}/complete`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(409);

    // Cancel and delete the generated next schedule
    await request(app.getHttpServer())
      .post(`/api/care-schedules/${nextScheduleId}/cancel`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .delete(`/api/care-schedules/${nextScheduleId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(204);
  });
});
