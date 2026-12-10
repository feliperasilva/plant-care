export interface AuthConfig {
  jwtAccessSecret: string;
  jwtAccessExpiresInSeconds: number;
  refreshTokenTtlDays: number;
  emailVerificationTtlHours: number;
  passwordResetTtlMinutes: number;
  googleWebClientId: string | null;
}

const DEV_JWT_SECRET_FALLBACK =
  'dev_only_jwt_access_secret_change_in_production_32chars';
const DEFAULT_ACCESS_EXPIRES_SECONDS = 15 * 60;
const DEFAULT_REFRESH_TTL_DAYS = 7;
const DEFAULT_EMAIL_VERIFICATION_TTL_HOURS = 24;
const DEFAULT_PASSWORD_RESET_TTL_MINUTES = 30;

function parseDurationToSeconds(rawValue?: string): number {
  const value = rawValue?.trim();
  if (!value) {
    return DEFAULT_ACCESS_EXPIRES_SECONDS;
  }

  const numeric = Number(value);
  if (Number.isInteger(numeric) && numeric > 0) {
    return numeric;
  }

  const match = /^(\d+)([smhd])$/.exec(value);
  if (!match) {
    throw new Error(`Invalid JWT_ACCESS_EXPIRES_IN value: "${value}"`);
  }

  const amount = Number(match[1]);
  const unit = match[2];
  const multipliers: Record<string, number> = {
    s: 1,
    m: 60,
    h: 3600,
    d: 86400,
  };

  return amount * multipliers[unit];
}

function parsePositiveInt(
  rawValue: string | undefined,
  fallback: number,
): number {
  if (!rawValue) {
    return fallback;
  }

  const parsed = Number(rawValue);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return fallback;
  }

  return parsed;
}

/**
 * Loads JWT and session token configuration.
 */
export function loadAuthConfig(
  env: NodeJS.ProcessEnv = process.env,
): AuthConfig {
  const rawSecret = env.JWT_ACCESS_SECRET?.trim();
  if (!rawSecret && env.NODE_ENV === 'production') {
    throw new Error('Missing required environment variable: JWT_ACCESS_SECRET');
  }

  return {
    jwtAccessSecret: rawSecret || DEV_JWT_SECRET_FALLBACK,
    jwtAccessExpiresInSeconds: parseDurationToSeconds(
      env.JWT_ACCESS_EXPIRES_IN,
    ),
    refreshTokenTtlDays: parsePositiveInt(
      env.REFRESH_TOKEN_TTL_DAYS,
      DEFAULT_REFRESH_TTL_DAYS,
    ),
    emailVerificationTtlHours: DEFAULT_EMAIL_VERIFICATION_TTL_HOURS,
    passwordResetTtlMinutes: DEFAULT_PASSWORD_RESET_TTL_MINUTES,
    googleWebClientId: env.GOOGLE_WEB_CLIENT_ID?.trim() || null,
  };
}
