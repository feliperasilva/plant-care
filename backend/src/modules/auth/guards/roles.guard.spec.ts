import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AccountRole, AccountStatus } from '@prisma/client';
import { assertResourceOwnership, RolesGuard } from './roles.guard';

describe('RolesGuard & assertResourceOwnership', () => {
  const createContext = (role?: AccountRole): ExecutionContext =>
    ({
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => ({
          user: role
            ? {
                accountId: 'acc-1',
                email: 'user@example.com',
                role,
                status: AccountStatus.ACTIVE,
                tokenId: 'jti-1',
              }
            : undefined,
        }),
      }),
    }) as unknown as ExecutionContext;

  it('allows access when user has required role', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue([AccountRole.FLORIST]),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(guard.canActivate(createContext(AccountRole.FLORIST))).toBe(true);
  });

  it('throws ForbiddenException when user role does not match', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue([AccountRole.FLORIST]),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(() => guard.canActivate(createContext(AccountRole.CLIENT))).toThrow(
      ForbiddenException,
    );
  });

  it('enforces resource ownership on the server', () => {
    expect(() => assertResourceOwnership('acc-1', 'acc-1')).not.toThrow();
    expect(() => assertResourceOwnership('acc-1', 'acc-2')).toThrow(
      ForbiddenException,
    );
    expect(() => assertResourceOwnership('acc-1', null)).toThrow(
      ForbiddenException,
    );
  });
});
