import { apiClient } from '../api/client';
import { toApiError } from '../api/errors';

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
  plantId: string
): Promise<CareScheduleDto[]> {
  try {
    const response = await apiClient.get<CareScheduleDto[] | PaginatedCareSchedulesResponse>(
      `/plants/${plantId}/care-schedules`,
      { params: { status: 'PENDING' } }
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

export async function createPlantCareSchedule(
  plantId: string,
  payload: CreateCareSchedulePayload
): Promise<CareScheduleDto> {
  try {
    const response = await apiClient.post<CareScheduleDto>(
      `/plants/${plantId}/care-schedules`,
      payload
    );
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível criar o lembrete. Tente novamente.');
  }
}

export async function deleteCareSchedule(scheduleId: string): Promise<void> {
  try {
    await apiClient.delete(`/care-schedules/${scheduleId}`);
  } catch (error) {
    throw toApiError(error, 'Não foi possível remover o lembrete. Tente novamente.');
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

export async function deletePlant(plantId: string): Promise<void> {
  try {
    await apiClient.delete(`/plants/${plantId}`);
  } catch (error) {
    throw toApiError(error, 'Não foi possível excluir a planta. Tente novamente.');
  }
}
