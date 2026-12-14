import {
  create as createAxios,
  type AxiosError,
  type InternalAxiosRequestConfig,
} from 'axios';

import {
  clearTokens,
  getInMemoryTokens,
  loadPersistedTokens,
  saveTokens,
} from '../auth/tokenStorage';
import { getApiBaseUrl } from './config';

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

interface RefreshResponse {
  accessToken: string;
  refreshToken: string;
}

const AUTH_EXCLUDED_PATHS = ['/auth/login', '/auth/register/client', '/auth/refresh'];

let refreshPromise: Promise<string | null> | null = null;
let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export const apiClient = createAxios({
  baseURL: getApiBaseUrl(),
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

const refreshClient = createAxios({
  baseURL: getApiBaseUrl(),
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

async function refreshAccessToken(): Promise<string | null> {
  const tokens = getInMemoryTokens() ?? (await loadPersistedTokens());
  if (!tokens?.refreshToken) {
    return null;
  }

  try {
    const response = await refreshClient.post<RefreshResponse>('/auth/refresh', {
      refreshToken: tokens.refreshToken,
    });

    const nextTokens = {
      accessToken: response.data.accessToken,
      refreshToken: response.data.refreshToken,
    };
    await saveTokens(nextTokens);
    return nextTokens.accessToken;
  } catch {
    await clearTokens();
    unauthorizedHandler?.();
    return null;
  }
}

function getOrStartRefresh(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = refreshAccessToken().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

apiClient.interceptors.request.use(async (config) => {
  const tokens = getInMemoryTokens() ?? (await loadPersistedTokens());
  if (tokens?.accessToken) {
    config.headers.Authorization = `Bearer ${tokens.accessToken}`;
  }
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    config.headers.delete('Content-Type');
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;
    const status = error.response?.status;
    const requestUrl = originalRequest?.url ?? '';

    const isAuthExcluded = AUTH_EXCLUDED_PATHS.some((path) => requestUrl.includes(path));

    if (status === 401 && originalRequest && !originalRequest._retry && !isAuthExcluded) {
      originalRequest._retry = true;
      const newAccessToken = await getOrStartRefresh();

      if (newAccessToken) {
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return apiClient(originalRequest);
      }
    }

    return Promise.reject(error);
  },
);
