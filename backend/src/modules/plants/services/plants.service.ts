import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Plant, PlantEnvironment, Prisma } from '@prisma/client';
import {
  CACHE_PORT,
  type CachePort,
} from '../../../common/contracts/cache.port';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import type { UploadedImageFile } from '../../../infrastructure/storage/image-upload.validator';
import { assertResourceOwnership } from '../../auth/guards/roles.guard';
import {
  PLANT_CARE_ADVISOR_PORT,
  type PlantCareAdvisorPort,
  type PlantCareRecommendation,
} from '../contracts/plant-care-advisor.port';
import {
  PLANT_HEALTH_EVALUATOR_PORT,
  type PlantHealthEvaluatorPort,
  PlantHealthStatus,
} from '../contracts/plant-health-evaluator.port';
import {
  PLANT_IDENTIFIER_PORT,
  type PlantIdentificationResult,
  type PlantIdentifierPort,
} from '../contracts/plant-identifier.port';
import {
  type CareRecommendationQuery,
  CreatePlantInput,
  IdentifyPlantInput,
  ListPlantsQuery,
  UpdatePlantInput,
} from '../validators/plants.schemas';

const LIST_CACHE_TTL_SECONDS = 60;
const VERSION_CACHE_TTL_SECONDS = 24 * 60 * 60;
const PLANT_CACHE_VERSION_PREFIX = 'plants:list:version:';
const PLANT_CACHE_LIST_PREFIX = 'plants:list:';

export interface PlantResponse {
  id: string;
  ownerAccountId: string;
  name: string;
  species: string | null;
  photoUrl: string | null;
  location: string | null;
  environment: PlantEnvironment;
  notes: string | null;
  healthStatus: PlantHealthStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface PaginatedPlantsResponse {
  items: PlantResponse[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

/**
 * Manages client plant registration, listing, filtering, editing, and deletion.
 */
@Injectable()
export class PlantsService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(CACHE_PORT) private readonly cache: CachePort,
    @Inject(PLANT_HEALTH_EVALUATOR_PORT)
    private readonly healthEvaluator: PlantHealthEvaluatorPort,
    @Optional()
    @Inject(PLANT_IDENTIFIER_PORT)
    private readonly plantIdentifier?: PlantIdentifierPort,
    @Optional()
    @Inject(PLANT_CARE_ADVISOR_PORT)
    private readonly careAdvisor?: PlantCareAdvisorPort,
  ) {}

  async create(
    ownerAccountId: string,
    input: CreatePlantInput,
  ): Promise<PlantResponse> {
    const plant = await this.prisma.plant.create({
      data: {
        ownerAccountId,
        name: input.name,
        species: input.species ?? null,
        photoUrl: input.photoUrl ?? null,
        location: input.location ?? null,
        environment: input.environment,
        notes: input.notes ?? null,
      },
    });

    await this.invalidateOwnerCache(ownerAccountId);

    const healthMap = await this.healthEvaluator.evaluateMany([plant.id]);
    return this.toPlantResponse(plant, healthMap[plant.id] ?? 'HEALTHY');
  }

  async findAll(
    ownerAccountId: string,
    query: ListPlantsQuery,
  ): Promise<PaginatedPlantsResponse> {
    const cacheKey = await this.buildListCacheKey(ownerAccountId, query);
    const cached = await this.cache.get<PaginatedPlantsResponse>(cacheKey);
    if (cached) {
      return cached;
    }

    const where: Prisma.PlantWhereInput = {
      ownerAccountId,
      ...(query.search ? { name: { contains: query.search } } : {}),
    };

    const result =
      query.health === 'ALL'
        ? await this.findAllUnfiltered(where, query)
        : await this.findAllFilteredByHealth(where, query);

    await this.cache.set(cacheKey, result, LIST_CACHE_TTL_SECONDS);
    return result;
  }

  async findOne(
    ownerAccountId: string,
    plantId: string,
  ): Promise<PlantResponse> {
    const plant = await this.findOwnedPlantOrThrow(ownerAccountId, plantId);
    const healthMap = await this.healthEvaluator.evaluateMany([plant.id]);

    return this.toPlantResponse(plant, healthMap[plant.id] ?? 'HEALTHY');
  }

  async countByOwner(ownerAccountId: string): Promise<number> {
    return this.prisma.plant.count({
      where: { ownerAccountId },
    });
  }

  async identifyPlantFromImage(
    file?: UploadedImageFile,
    input?: IdentifyPlantInput,
  ): Promise<PlantIdentificationResult> {
    if (!file) {
      throw new BadRequestException('Plant photo file is required');
    }
    if (!this.plantIdentifier) {
      throw new ServiceUnavailableException(
        'Plant identification service is not configured',
      );
    }

    const result = await this.plantIdentifier.identify({
      image: file,
      organ: input?.organ ?? 'auto',
      lang: input?.lang,
    });

    if (!result.identified || !this.careAdvisor) {
      return result;
    }

    const careRecommendation = await this.careAdvisor.recommend({
      scientificName: result.scientificName,
      popularName: result.popularName ?? result.commonNames[0] ?? null,
      genus: result.genus,
      family: result.family,
      lang: input?.lang,
    });

    return {
      ...result,
      careGuidance: careRecommendation.summary,
      careRecommendation,
    };
  }

  async getCareRecommendation(
    query: CareRecommendationQuery,
  ): Promise<PlantCareRecommendation> {
    if (!this.careAdvisor) {
      throw new ServiceUnavailableException(
        'Plant care recommendation service is not configured',
      );
    }

    return this.careAdvisor.recommend({
      scientificName: query.species,
      popularName: query.popularName,
      genus: query.genus,
      family: query.family,
      lang: query.lang,
    });
  }

  async getOwnedPlantCareRecommendation(
    ownerAccountId: string,
    plantId: string,
    lang?: string,
  ): Promise<PlantCareRecommendation> {
    if (!this.careAdvisor) {
      throw new ServiceUnavailableException(
        'Plant care recommendation service is not configured',
      );
    }

    const plant = await this.findOwnedPlantOrThrow(ownerAccountId, plantId);
    return this.careAdvisor.recommend({
      scientificName: plant.species,
      popularName: plant.name,
      lang,
    });
  }

  async identifyOwnedPlantFromImage(
    ownerAccountId: string,
    plantId: string,
    file?: UploadedImageFile,
    input?: IdentifyPlantInput,
  ): Promise<PlantIdentificationResult> {
    await this.findOwnedPlantOrThrow(ownerAccountId, plantId);
    return this.identifyPlantFromImage(file, input);
  }

  async update(
    ownerAccountId: string,
    plantId: string,
    input: UpdatePlantInput,
  ): Promise<PlantResponse> {
    await this.findOwnedPlantOrThrow(ownerAccountId, plantId);

    const updated = await this.prisma.plant.update({
      where: { id: plantId },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.species !== undefined ? { species: input.species } : {}),
        ...(input.photoUrl !== undefined ? { photoUrl: input.photoUrl } : {}),
        ...(input.location !== undefined ? { location: input.location } : {}),
        ...(input.environment !== undefined
          ? { environment: input.environment }
          : {}),
        ...(input.notes !== undefined ? { notes: input.notes } : {}),
      },
    });

    await this.invalidateOwnerCache(ownerAccountId);

    const healthMap = await this.healthEvaluator.evaluateMany([updated.id]);
    return this.toPlantResponse(updated, healthMap[updated.id] ?? 'HEALTHY');
  }

  async remove(ownerAccountId: string, plantId: string): Promise<void> {
    await this.findOwnedPlantOrThrow(ownerAccountId, plantId);

    await this.prisma.plant.delete({
      where: { id: plantId },
    });

    await this.invalidateOwnerCache(ownerAccountId);
  }

  private async findAllUnfiltered(
    where: Prisma.PlantWhereInput,
    query: ListPlantsQuery,
  ): Promise<PaginatedPlantsResponse> {
    const skip = (query.page - 1) * query.limit;
    const [total, plants] = await Promise.all([
      this.prisma.plant.count({ where }),
      this.prisma.plant.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: query.limit,
      }),
    ]);

    const healthMap = await this.healthEvaluator.evaluateMany(
      plants.map((plant) => plant.id),
    );

    return {
      items: plants.map((plant) =>
        this.toPlantResponse(plant, healthMap[plant.id] ?? 'HEALTHY'),
      ),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: total === 0 ? 0 : Math.ceil(total / query.limit),
      },
    };
  }

  private async findAllFilteredByHealth(
    where: Prisma.PlantWhereInput,
    query: ListPlantsQuery,
  ): Promise<PaginatedPlantsResponse> {
    const plants = await this.prisma.plant.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    const healthMap = await this.healthEvaluator.evaluateMany(
      plants.map((plant) => plant.id),
    );

    const filtered = plants
      .map((plant) =>
        this.toPlantResponse(plant, healthMap[plant.id] ?? 'HEALTHY'),
      )
      .filter((plant) => plant.healthStatus === query.health);

    const total = filtered.length;
    const skip = (query.page - 1) * query.limit;

    return {
      items: filtered.slice(skip, skip + query.limit),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: total === 0 ? 0 : Math.ceil(total / query.limit),
      },
    };
  }

  private async findOwnedPlantOrThrow(
    ownerAccountId: string,
    plantId: string,
  ): Promise<Plant> {
    const plant = await this.prisma.plant.findUnique({
      where: { id: plantId },
    });

    if (!plant) {
      throw new NotFoundException('Plant not found');
    }

    assertResourceOwnership(ownerAccountId, plant.ownerAccountId);
    return plant;
  }

  private toPlantResponse(
    plant: Plant,
    healthStatus: PlantHealthStatus,
  ): PlantResponse {
    return {
      id: plant.id,
      ownerAccountId: plant.ownerAccountId,
      name: plant.name,
      species: plant.species,
      photoUrl: plant.photoUrl,
      location: plant.location,
      environment: plant.environment,
      notes: plant.notes,
      healthStatus,
      createdAt: plant.createdAt,
      updatedAt: plant.updatedAt,
    };
  }

  private async buildListCacheKey(
    ownerAccountId: string,
    query: ListPlantsQuery,
  ): Promise<string> {
    const version =
      (await this.cache.get<number>(
        `${PLANT_CACHE_VERSION_PREFIX}${ownerAccountId}`,
      )) ?? 1;
    const normalizedSearch = (query.search ?? '').toLowerCase();

    return `${PLANT_CACHE_LIST_PREFIX}${ownerAccountId}:v${version}:p${query.page}:l${query.limit}:s${normalizedSearch}:h${query.health}`;
  }

  async invalidateOwnerCache(ownerAccountId: string): Promise<void> {
    const versionKey = `${PLANT_CACHE_VERSION_PREFIX}${ownerAccountId}`;
    const currentVersion = (await this.cache.get<number>(versionKey)) ?? 1;
    await this.cache.set(
      versionKey,
      currentVersion + 1,
      VERSION_CACHE_TTL_SECONDS,
    );
  }
}
