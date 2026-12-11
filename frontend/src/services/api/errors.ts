import { isAxiosError } from 'axios';

export interface BackendErrorPayload {
  statusCode?: number;
  message?: string | string[];
  path?: string;
  timestamp?: string;
}

export class ApiError extends Error {
  readonly statusCode: number;
  readonly isNetworkError: boolean;

  constructor(message: string, statusCode = 0, isNetworkError = false) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.isNetworkError = isNetworkError;
  }
}

const DEFAULT_ERROR_MESSAGE = 'Não foi possível concluir a solicitação. Tente novamente.';
const NETWORK_ERROR_MESSAGE =
  'Não foi possível conectar ao servidor. Verifique sua conexão com a internet.';
const TIMEOUT_ERROR_MESSAGE = 'A conexão demorou mais que o esperado. Tente novamente.';

function formatBackendMessage(message: string | string[] | undefined): string | null {
  if (Array.isArray(message)) {
    const cleaned = message.map((item) => item.trim()).filter(Boolean);
    return cleaned.length > 0 ? cleaned.join('\n') : null;
  }

  if (typeof message === 'string' && message.trim().length > 0) {
    return message.trim();
  }

  return null;
}

/**
 * Converts unknown errors (including Axios errors) into a user-friendly ApiError.
 */
export function toApiError(error: unknown, fallbackMessage = DEFAULT_ERROR_MESSAGE): ApiError {
  if (error instanceof ApiError) {
    return error;
  }

  if (isAxiosError<BackendErrorPayload>(error)) {
    if (error.code === 'ECONNABORTED') {
      return new ApiError(TIMEOUT_ERROR_MESSAGE, 0, true);
    }

    if (!error.response) {
      return new ApiError(NETWORK_ERROR_MESSAGE, 0, true);
    }

    const statusCode = error.response.status;
    const serverMessage = formatBackendMessage(error.response.data?.message);
    return new ApiError(serverMessage ?? fallbackMessage, statusCode, false);
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return new ApiError(error.message);
  }

  return new ApiError(fallbackMessage);
}
