import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import {
  CACHE_PORT,
  type CachePort,
} from '../../../common/contracts/cache.port';
import { loadGeminiConfig } from '../../../config/gemini.config';
import type {
  PlantCareAdvisorPort,
  PlantCareRecommendation,
  PlantCareRecommendationRequest,
} from '../contracts/plant-care-advisor.port';
import {
  buildGenericCareRecommendation,
  findFamilyCareProfile,
  findSpeciesOrGenusCareProfile,
  normalizeTaxonName,
} from '../data/curated-plant-care.catalog';
import { GeminiPlantCareAdvisorService } from './gemini-plant-care-advisor.service';

const CARE_CACHE_PREFIX = 'plant-care:advice:v1:';

/**
 * Resolves plant care recommendations using a resilient cascade:
 * 1. Curated local catalog (species/genus)
 * 2. Redis cache
 * 3. Gemini API structured advice (cached on success)
 * 4. Botanical family fallback
 * 5. Safe generic care recommendation
 */
@Injectable()
export class CompositePlantCareAdvisorService implements PlantCareAdvisorPort {
  private readonly logger = new Logger(CompositePlantCareAdvisorService.name);

  constructor(
    private readonly geminiAdvisor: GeminiPlantCareAdvisorService,
    @Optional()
    @Inject(CACHE_PORT)
    private readonly cache?: CachePort,
  ) {}

  async recommend(
    request: PlantCareRecommendationRequest,
  ): Promise<PlantCareRecommendation> {
    const catalogMatch = findSpeciesOrGenusCareProfile(request);
    if (catalogMatch) {
      return catalogMatch;
    }

    const cacheKey = this.buildCacheKey(request);
    if (cacheKey && this.cache) {
      const cached = await this.safeCacheGet(cacheKey);
      if (cached) {
        return {
          ...cached,
          source: 'cache',
        };
      }
    }

    const geminiMatch = await this.geminiAdvisor.recommend(request);
    if (geminiMatch) {
      if (cacheKey && this.cache) {
        await this.safeCacheSet(
          cacheKey,
          geminiMatch,
          loadGeminiConfig().cacheTtlSeconds,
        );
      }
      return geminiMatch;
    }

    const familyMatch = findFamilyCareProfile(request);
    if (familyMatch) {
      return familyMatch;
    }

    return buildGenericCareRecommendation();
  }

  private buildCacheKey(request: PlantCareRecommendationRequest): string | null {
    const target =
      normalizeTaxonName(request.scientificName) ??
      normalizeTaxonName(request.popularName);
    if (!target) {
      return null;
    }
    const lang = (request.lang?.trim() || 'pt').toLowerCase();
    return `${CARE_CACHE_PREFIX}${lang}:${target}`;
  }

  private async safeCacheGet(
    key: string,
  ): Promise<PlantCareRecommendation | null> {
    try {
      return (await this.cache?.get<PlantCareRecommendation>(key)) ?? null;
    } catch {
      this.logger.warn('Failed to read plant care recommendation from cache');
      return null;
    }
  }

  private async safeCacheSet(
    key: string,
    value: PlantCareRecommendation,
    ttlSeconds: number,
  ): Promise<void> {
    try {
      await this.cache?.set(key, value, ttlSeconds);
    } catch {
      this.logger.warn('Failed to store plant care recommendation in cache');
    }
  }
}
