import type { PlantEnvironment } from '@prisma/client';

export const PLANT_CARE_ADVISOR_PORT = Symbol('PLANT_CARE_ADVISOR_PORT');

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

export interface PlantCareRecommendationRequest {
  scientificName?: string | null;
  popularName?: string | null;
  genus?: string | null;
  family?: string | null;
  lang?: string;
}

export interface PlantCareRecommendation {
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

export interface PlantCareAdvisorPort {
  recommend(
    request: PlantCareRecommendationRequest,
  ): Promise<PlantCareRecommendation>;
}
