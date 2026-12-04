export interface InfrastructureConfig {
  databaseUrl: string;
  redisUrl: string;
}

const DEFAULT_DATABASE_URL =
  'mysql://plantcare:plantcare_dev_password@localhost:3306/plant_care';
const DEFAULT_REDIS_URL = 'redis://localhost:6379';

function parseUrlConfig(
  rawValue: string | undefined,
  envName: string,
  fallback: string,
): string {
  const value = rawValue?.trim();
  if (!value) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error(`Missing required environment variable: ${envName}`);
    }

    return fallback;
  }

  return value;
}

/**
 * Loads MySQL (Prisma) and Redis connection settings.
 */
export function loadInfrastructureConfig(
  env: NodeJS.ProcessEnv = process.env,
): InfrastructureConfig {
  return {
    databaseUrl: parseUrlConfig(
      env.DATABASE_URL,
      'DATABASE_URL',
      DEFAULT_DATABASE_URL,
    ),
    redisUrl: parseUrlConfig(env.REDIS_URL, 'REDIS_URL', DEFAULT_REDIS_URL),
  };
}
