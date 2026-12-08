import 'dotenv/config';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { AllExceptionsFilter } from '../src/common/filters/all-exceptions.filter';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service';

async function fetchLatestMailpitToken(
  recipientEmail: string,
): Promise<string> {
  const listResponse = await fetch('http://localhost:8025/api/v1/messages');
  const listData = (await listResponse.json()) as {
    messages: Array<{ ID: string; To: Array<{ Address: string }> }>;
  };

  const target = listData.messages.find((msg) =>
    msg.To.some(
      (to) => to.Address.toLowerCase() === recipientEmail.toLowerCase(),
    ),
  );
  if (!target) {
    throw new Error(`No email found in Mailpit for ${recipientEmail}`);
  }

  const msgResponse = await fetch(
    `http://localhost:8025/api/v1/message/${target.ID}`,
  );
  const msgData = (await msgResponse.json()) as { Text: string };
  const match = /Or use token:\s*([a-f0-9]+)/i.exec(msgData.Text);
  if (!match) {
    throw new Error('Verification token not found in email body');
  }

  return match[1];
}

describe('AuthModule (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  const uniqueSuffix = Date.now();
  const clientEmail = `client.${uniqueSuffix}@example.com`;
  const floristEmail = `florist.${uniqueSuffix}@example.com`;
  const testCnpj = '11.222.333/0001-81';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.init();

    prisma = app.get(PrismaService);
    await prisma.florist.deleteMany({
      where: { cnpj: '11222333000181' },
    });
  });

  afterAll(async () => {
    await prisma.account.deleteMany({
      where: { email: { in: [clientEmail, floristEmail] } },
    });
    await prisma.florist.deleteMany({
      where: { cnpj: '11222333000181' },
    });
    await app.close();
  });

  it('rejects unauthenticated access to private profile routes', async () => {
    await request(app.getHttpServer()).get('/api/auth/me').expect(401);
  });

  it('registers client, enforces roles, rotates refresh token, and invalidates session on logout', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/register/client')
      .send({
        name: 'Maria',
        email: clientEmail,
        password: 'weak',
        confirmPassword: 'weak',
      })
      .expect(400);

    const registerRes = await request(app.getHttpServer())
      .post('/api/auth/register/client')
      .send({
        name: 'Maria Silva',
        email: clientEmail,
        password: 'Password123',
        confirmPassword: 'Password123',
      })
      .expect(201);

    const { accessToken, refreshToken } = registerRes.body as {
      accessToken: string;
      refreshToken: string;
    };

    await request(app.getHttpServer())
      .post('/api/auth/register/client')
      .send({
        name: 'Maria Silva',
        email: clientEmail,
        password: 'Password123',
        confirmPassword: 'Password123',
      })
      .expect(409);

    const profileRes = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(profileRes.body).toEqual(
      expect.objectContaining({
        email: clientEmail,
        role: 'CLIENT',
      }),
    );

    await request(app.getHttpServer())
      .get('/api/auth/client/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/auth/florist/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(403);

    const refreshRes = await request(app.getHttpServer())
      .post('/api/auth/refresh')
      .send({ refreshToken })
      .expect(200);

    const rotated = refreshRes.body as {
      accessToken: string;
      refreshToken: string;
    };

    await request(app.getHttpServer())
      .post('/api/auth/refresh')
      .send({ refreshToken })
      .expect(401);

    await request(app.getHttpServer())
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${rotated.accessToken}`)
      .send({ refreshToken: rotated.refreshToken })
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${rotated.accessToken}`)
      .expect(401);
  });

  it('completes 2-step florist registration, verifies email via SMTP, and blocks client route', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/florists/step-1')
      .send({
        name: 'Floricultura Inválida',
        cnpj: '11.222.333/0001-99',
        commercialPhone: '81999998888',
        commercialEmail: 'contato@verdevida.com.br',
        zipCode: '50010-000',
        state: 'PE',
        city: 'Recife',
        neighborhood: 'Boa Vista',
        street: 'Av. Conde da Boa Vista',
        number: '120',
      })
      .expect(400);

    const step1Res = await request(app.getHttpServer())
      .post('/api/auth/florists/step-1')
      .send({
        name: 'Floricultura Verde Vida',
        cnpj: testCnpj,
        commercialPhone: '(81) 99999-8888',
        commercialEmail: 'contato@verdevida.com.br',
        zipCode: '50010-000',
        state: 'PE',
        city: 'Recife',
        neighborhood: 'Boa Vista',
        street: 'Av. Conde da Boa Vista',
        number: '120',
        complement: 'Loja 2',
      })
      .expect(201);

    const {
      id: floristId,
      draftToken,
      registrationStatus,
    } = step1Res.body as {
      id: string;
      draftToken: string;
      registrationStatus: string;
    };
    expect(draftToken).toBeTruthy();
    expect(registrationStatus).toBe('INCOMPLETE');

    // Draft cannot be read or modified without valid X-Florist-Draft-Token
    await request(app.getHttpServer())
      .get(`/api/auth/florists/${floristId}`)
      .expect(401);

    await request(app.getHttpServer())
      .get(`/api/auth/florists/${floristId}`)
      .set('X-Florist-Draft-Token', 'invalid-draft-token')
      .expect(401);

    // Resume draft with valid X-Florist-Draft-Token
    const resumeRes = await request(app.getHttpServer())
      .get(`/api/auth/florists/${floristId}`)
      .set('X-Florist-Draft-Token', draftToken)
      .expect(200);

    expect(resumeRes.body).toEqual(
      expect.objectContaining({
        id: floristId,
        name: 'Floricultura Verde Vida',
        registrationStep: 1,
        registrationStatus: 'INCOMPLETE',
      }),
    );

    await request(app.getHttpServer())
      .put(`/api/auth/florists/${floristId}/step-1`)
      .set('X-Florist-Draft-Token', draftToken)
      .send({
        name: 'Floricultura Verde Vida Atualizada',
        cnpj: testCnpj,
        commercialPhone: '81999998888',
        commercialEmail: 'contato@verdevida.com.br',
        zipCode: '50010000',
        state: 'PE',
        city: 'Recife',
        neighborhood: 'Boa Vista',
        street: 'Av. Conde da Boa Vista',
        number: '125',
      })
      .expect(200);

    const step2Res = await request(app.getHttpServer())
      .post(`/api/auth/florists/${floristId}/step-2`)
      .set('X-Florist-Draft-Token', draftToken)
      .send({
        ownerFullName: 'João Pereira',
        ownerPhone: '81988887777',
        email: floristEmail,
        password: 'Florista123',
        confirmPassword: 'Florista123',
      })
      .expect(201);

    expect(step2Res.body).toEqual(
      expect.objectContaining({
        floristId,
        status: 'PENDING_EMAIL_VERIFICATION',
        registrationStep: 2,
        registrationStatus: 'COMPLETED',
        requiresEmailVerification: true,
      }),
    );

    // Completed registration cannot be resumed or re-submitted as draft
    await request(app.getHttpServer())
      .get(`/api/auth/florists/${floristId}`)
      .set('X-Florist-Draft-Token', draftToken)
      .expect(409);

    await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: floristEmail, password: 'Florista123' })
      .expect(403);

    const verificationToken = await fetchLatestMailpitToken(floristEmail);

    await request(app.getHttpServer())
      .post('/api/auth/email/verify')
      .send({ token: verificationToken })
      .expect(200);

    const loginRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: floristEmail, password: 'Florista123' })
      .expect(200);

    const { accessToken } = loginRes.body as { accessToken: string };

    await request(app.getHttpServer())
      .get('/api/auth/florist/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/auth/client/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(403);
  });

  it('returns generic response for password reset requests without revealing account existence', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/password/forgot')
      .send({ email: 'nonexistent.user@example.com' })
      .expect(200);

    expect(res.body).toEqual(
      expect.objectContaining({
        message: expect.stringContaining(
          'If an account with that email exists',
        ),
      }),
    );
  });
});
