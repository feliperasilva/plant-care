export interface GeminiConfig {
  apiKey: string | null;
  model: string;
  baseUrl: string;
  timeoutMs: number;
  cacheTtlSeconds: number;
}

const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
const DEFAULT_GEMINI_BASE_URL =
  'https://generativelanguage.googleapis.com/v1beta';
const DEFAULT_GEMINI_TIMEOUT_MS = 10_000;
const DEFAULT_CARE_CACHE_TTL_SECONDS = 30 * 24 * 60 * 60; // 30 days

/**
 * Loads Gemini API configuration from environment variables for plant care advice.
 */
export function loadGeminiConfig(
  env: NodeJS.ProcessEnv = process.env,
): GeminiConfig {
  const rawTimeout = Number(env.GEMINI_TIMEOUT_MS);
  const timeoutMs =
    Number.isFinite(rawTimeout) && rawTimeout > 0
      ? rawTimeout
      : DEFAULT_GEMINI_TIMEOUT_MS;

  const rawCacheTtl = Number(env.PLANT_CARE_CACHE_TTL_SECONDS);
  const cacheTtlSeconds =
    Number.isFinite(rawCacheTtl) && rawCacheTtl > 0
      ? rawCacheTtl
      : DEFAULT_CARE_CACHE_TTL_SECONDS;

  return {
    apiKey: env.GEMINI_API_KEY?.trim() || null,
    model: env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL,
    baseUrl:
      env.GEMINI_BASE_URL?.trim().replace(/\/+$/, '') ||
      DEFAULT_GEMINI_BASE_URL,
    timeoutMs,
    cacheTtlSeconds,
  };
}
