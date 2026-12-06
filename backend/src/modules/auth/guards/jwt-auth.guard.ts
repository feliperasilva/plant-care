import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AccountRole, AccountStatus } from '@prisma/client';
import {
  CACHE_PORT,
  type CachePort,
} from '../../../common/contracts/cache.port';
import { loadAuthConfig } from '../../../config/auth.config';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import { AuthenticatedUser } from '../contracts/auth-user.interface';
import { RequestWithUser } from '../decorators/current-user.decorator';

export interface AccessTokenPayload {
  sub: string;
  role: AccountRole;
  jti: string;
}

export const REVOKED_JTI_CACHE_PREFIX = 'auth:revoked:jti:';

/**
 * Authenticates requests via Bearer JWT and validates account state on the server.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
    @Inject(CACHE_PORT) private readonly cache: CachePort,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const token = this.extractBearerToken(request.headers.authorization);
    if (!token) {
      throw new UnauthorizedException(
        'Missing or invalid Authorization header',
      );
    }

    const payload = await this.verifyToken(token);
    const isRevoked = await this.cache.get<boolean>(
      `${REVOKED_JTI_CACHE_PREFIX}${payload.jti}`,
    );
    if (isRevoked) {
      throw new UnauthorizedException('Session has been invalidated');
    }

    const account = await this.prisma.account.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, role: true, status: true },
    });

    if (!account) {
      throw new UnauthorizedException('Account not found');
    }

    if (account.status !== AccountStatus.ACTIVE) {
      throw new ForbiddenException('Account is not active');
    }

    const authenticatedUser: AuthenticatedUser = {
      accountId: account.id,
      email: account.email,
      role: account.role,
      status: account.status,
      tokenId: payload.jti,
    };

    request.user = authenticatedUser;
    return true;
  }

  private extractBearerToken(authorizationHeader?: string): string | null {
    if (!authorizationHeader) {
      return null;
    }

    const [scheme, token] = authorizationHeader.split(' ');
    if (scheme !== 'Bearer' || !token) {
      return null;
    }

    return token;
  }

  private async verifyToken(token: string): Promise<AccessTokenPayload> {
    try {
      const { jwtAccessSecret } = loadAuthConfig();
      const payload = await this.jwtService.verifyAsync<AccessTokenPayload>(
        token,
        { secret: jwtAccessSecret },
      );

      if (!payload.sub || !payload.jti) {
        throw new UnauthorizedException('Invalid access token payload');
      }

      return payload;
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }

      throw new UnauthorizedException('Invalid or expired access token');
    }
  }
}
