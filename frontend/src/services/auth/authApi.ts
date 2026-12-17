import { apiClient } from '../api/client';
import { toApiError } from '../api/errors';

export interface AuthTokensResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
}

export interface AuthProfileResponse {
  accountId: string;
  email: string;
  role: 'CLIENT' | 'FLORIST';
  status: string;
  emailVerifiedAt: string | null;
  clientProfile: {
    id: string;
    name: string;
    avatarUrl: string | null;
  } | null;
  florist: {
    id: string;
    name: string;
  } | null;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterClientPayload {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export async function loginRequest(payload: LoginPayload): Promise<AuthTokensResponse> {
  try {
    const response = await apiClient.post<AuthTokensResponse>('/auth/login', payload);
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível entrar. Verifique seu e-mail e senha.');
  }
}

export async function registerClientRequest(
  payload: RegisterClientPayload,
): Promise<AuthTokensResponse> {
  try {
    const response = await apiClient.post<AuthTokensResponse>('/auth/register/client', payload);
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível criar sua conta. Tente novamente.');
  }
}

export async function googleLoginRequest(idToken: string): Promise<AuthTokensResponse> {
  try {
    const response = await apiClient.post<AuthTokensResponse>('/auth/google', { idToken });
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível entrar com o Google. Tente novamente.');
  }
}

export async function getProfileRequest(): Promise<AuthProfileResponse> {
  try {
    const response = await apiClient.get<AuthProfileResponse>('/auth/me');
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível carregar seu perfil.');
  }
}

export async function logoutRequest(refreshToken?: string): Promise<void> {
  try {
    await apiClient.post('/auth/logout', refreshToken ? { refreshToken } : {});
  } catch {
    // Best-effort logout on server; local tokens are cleared regardless.
  }
}

export interface ResetPasswordPayload {
  token: string;
  newPassword: string;
  confirmNewPassword: string;
}

export async function forgotPasswordRequest(email: string): Promise<void> {
  try {
    await apiClient.post('/auth/password/forgot', { email });
  } catch (error) {
    throw toApiError(
      error,
      'Não foi possível solicitar a recuperação de senha. Tente novamente.',
    );
  }
}

export async function resetPasswordRequest(payload: ResetPasswordPayload): Promise<void> {
  try {
    await apiClient.post('/auth/password/reset', payload);
  } catch (error) {
    throw toApiError(
      error,
      'Não foi possível redefinir sua senha. Verifique o código e tente novamente.',
    );
  }
}
