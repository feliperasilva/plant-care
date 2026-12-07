import 'dotenv/config';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { existsSync } from 'node:fs';
import path from 'node:path';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { AllExceptionsFilter } from '../src/common/filters/all-exceptions.filter';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service';

describe('EvolutionModule (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  const uniqueSuffix = Date.now();
  const ownerEmail = `evo.owner.${uniqueSuffix}@example.com`;
  const otherEmail = `evo.other.${uniqueSuffix}@example.com`;

  const validPngBuffer = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
  ]);
  const validJpgBuffer = Buffer.from([
    0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
  ]);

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

  it('rejects unauthenticated access', async () => {
    await request(app.getHttpServer())
      .get('/api/plants/00000000-0000-0000-0000-000000000000/evolution-entries')
      .expect(401);
  });

  it('validates image uploads, lists chronologically, updates photo, and requires confirmation to delete', async () => {
    const ownerRes = await request(app.getHttpServer())
      .post('/api/auth/register/client')
      .send({
        name: 'Evolution Owner',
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

    const plantRes = await request(app.getHttpServer())
      .post('/api/plants')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Jiboia', environment: 'INDOOR' })
      .expect(201);

    const plantId = (plantRes.body as { id: string }).id;

    // Reject unsupported file format
    await request(app.getHttpServer())
      .post(`/api/plants/${plantId}/evolution-entries`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .field('description', 'Arquivo inválido')
      .field('entryDate', '2026-12-07T10:00:00.000Z')
      .attach('photo', Buffer.from('plain text'), {
        filename: 'note.txt',
        contentType: 'text/plain',
      })
      .expect(400);

    // Create entry 1 (older, without photo)
    await request(app.getHttpServer())
      .post(`/api/plants/${plantId}/evolution-entries`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .field('description', 'Primeira observação')
      .field('entryDate', '2026-12-05T10:00:00.000Z')
      .expect(201);

    // Create entry 2 (newer, with valid PNG)
    const entry2Res = await request(app.getHttpServer())
      .post(`/api/plants/${plantId}/evolution-entries`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .field('description', 'Nova folha brotou')
      .field('entryDate', '2026-12-07T10:00:00.000Z')
      .attach('photo', validPngBuffer, {
        filename: 'leaf.png',
        contentType: 'image/png',
      })
      .expect(201);

    const entry2 = entry2Res.body as { id: string; photoUrl: string };
    expect(entry2.photoUrl).toMatch(/^\/uploads\/evolution\/.+\.png$/);

    const uploadsDir = path.resolve(process.env.UPLOADS_DIR || './uploads');
    const pngDiskPath = path.join(
      uploadsDir,
      entry2.photoUrl.replace('/uploads/', ''),
    );
    expect(existsSync(pngDiskPath)).toBe(true);

    // List chronologically (newest first by default)
    const listRes = await request(app.getHttpServer())
      .get(`/api/plants/${plantId}/evolution-entries`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);

    const items = (listRes.body as { items: Array<{ id: string }> }).items;
    expect(items).toHaveLength(2);
    expect(items[0].id).toBe(entry2.id);

    // Ownership check: other user blocked
    await request(app.getHttpServer())
      .get(`/api/evolution-entries/${entry2.id}`)
      .set('Authorization', `Bearer ${otherToken}`)
      .expect(403);

    // Update entry 2 replacing PNG with JPG -> removes old PNG file
    const updatedRes = await request(app.getHttpServer())
      .patch(`/api/evolution-entries/${entry2.id}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .field('description', 'Folha aberta')
      .attach('photo', validJpgBuffer, {
        filename: 'leaf.jpg',
        contentType: 'image/jpeg',
      })
      .expect(200);

    const updatedPhotoUrl = (updatedRes.body as { photoUrl: string }).photoUrl;
    expect(updatedPhotoUrl).toMatch(/^\/uploads\/evolution\/.+\.jpg$/);
    expect(existsSync(pngDiskPath)).toBe(false);

    const jpgDiskPath = path.join(
      uploadsDir,
      updatedPhotoUrl.replace('/uploads/', ''),
    );
    expect(existsSync(jpgDiskPath)).toBe(true);

    // Delete requires confirm=true
    await request(app.getHttpServer())
      .delete(`/api/evolution-entries/${entry2.id}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(400);

    // Delete with confirm=true removes entry and associated JPG file
    await request(app.getHttpServer())
      .delete(`/api/evolution-entries/${entry2.id}?confirm=true`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(204);

    expect(existsSync(jpgDiskPath)).toBe(false);
  });
});
