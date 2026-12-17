export interface MailConfig {
  host: string;
  port: number;
  secure: boolean;
  user?: string;
  pass?: string;
  from: string;
  appBaseUrl: string;
  brevoApiKey?: string;
  brevoApiUrl: string;
  timeoutMs: number;
}

const DEFAULT_SMTP_HOST = 'localhost';
const DEFAULT_SMTP_PORT = 1025;
const DEFAULT_SMTP_FROM = 'PlantCare <no-reply@plantcare.local>';
const DEFAULT_APP_BASE_URL = 'http://localhost:3000';
const DEFAULT_BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';
const DEFAULT_MAIL_TIMEOUT_MS = 10_000;

/**
 * Loads mail transport configuration (Brevo HTTP API, SMTP, or Mailpit in local dev).
 */
export function loadMailConfig(
  env: NodeJS.ProcessEnv = process.env,
): MailConfig {
  const port = env.SMTP_PORT ? Number(env.SMTP_PORT) : DEFAULT_SMTP_PORT;
  const rawTimeout = Number(env.MAIL_TIMEOUT_MS);
  const timeoutMs =
    Number.isFinite(rawTimeout) && rawTimeout > 0
      ? rawTimeout
      : DEFAULT_MAIL_TIMEOUT_MS;

  return {
    host: env.SMTP_HOST?.trim() || DEFAULT_SMTP_HOST,
    port: Number.isInteger(port) && port > 0 ? port : DEFAULT_SMTP_PORT,
    secure: env.SMTP_SECURE === 'true',
    user: env.SMTP_USER?.trim() || undefined,
    pass: env.SMTP_PASS?.trim() || undefined,
    from: env.SMTP_FROM?.trim() || DEFAULT_SMTP_FROM,
    appBaseUrl: env.APP_BASE_URL?.trim() || DEFAULT_APP_BASE_URL,
    brevoApiKey: env.BREVO_API_KEY?.trim() || undefined,
    brevoApiUrl: env.BREVO_API_URL?.trim() || DEFAULT_BREVO_API_URL,
    timeoutMs,
  };
}
