export interface MailConfig {
  host: string;
  port: number;
  secure: boolean;
  user?: string;
  pass?: string;
  from: string;
  appBaseUrl: string;
}

const DEFAULT_SMTP_HOST = 'localhost';
const DEFAULT_SMTP_PORT = 1025;
const DEFAULT_SMTP_FROM = 'PlantCare <no-reply@plantcare.local>';
const DEFAULT_APP_BASE_URL = 'http://localhost:3000';

/**
 * Loads SMTP transport configuration (Mailpit in local dev, real SMTP in prod).
 */
export function loadMailConfig(
  env: NodeJS.ProcessEnv = process.env,
): MailConfig {
  const port = env.SMTP_PORT ? Number(env.SMTP_PORT) : DEFAULT_SMTP_PORT;

  return {
    host: env.SMTP_HOST?.trim() || DEFAULT_SMTP_HOST,
    port: Number.isInteger(port) && port > 0 ? port : DEFAULT_SMTP_PORT,
    secure: env.SMTP_SECURE === 'true',
    user: env.SMTP_USER?.trim() || undefined,
    pass: env.SMTP_PASS?.trim() || undefined,
    from: env.SMTP_FROM?.trim() || DEFAULT_SMTP_FROM,
    appBaseUrl: env.APP_BASE_URL?.trim() || DEFAULT_APP_BASE_URL,
  };
}
