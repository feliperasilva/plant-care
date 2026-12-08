export interface PlantNetConfig {
  apiKey: string | null;
  baseUrl: string;
  defaultProject: string;
  defaultLang: string;
  timeoutMs: number;
}

const DEFAULT_PLANTNET_BASE_URL = 'https://my-api.plantnet.org/v2';
const DEFAULT_PLANTNET_PROJECT = 'all';
const DEFAULT_PLANTNET_LANG = 'pt';
const DEFAULT_PLANTNET_TIMEOUT_MS = 10_000;

/**
 * Loads Pl@ntNet API v2 configuration from environment variables.
 */
export function loadPlantNetConfig(
  env: NodeJS.ProcessEnv = process.env,
): PlantNetConfig {
  const rawTimeout = Number(env.PLANTNET_TIMEOUT_MS);
  const timeoutMs =
    Number.isFinite(rawTimeout) && rawTimeout > 0
      ? rawTimeout
      : DEFAULT_PLANTNET_TIMEOUT_MS;

  return {
    apiKey: env.PLANTNET_API_KEY?.trim() || null,
    baseUrl:
      env.PLANTNET_BASE_URL?.trim().replace(/\/+$/, '') ||
      DEFAULT_PLANTNET_BASE_URL,
    defaultProject: env.PLANTNET_PROJECT?.trim() || DEFAULT_PLANTNET_PROJECT,
    defaultLang: env.PLANTNET_LANG?.trim() || DEFAULT_PLANTNET_LANG,
    timeoutMs,
  };
}
