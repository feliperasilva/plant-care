import { AccountRole, AccountStatus } from '@prisma/client';

export interface AuthenticatedUser {
  accountId: string;
  email: string;
  role: AccountRole;
  status: AccountStatus;
  tokenId: string;
}
