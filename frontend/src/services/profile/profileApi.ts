import { apiClient } from '../api/client';
import { toApiError } from '../api/errors';

export type TemperatureUnit = 'CELSIUS' | 'FAHRENHEIT';

export interface ProfilePreferencesDto {
  notificationsEnabled: boolean;
  locationEnabled: boolean;
  temperatureUnit: TemperatureUnit;
}

export interface ProfileDetailsDto {
  accountId: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  preferences: ProfilePreferencesDto;
}

export interface UpdateProfilePayload {
  name?: string;
  email?: string;
  avatarUrl?: string | null;
}

export interface UpdatePreferencesPayload {
  notificationsEnabled?: boolean;
  locationEnabled?: boolean;
  temperatureUnit?: TemperatureUnit;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
  confirmNewPassword: string;
}

export async function getProfileDetails(): Promise<ProfileDetailsDto> {
  try {
    const response = await apiClient.get<ProfileDetailsDto>('/profile');
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível carregar os dados do perfil.');
  }
}

export async function updateProfile(payload: UpdateProfilePayload): Promise<ProfileDetailsDto> {
  try {
    const response = await apiClient.patch<ProfileDetailsDto>('/profile', payload);
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível atualizar o perfil. Tente novamente.');
  }
}

export async function updateProfilePreferences(
  payload: UpdatePreferencesPayload
): Promise<ProfilePreferencesDto> {
  try {
    const response = await apiClient.patch<ProfilePreferencesDto>(
      '/profile/preferences',
      payload
    );
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível atualizar as preferências.');
  }
}

export interface FollowedFloristDto {
  id: string;
  name: string;
  coverImageUrl: string | null;
  shortDescription: string | null;
  location: {
    city: string;
    state: string;
    summary: string;
  };
  isFollowing: boolean;
}

export interface FollowedFloristsResponse {
  items: FollowedFloristDto[];
  isEmpty: boolean;
  emptyMessage: string | null;
}

export async function getFollowedFlorists(): Promise<FollowedFloristsResponse> {
  try {
    const response = await apiClient.get<FollowedFloristsResponse>('/florists/following', {
      params: { page: 1, limit: 20 },
    });
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível carregar as floriculturas seguidas.');
  }
}

export async function requestAccountDeletion(): Promise<void> {
  try {
    await apiClient.post('/profile/deletion-request');
  } catch (error) {
    throw toApiError(error, 'Não foi possível solicitar a exclusão da conta.');
  }
}

export async function changePassword(payload: ChangePasswordPayload): Promise<void> {
  try {
    await apiClient.patch('/profile/password', payload);
  } catch (error) {
    throw toApiError(error, 'Não foi possível alterar a senha. Verifique os dados informados.');
  }
}
