import { ServiceUnavailableException } from '@nestjs/common';
import { BrevoApiEmailSenderService } from './brevo-api-email-sender.service';

describe('BrevoApiEmailSenderService', () => {
  const originalEnv = process.env;
  const originalFetch = global.fetch;

  beforeEach(() => {
    process.env = {
      ...originalEnv,
      BREVO_API_KEY: 'xkeysib-test-key',
      SMTP_FROM: 'PlantCare <theinovalabs@gmail.com>',
      APP_BASE_URL: 'https://nginx-production-a88abef9.up.railway.app',
    };
  });

  afterEach(() => {
    process.env = originalEnv;
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('dispatches password reset email via Brevo HTTP API', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      status: 201,
    });
    global.fetch = fetchMock as unknown as typeof fetch;

    const service = new BrevoApiEmailSenderService();
    await service.sendPasswordResetEmail({
      to: 'user@example.com',
      token: 'reset-token-123',
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.brevo.com/v3/smtp/email');
    expect((init.headers as Record<string, string>)['api-key']).toBe(
      'xkeysib-test-key',
    );
    const parsedBody = JSON.parse(init.body as string) as {
      sender: { name?: string; email: string };
      to: Array<{ email: string }>;
      textContent: string;
    };
    expect(parsedBody.sender).toEqual({
      name: 'PlantCare',
      email: 'theinovalabs@gmail.com',
    });
    expect(parsedBody.to).toEqual([{ email: 'user@example.com' }]);
    expect(parsedBody.textContent).toContain('reset-token-123');
    expect(parsedBody.textContent).toContain(
      'https://nginx-production-a88abef9.up.railway.app/reset-password?token=reset-token-123',
    );
  });

  it('throws ServiceUnavailableException when Brevo API returns non-ok status', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 401,
    }) as unknown as typeof fetch;

    const service = new BrevoApiEmailSenderService();

    await expect(
      service.sendPasswordResetEmail({
        to: 'user@example.com',
        token: 'reset-token-123',
      }),
    ).rejects.toThrow(ServiceUnavailableException);
  });
});
