import {
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { GoogleTokenVerifierService } from './google-token-verifier.service';

describe('GoogleTokenVerifierService', () => {
  const originalEnv = process.env;
  let service: GoogleTokenVerifierService;

  beforeEach(() => {
    process.env = {
      ...originalEnv,
      GOOGLE_WEB_CLIENT_ID: 'web-client-id.apps.googleusercontent.com',
    };
    service = new GoogleTokenVerifierService();
  });

  afterEach(() => {
    process.env = originalEnv;
    jest.restoreAllMocks();
  });

  it('throws ServiceUnavailableException when GOOGLE_WEB_CLIENT_ID is not configured', async () => {
    delete process.env.GOOGLE_WEB_CLIENT_ID;

    await expect(service.verifyIdToken('any-token')).rejects.toThrow(
      ServiceUnavailableException,
    );
  });

  it('returns normalized verified Google user when token is valid', async () => {
    const client = (
      service as unknown as {
        oauthClient: { verifyIdToken: jest.Mock };
      }
    ).oauthClient;
    client.verifyIdToken = jest.fn().mockResolvedValue({
      getPayload: () => ({
        sub: 'google-sub-123',
        email: 'User@Example.com',
        email_verified: true,
        name: 'Maria Silva',
        picture: 'https://lh3.googleusercontent.com/avatar.jpg',
      }),
    });

    const user = await service.verifyIdToken('valid-token');

    expect(client.verifyIdToken).toHaveBeenCalledWith({
      idToken: 'valid-token',
      audience: 'web-client-id.apps.googleusercontent.com',
    });
    expect(user).toEqual({
      sub: 'google-sub-123',
      email: 'user@example.com',
      name: 'Maria Silva',
      picture: 'https://lh3.googleusercontent.com/avatar.jpg',
    });
  });

  it('throws UnauthorizedException when token verification fails or email is not verified', async () => {
    const client = (
      service as unknown as {
        oauthClient: { verifyIdToken: jest.Mock };
      }
    ).oauthClient;

    client.verifyIdToken = jest
      .fn()
      .mockRejectedValueOnce(new Error('Invalid'));
    await expect(service.verifyIdToken('bad-token')).rejects.toThrow(
      UnauthorizedException,
    );

    client.verifyIdToken = jest.fn().mockResolvedValueOnce({
      getPayload: () => ({
        sub: 'google-sub-123',
        email: 'unverified@example.com',
        email_verified: false,
      }),
    });
    await expect(service.verifyIdToken('unverified-token')).rejects.toThrow(
      UnauthorizedException,
    );
  });
});
