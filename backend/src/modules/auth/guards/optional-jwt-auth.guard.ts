import { ExecutionContext, Injectable } from '@nestjs/common';
import { RequestWithUser } from '../decorators/current-user.decorator';
import { JwtAuthGuard } from './jwt-auth.guard';

/**
 * Populates request.user when a valid Bearer JWT is sent, without blocking anonymous requests.
 */
@Injectable()
export class OptionalJwtAuthGuard extends JwtAuthGuard {
  override async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    if (!request.headers.authorization) {
      return true;
    }

    try {
      return await super.canActivate(context);
    } catch {
      request.user = undefined;
      return true;
    }
  }
}
