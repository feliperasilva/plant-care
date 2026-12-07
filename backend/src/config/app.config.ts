export type NodeEnvironment = 'development' | 'test' | 'production';

export interface AppConfig {
  nodeEnv: NodeEnvironment;
  port: number;
  corsOrigins: string[] | boolean;
}

const DEFAULT_NODE_ENV: NodeEnvironment = 'development';
const DEFAULT_PORT = 3000;
const MIN_PORT = 1;
const MAX_PORT = 65535;
const VALID_ENVIRONMENTS: readonly NodeEnvironment[] = [
  'development',
  'test',
  'production',
];

function parseNodeEnvironment(rawEnv?: string): NodeEnvironment {
  if (!rawEnv) {
    return DEFAULT_NODE_ENV;
  }

  if (VALID_ENVIRONMENTS.includes(rawEnv as NodeEnvironment)) {
    return rawEnv as NodeEnvironment;
  }

  return DEFAULT_NODE_ENV;
}

function parsePort(rawPort?: string): number {
  if (!rawPort) {
    return DEFAULT_PORT;
  }

  const parsedPort = Number(rawPort);
  if (
    !Number.isInteger(parsedPort) ||
    parsedPort < MIN_PORT ||
    parsedPort > MAX_PORT
  ) {
    throw new Error(`Invalid PORT value: "${rawPort}"`);
  }

  return parsedPort;
}

function parseCorsOrigins(rawCors?: string): string[] | boolean {
  const trimmed = rawCors?.trim();
  if (!trimmed || trimmed === '*') {
    return true;
  }

  return trimmed
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
}

/**
 * Loads and validates core application environment configuration.
 */
export function loadAppConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  return {
    nodeEnv: parseNodeEnvironment(env.NODE_ENV),
    port: parsePort(env.PORT),
    corsOrigins: parseCorsOrigins(env.CORS_ORIGIN),
  };
}
