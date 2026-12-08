import 'dotenv/config';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AccountRole, AccountStatus } from '@prisma/client';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { AllExceptionsFilter } from '../src/common/filters/all-exceptions.filter';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service';
import { PASSWORD_HASHER_PORT } from '../src/modules/auth/contracts/password-hasher.port';
import type { PasswordHasherPort } from '../src/modules/auth/contracts/password-hasher.port';

describe('DiscoveryModule (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  const uniqueSuffix = Date.now();
  const clientEmail = `discovery.client.${uniqueSuffix}@example.com`;
  const otherClientEmail = `discovery.other.${uniqueSuffix}@example.com`;
  const floristOwnerEmail = `discovery.florist.${uniqueSuffix}@example.com`;
  const password = 'Password123';

  let clientToken: string;
  let otherClientToken: string;
  let floristAccountToken: string;

  let alphaFloristId: string;
  let betaFloristId: string;
  let draftFloristId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.init();

    prisma = app.get(PrismaService);
    const hasher = app.get<PasswordHasherPort>(PASSWORD_HASHER_PORT);
    const passwordHash = await hasher.hash(password);

    const registerAndLogin = async (email: string, name: string) => {
      await request(app.getHttpServer())
        .post('/api/auth/register/client')
        .send({
          name,
          email,
          password,
          confirmPassword: password,
        })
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

    clientToken = await registerAndLogin(clientEmail, 'Discovery Client');
    otherClientToken = await registerAndLogin(
      otherClientEmail,
      'Other Discovery Client',
    );

    const floristOwner = await prisma.account.create({
      data: {
        email: floristOwnerEmail,
        passwordHash,
        role: AccountRole.FLORIST,
        status: AccountStatus.ACTIVE,
        emailVerifiedAt: new Date(),
      },
    });

    const floristLoginRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: floristOwnerEmail, password })
      .expect(200);
    floristAccountToken = (floristLoginRes.body as { accessToken: string })
      .accessToken;

    const cnpjSuffix = String(uniqueSuffix).slice(-8).padStart(8, '0');

    const betaFlorist = await prisma.florist.create({
      data: {
        name: `Beta Botanica ${uniqueSuffix}`,
        cnpj: `10${cnpjSuffix}0001`,
        commercialPhone: '(21) 97777-6666',
        commercialEmail: `beta.${uniqueSuffix}@example.com`,
        zipCode: '22041001',
        state: 'RJ',
        city: 'Rio de Janeiro',
        neighborhood: 'Copacabana',
        street: 'Av. Atlântica',
        number: '500',
        registrationStep: 2,
        shortDescription: 'Suculentas e arranjos.',
      },
    });
    betaFloristId = betaFlorist.id;

    const alphaFlorist = await prisma.florist.create({
      data: {
        ownerAccountId: floristOwner.id,
        name: `Alpha Floricultura ${uniqueSuffix}`,
        cnpj: `20${cnpjSuffix}0002`,
        commercialPhone: '(11) 98888-7777',
        commercialEmail: `alpha.${uniqueSuffix}@example.com`,
        zipCode: '01310100',
        state: 'SP',
        city: 'São Paulo',
        neighborhood: 'Bela Vista',
        street: 'Av. Paulista',
        number: '1000',
        complement: 'Sala 3',
        ownerFullName: 'Proprietário Secreto',
        ownerPhone: '(11) 90000-0000',
        registrationStep: 2,
        coverImageUrl: 'https://cdn.example.com/alpha-cover.jpg',
        shortDescription: 'Flores frescas e plantas tropicais.',
        aboutText: 'Loja familiar desde 2015.',
        openingHours: 'Seg a Sáb: 09h às 18h',
        deliveryPickupInfo: 'Entrega na capital e retirada na loja.',
      },
    });
    alphaFloristId = alphaFlorist.id;

    await prisma.floristProduct.create({
      data: {
        floristId: alphaFloristId,
        name: 'Monstera Deliciosa',
        category: 'Folhagens',
        priceCents: 8900,
        imageUrl: 'https://cdn.example.com/monstera.jpg',
        isAvailable: true,
      },
    });

    const draftFlorist = await prisma.florist.create({
      data: {
        name: `Draft Rascunho ${uniqueSuffix}`,
        cnpj: `30${cnpjSuffix}0003`,
        commercialPhone: '(31) 96666-5555',
        commercialEmail: `draft.${uniqueSuffix}@example.com`,
        zipCode: '30140071',
        state: 'MG',
        city: 'Belo Horizonte',
        neighborhood: 'Savassi',
        street: 'Rua Pernambuco',
        number: '200',
        registrationStep: 1,
        draftTokenHash:
          '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
      },
    });
    draftFloristId = draftFlorist.id;
  }, 30000);

  afterAll(async () => {
    const floristIds = [alphaFloristId, betaFloristId, draftFloristId].filter(
      Boolean,
    );
    if (floristIds.length > 0) {
      await prisma.florist.deleteMany({
        where: { id: { in: floristIds } },
      });
    }
    await prisma.account.deleteMany({
      where: {
        email: { in: [clientEmail, otherClientEmail, floristOwnerEmail] },
      },
    });
    await app.close();
  });

  it('lists published florists alphabetically with search, pagination, and hides drafts', async () => {
    const listRes = await request(app.getHttpServer())
      .get('/api/florists')
      .query({ search: String(uniqueSuffix), page: 1, limit: 1 })
      .expect(200);

    const body = listRes.body as {
      items: Array<{ id: string; name: string }>;
      pagination: {
        total: number;
        totalPages: number;
        hasNextPage: boolean;
      };
    };

    expect(body.pagination.total).toBe(2);
    expect(body.pagination.totalPages).toBe(2);
    expect(body.pagination.hasNextPage).toBe(true);
    expect(body.items[0].id).toBe(alphaFloristId);

    const page2Res = await request(app.getHttpServer())
      .get('/api/florists')
      .query({ search: String(uniqueSuffix), page: 2, limit: 1 })
      .expect(200);

    const page2Body = page2Res.body as {
      items: Array<{ id: string }>;
      pagination: { hasNextPage: boolean };
    };
    expect(page2Body.items[0].id).toBe(betaFloristId);
    expect(page2Body.pagination.hasNextPage).toBe(false);

    await request(app.getHttpServer())
      .get(`/api/florists/${draftFloristId}`)
      .expect(404);
  });

  it('returns public profile without sensitive data and represents empty vs populated catalog', async () => {
    const alphaProfileRes = await request(app.getHttpServer())
      .get(`/api/florists/${alphaFloristId}`)
      .expect(200);

    const alphaProfile = alphaProfileRes.body as Record<string, unknown>;
    expect(alphaProfile.name).toBe(`Alpha Floricultura ${uniqueSuffix}`);
    expect(alphaProfile.whatsapp).toEqual({
      phone: '(11) 98888-7777',
      digits: '11988887777',
      waMeUrl: 'https://wa.me/5511988887777',
    });
    expect(
      (alphaProfile.address as { formattedAddress: string }).formattedAddress,
    ).toContain('Av. Paulista, 1000');
    expect((alphaProfile.catalog as { isEmpty: boolean }).isEmpty).toBe(false);
    expect(alphaProfile).not.toHaveProperty('ownerAccountId');
    expect(alphaProfile).not.toHaveProperty('ownerFullName');
    expect(alphaProfile).not.toHaveProperty('ownerPhone');
    expect(alphaProfile).not.toHaveProperty('draftTokenHash');
    expect(alphaProfile).not.toHaveProperty('cnpj');

    const betaCatalogRes = await request(app.getHttpServer())
      .get(`/api/florists/${betaFloristId}/products`)
      .expect(200);

    expect(betaCatalogRes.body).toMatchObject({
      floristId: betaFloristId,
      items: [],
      isEmpty: true,
      emptyMessage: 'Catalog has not been registered yet',
    });
  });

  it('enforces client authentication/role and prevents duplicate follows', async () => {
    await request(app.getHttpServer())
      .get('/api/florists/following')
      .expect(401);

    await request(app.getHttpServer())
      .post(`/api/florists/${alphaFloristId}/follow`)
      .expect(401);

    await request(app.getHttpServer())
      .post(`/api/florists/${alphaFloristId}/follow`)
      .set('Authorization', `Bearer ${floristAccountToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .post(`/api/florists/${alphaFloristId}/follow`)
      .set('Authorization', `Bearer ${clientToken}`)
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/florists/${alphaFloristId}/follow`)
      .set('Authorization', `Bearer ${clientToken}`)
      .expect(409);

    const myFollowingRes = await request(app.getHttpServer())
      .get('/api/florists/following')
      .set('Authorization', `Bearer ${clientToken}`)
      .expect(200);

    expect(
      (myFollowingRes.body as { items: Array<{ id: string }> }).items,
    ).toHaveLength(1);
    expect(
      (myFollowingRes.body as { items: Array<{ id: string }> }).items[0].id,
    ).toBe(alphaFloristId);

    const otherFollowingRes = await request(app.getHttpServer())
      .get('/api/florists/following')
      .set('Authorization', `Bearer ${otherClientToken}`)
      .expect(200);

    expect(otherFollowingRes.body).toMatchObject({
      items: [],
      isEmpty: true,
    });

    await request(app.getHttpServer())
      .delete(`/api/florists/${alphaFloristId}/follow`)
      .set('Authorization', `Bearer ${clientToken}`)
      .expect(200);

    const afterUnfollowRes = await request(app.getHttpServer())
      .get('/api/florists/following')
      .set('Authorization', `Bearer ${clientToken}`)
      .expect(200);

    expect(afterUnfollowRes.body).toMatchObject({
      items: [],
      isEmpty: true,
    });
  });
});
