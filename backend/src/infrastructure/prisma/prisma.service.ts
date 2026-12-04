import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '@prisma/client';
import { loadInfrastructureConfig } from '../../config/infrastructure.config';

const DEFAULT_MYSQL_PORT = 3306;

function buildMariaDbAdapter(databaseUrl: string): PrismaMariaDb {
  const parsed = new URL(databaseUrl);

  return new PrismaMariaDb({
    host: parsed.hostname,
    port: parsed.port ? Number(parsed.port) : DEFAULT_MYSQL_PORT,
    user: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password),
    database: parsed.pathname.replace(/^\//, ''),
    // Required by MySQL 8.4 caching_sha2_password over non-TLS connections
    allowPublicKeyRetrieval: true,
  });
}

/**
 * Manages the Prisma ORM database connection lifecycle for MySQL.
 */
@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor() {
    const { databaseUrl } = loadInfrastructureConfig();
    super({ adapter: buildMariaDbAdapter(databaseUrl) });
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
