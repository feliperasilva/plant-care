import {
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { OAuth2Client } from 'google-auth-library';
import { loadAuthConfig } from '../../../config/auth.config';
import type {
  GoogleTokenVerifierPort,
  VerifiedGoogleUser,
} from '../contracts/google-token-verifier.port';

/**
 * Verifies Google Sign-In ID tokens cryptographically using Google's official OAuth2Client.
 */
@Injectable()
export class GoogleTokenVerifierService implements GoogleTokenVerifierPort {
  private readonly oauthClient = new OAuth2Client();

  async verifyIdToken(idToken: string): Promise<VerifiedGoogleUser> {
    const { googleWebClientId } = loadAuthConfig();
    if (!googleWebClientId) {
      throw new ServiceUnavailableException(
        'Google authentication is not configured',
      );
    }

    let payload;
    try {
      const ticket = await this.oauthClient.verifyIdToken({
        idToken,
        audience: googleWebClientId,
      });
      payload = ticket.getPayload();
    } catch {
      throw new UnauthorizedException('Invalid Google ID token');
    }

    if (
      !payload ||
      !payload.sub ||
      !payload.email ||
      payload.email_verified !== true
    ) {
      throw new UnauthorizedException(
        'Google account email must be verified to sign in',
      );
    }

    const fallbackName = payload.email.split('@')[0] || 'PlantCare User';
    return {
      sub: payload.sub,
      email: payload.email.trim().toLowerCase(),
      name: payload.name?.trim() || fallbackName,
      picture: payload.picture?.trim() || null,
    };
  }
}
