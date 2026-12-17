import { Platform } from 'react-native';

import { apiClient } from '../api/client';
import { getApiBaseUrl } from '../api/config';
import { ApiError, toApiError } from '../api/errors';

export type PlantEnvironment = 'INDOOR' | 'OUTDOOR' | 'BOTH';
export type PlantHealthStatus = 'HEALTHY' | 'NEEDS_CARE';
export type PlantHealthFilter = 'ALL' | PlantHealthStatus;

export interface CreatePlantPayload {
  name: string;
  species?: string | null;
  photoUrl?: string | null;
  location?: string | null;
  environment: PlantEnvironment;
  notes?: string | null;
}

export interface PlantDto {
  id: string;
  ownerAccountId?: string;
  name: string;
  species: string | null;
  photoUrl: string | null;
  location: string | null;
  environment: PlantEnvironment;
  notes: string | null;
  healthStatus?: PlantHealthStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ListPlantsParams {
  page?: number;
  limit?: number;
  search?: string;
  health?: PlantHealthFilter;
}

export interface PaginatedPlantsResponse {
  items: PlantDto[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export async function listPlants(
  params: ListPlantsParams = {}
): Promise<PaginatedPlantsResponse> {
  try {
    const response = await apiClient.get<PaginatedPlantsResponse>('/plants', {
      params: {
        page: params.page ?? 1,
        limit: params.limit ?? 20,
        ...(params.search?.trim() ? { search: params.search.trim() } : {}),
        ...(params.health ? { health: params.health } : {}),
      },
    });
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível carregar suas plantas. Tente novamente.');
  }
}

export type CareLogType = 'WATERING' | 'FERTILIZING' | 'PRUNING' | 'OTHER';
export type CareScheduleStatus = 'PENDING' | 'COMPLETED' | 'CANCELLED';

export interface CareLogDto {
  id: string;
  plantId: string;
  type: CareLogType;
  performedAt: string;
  notes: string | null;
}

export interface PaginatedCareLogsResponse {
  items: CareLogDto[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface CareScheduleDto {
  id: string;
  plantId: string;
  type: CareLogType;
  scheduledAt: string;
  recurrenceType: string;
  recurrenceIntervalDays?: number | null;
  status: CareScheduleStatus;
  notes: string | null;
  createdAt?: string;
}

export interface PaginatedCareSchedulesResponse {
  items: CareScheduleDto[];
}

export async function getPlant(plantId: string): Promise<PlantDto> {
  try {
    const response = await apiClient.get<PlantDto>(`/plants/${plantId}`);
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível carregar os detalhes da planta.');
  }
}

export async function listPlantCareLogs(
  plantId: string,
  limit = 10
): Promise<PaginatedCareLogsResponse> {
  try {
    const response = await apiClient.get<PaginatedCareLogsResponse>(
      `/plants/${plantId}/care-logs`,
      { params: { page: 1, limit } }
    );
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível carregar o histórico de cuidados.');
  }
}

export async function listPlantCareSchedules(
  plantId: string,
  status: CareScheduleStatus | 'ALL' = 'PENDING'
): Promise<CareScheduleDto[]> {
  try {
    const response = await apiClient.get<CareScheduleDto[] | PaginatedCareSchedulesResponse>(
      `/plants/${plantId}/care-schedules`,
      { params: status === 'ALL' ? undefined : { status } }
    );
    if (Array.isArray(response.data)) {
      return response.data;
    }
    return Array.isArray(response.data?.items) ? response.data.items : [];
  } catch (error) {
    throw toApiError(error, 'Não foi possível carregar os próximos cuidados.');
  }
}

export type CareRecurrenceType = 'NONE' | 'DAILY' | 'WEEKLY' | 'CUSTOM_DAYS';

export interface CreateCareSchedulePayload {
  type: CareLogType;
  scheduledAt: string;
  recurrenceType: CareRecurrenceType;
  recurrenceIntervalDays?: number | null;
  notes?: string | null;
}

type CreateCareScheduleResponse =
  | CareScheduleDto
  | { schedule: CareScheduleDto; notification?: unknown };

export async function createPlantCareSchedule(
  plantId: string,
  payload: CreateCareSchedulePayload
): Promise<CareScheduleDto> {
  try {
    const response = await apiClient.post<CreateCareScheduleResponse>(
      `/plants/${plantId}/care-schedules`,
      payload
    );
    const data = response.data;
    return 'schedule' in data && data.schedule ? data.schedule : (data as CareScheduleDto);
  } catch (error) {
    throw toApiError(error, 'Não foi possível criar o lembrete. Tente novamente.');
  }
}

export type UpdateCareSchedulePayload = Partial<CreateCareSchedulePayload>;

export async function updateCareSchedule(
  scheduleId: string,
  payload: UpdateCareSchedulePayload
): Promise<CareScheduleDto> {
  try {
    const response = await apiClient.patch<CareScheduleDto>(
      `/care-schedules/${scheduleId}`,
      payload
    );
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível atualizar o lembrete. Tente novamente.');
  }
}

export async function deleteCareSchedule(scheduleId: string): Promise<void> {
  try {
    await apiClient.delete(`/care-schedules/${scheduleId}`);
  } catch (error) {
    throw toApiError(error, 'Não foi possível remover o lembrete. Tente novamente.');
  }
}

export interface CompleteCareScheduleResponse {
  completedSchedule: CareScheduleDto;
  careLog: CareLogDto;
  nextSchedule: CareScheduleDto | null;
}

export async function completeCareSchedule(
  scheduleId: string
): Promise<CompleteCareScheduleResponse> {
  try {
    const response = await apiClient.post<CompleteCareScheduleResponse>(
      `/care-schedules/${scheduleId}/complete`
    );
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível concluir o cuidado agendado.');
  }
}

export async function createPlantCareLog(
  plantId: string,
  payload: { type: CareLogType; performedAt: string; notes?: string | null }
): Promise<CareLogDto> {
  try {
    const response = await apiClient.post<CareLogDto>(`/plants/${plantId}/care-logs`, payload);
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível registrar o cuidado.');
  }
}

export type UpdatePlantPayload = Partial<CreatePlantPayload>;

export async function createPlant(payload: CreatePlantPayload): Promise<PlantDto> {
  try {
    const response = await apiClient.post<PlantDto>('/plants', payload);
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível cadastrar a planta. Tente novamente.');
  }
}

export async function updatePlant(
  plantId: string,
  payload: UpdatePlantPayload
): Promise<PlantDto> {
  try {
    const response = await apiClient.patch<PlantDto>(`/plants/${plantId}`, payload);
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível atualizar a planta. Tente novamente.');
  }
}

export type PlantOrgan = 'auto' | 'leaf' | 'flower' | 'fruit' | 'bark';

export interface PlantIdentificationCandidateDto {
  popularName: string | null;
  commonNames: string[];
  scientificName: string | null;
  scientificNameWithAuthor: string | null;
  family: string | null;
  genus: string | null;
  score: number | null;
}

export type CareRecommendationSource =
  | 'catalog'
  | 'cache'
  | 'gemini'
  | 'taxonomy_fallback'
  | 'generic';

export type CareMatchLevel = 'SPECIES' | 'GENUS' | 'FAMILY' | 'GENERIC';

export type PlantLightLevel =
  | 'FULL_SUN'
  | 'PARTIAL_SHADE'
  | 'INDIRECT_BRIGHT'
  | 'LOW_LIGHT';

export interface PlantCareRecommendationDto {
  source: CareRecommendationSource;
  matchLevel: CareMatchLevel;
  watering: {
    intervalDays: number;
    summary: string;
  };
  light: {
    level: PlantLightLevel;
    summary: string;
  };
  recommendedEnvironment: PlantEnvironment;
  fertilizing: {
    intervalDays: number | null;
    summary: string;
  };
  pruning: {
    summary: string;
  };
  rainSensitive: boolean;
  warnings: string[];
  summary: string;
}

export interface PlantIdentificationResultDto {
  provider: 'plantnet';
  identified: boolean;
  popularName: string | null;
  commonNames: string[];
  scientificName: string | null;
  scientificNameWithAuthor: string | null;
  family: string | null;
  genus: string | null;
  score: number | null;
  careGuidance: string | null;
  alternatives: PlantIdentificationCandidateDto[];
}

function inferImageUploadMeta(photoUri: string): { mimeType: string; fileName: string } {
  const dataUrlMatch = /^data:(image\/[a-zA-Z0-9.+-]+);base64,/i.exec(photoUri);
  if (dataUrlMatch) {
    const mimeType = dataUrlMatch[1].toLowerCase();
    const ext =
      mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg';
    return { mimeType, fileName: `plant-photo.${ext}` };
  }

  const lower = photoUri.toLowerCase().split('?')[0];
  if (lower.endsWith('.png')) {
    return { mimeType: 'image/png', fileName: 'plant-photo.png' };
  }
  if (lower.endsWith('.webp')) {
    return { mimeType: 'image/webp', fileName: 'plant-photo.webp' };
  }
  return { mimeType: 'image/jpeg', fileName: 'plant-photo.jpg' };
}

export async function identifyPlantFromPhoto(params: {
  photoUri: string;
  plantId?: string | null;
  organ?: PlantOrgan;
  lang?: string;
}): Promise<PlantIdentificationResultDto> {
  try {
    const formData = new FormData();
    const { mimeType, fileName } = inferImageUploadMeta(params.photoUri);

    if (Platform.OS === 'web') {
      const response = await fetch(params.photoUri);
      const blob = await response.blob();
      formData.append('photo', blob, fileName);
    } else {
      formData.append('photo', {
        uri: params.photoUri,
        name: fileName,
        type: mimeType,
      } as unknown as Blob);
    }

    formData.append('organ', params.organ ?? 'auto');
    if (params.lang) {
      formData.append('lang', params.lang);
    }

    const endpoint = params.plantId ? `/plants/${params.plantId}/identify` : '/plants/identify';
    const response = await apiClient.post<PlantIdentificationResultDto>(endpoint, formData, {
      timeout: 30000,
      transformRequest: (data: unknown) => data,
    });
    return response.data;
  } catch (error) {
    const apiError = toApiError(
      error,
      'Não foi possível identificar a planta pela foto. Verifique sua conexão e tente novamente.'
    );
    if (apiError.statusCode === 503) {
      throw new ApiError(
        'O serviço de identificação por IA não está configurado ou está indisponível no momento.',
        503,
        false
      );
    }
    throw apiError;
  }
}

export async function getPlantCareRecommendations(
  plantId: string,
  lang?: string
): Promise<PlantCareRecommendationDto> {
  try {
    const response = await apiClient.get<PlantCareRecommendationDto>(
      `/plants/${plantId}/care-recommendations`,
      {
        params: lang ? { lang } : undefined,
      }
    );
    return response.data;
  } catch (error) {
    throw toApiError(
      error,
      'Não foi possível carregar as recomendações de cuidado desta planta.'
    );
  }
}

export interface EvolutionEntryDto {
  id: string;
  plantId: string;
  description: string;
  entryDate: string;
  photoUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedEvolutionEntriesResponse {
  items: EvolutionEntryDto[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    order: 'desc' | 'asc';
  };
}

export function resolvePlantAssetUrl(photoUrl: string | null | undefined): string | null {
  if (!photoUrl) {
    return null;
  }
  const trimmed = photoUrl.trim();
  if (!trimmed) {
    return null;
  }
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('file:')
  ) {
    return trimmed;
  }

  const origin = getApiBaseUrl().replace(/\/api\/?$/, '');
  const normalizedPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${origin}${normalizedPath}`;
}

export async function listPlantEvolutionEntries(
  plantId: string,
  params: { page?: number; limit?: number; order?: 'desc' | 'asc' } = {}
): Promise<PaginatedEvolutionEntriesResponse> {
  try {
    const response = await apiClient.get<PaginatedEvolutionEntriesResponse>(
      `/plants/${plantId}/evolution-entries`,
      {
        params: {
          page: params.page ?? 1,
          limit: params.limit ?? 20,
          order: params.order ?? 'desc',
        },
      }
    );
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível carregar o diário de evolução.');
  }
}

export async function createPlantEvolutionEntry(
  plantId: string,
  payload: {
    description: string;
    entryDate: string;
    photoUri?: string | null;
  }
): Promise<EvolutionEntryDto> {
  try {
    const formData = new FormData();
    formData.append('description', payload.description.trim());
    formData.append('entryDate', payload.entryDate);

    if (payload.photoUri) {
      const { mimeType, fileName } = inferImageUploadMeta(payload.photoUri);
      if (Platform.OS === 'web') {
        const response = await fetch(payload.photoUri);
        const blob = await response.blob();
        formData.append('photo', blob, fileName);
      } else {
        formData.append('photo', {
          uri: payload.photoUri,
          name: fileName,
          type: mimeType,
        } as unknown as Blob);
      }
    }

    const response = await apiClient.post<EvolutionEntryDto>(
      `/plants/${plantId}/evolution-entries`,
      formData,
      {
        timeout: 30000,
        transformRequest: (data: unknown) => data,
      }
    );
    return response.data;
  } catch (error) {
    throw toApiError(
      error,
      'Não foi possível salvar o registro de evolução. Tente novamente.'
    );
  }
}

export async function getPlantEvolutionEntry(entryId: string): Promise<EvolutionEntryDto> {
  try {
    const response = await apiClient.get<EvolutionEntryDto>(`/evolution-entries/${entryId}`);
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível carregar o registro de evolução.');
  }
}

export async function updatePlantEvolutionEntry(
  entryId: string,
  payload: {
    description?: string;
    entryDate?: string;
    photoUri?: string | null;
    removePhoto?: boolean;
  }
): Promise<EvolutionEntryDto> {
  try {
    const formData = new FormData();
    if (payload.description !== undefined) {
      formData.append('description', payload.description.trim());
    }
    if (payload.entryDate !== undefined) {
      formData.append('entryDate', payload.entryDate);
    }
    if (payload.removePhoto) {
      formData.append('removePhoto', 'true');
    }
    if (payload.photoUri) {
      const { mimeType, fileName } = inferImageUploadMeta(payload.photoUri);
      if (Platform.OS === 'web') {
        const response = await fetch(payload.photoUri);
        const blob = await response.blob();
        formData.append('photo', blob, fileName);
      } else {
        formData.append('photo', {
          uri: payload.photoUri,
          name: fileName,
          type: mimeType,
        } as unknown as Blob);
      }
    }

    const response = await apiClient.patch<EvolutionEntryDto>(
      `/evolution-entries/${entryId}`,
      formData,
      {
        timeout: 30000,
        transformRequest: (data: unknown) => data,
      }
    );
    return response.data;
  } catch (error) {
    throw toApiError(
      error,
      'Não foi possível atualizar o registro de evolução. Tente novamente.'
    );
  }
}

export async function deletePlantEvolutionEntry(entryId: string): Promise<void> {
  try {
    await apiClient.delete(`/evolution-entries/${entryId}`, {
      params: { confirm: 'true' },
    });
  } catch (error) {
    throw toApiError(
      error,
      'Não foi possível excluir o registro de evolução. Tente novamente.'
    );
  }
}

export async function deletePlant(plantId: string): Promise<void> {
  try {
    await apiClient.delete(`/plants/${plantId}`);
  } catch (error) {
    throw toApiError(error, 'Não foi possível excluir a planta. Tente novamente.');
  }
}
