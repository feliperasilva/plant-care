import type { CachePort } from '../../../common/contracts/cache.port';
import type { PlantCareRecommendation } from '../contracts/plant-care-advisor.port';
import { CompositePlantCareAdvisorService } from './composite-plant-care-advisor.service';
import type { GeminiPlantCareAdvisorService } from './gemini-plant-care-advisor.service';

describe('CompositePlantCareAdvisorService', () => {
  const createMocks = () => {
    const cacheGet = jest.fn().mockResolvedValue(null);
    const cacheSet = jest.fn().mockResolvedValue(undefined);
    const cache: CachePort = {
      get: cacheGet,
      set: cacheSet,
      delete: jest.fn().mockResolvedValue(undefined),
    };

    const geminiRecommend = jest.fn().mockResolvedValue(null);
    const geminiAdvisor = {
      recommend: geminiRecommend,
    } as unknown as GeminiPlantCareAdvisorService;

    const service = new CompositePlantCareAdvisorService(geminiAdvisor, cache);
    return { cacheGet, cacheSet, geminiRecommend, service };
  };

  it('returns curated catalog match without calling cache or Gemini', async () => {
    const { cacheGet, geminiRecommend, service } = createMocks();

    const result = await service.recommend({
      scientificName: 'Monstera deliciosa Liebm.',
      family: 'Araceae',
      genus: 'Monstera',
    });

    expect(result.source).toBe('catalog');
    expect(result.matchLevel).toBe('SPECIES');
    expect(result.watering.intervalDays).toBe(7);
    expect(cacheGet).not.toHaveBeenCalled();
    expect(geminiRecommend).not.toHaveBeenCalled();
  });

  it('returns cached Gemini recommendation when present in Redis', async () => {
    const { cacheGet, geminiRecommend, service } = createMocks();
    const cachedRecommendation: PlantCareRecommendation = {
      source: 'gemini',
      matchLevel: 'SPECIES',
      watering: { intervalDays: 5, summary: 'Regar a cada 5 dias.' },
      light: { level: 'INDIRECT_BRIGHT', summary: 'Luz indireta.' },
      recommendedEnvironment: 'INDOOR',
      fertilizing: { intervalDays: 30, summary: 'Adubo mensal.' },
      pruning: { summary: 'Remover folhas secas.' },
      rainSensitive: false,
      warnings: [],
      summary: 'Cuidado em cache.',
    };
    cacheGet.mockResolvedValueOnce(cachedRecommendation);

    const result = await service.recommend({
      scientificName: 'Planta rara xyz',
      lang: 'pt',
    });

    expect(cacheGet).toHaveBeenCalledWith(
      'plant-care:advice:v1:pt:planta rara xyz',
    );
    expect(result.source).toBe('cache');
    expect(result.summary).toBe('Cuidado em cache.');
    expect(geminiRecommend).not.toHaveBeenCalled();
  });

  it('queries Gemini and caches result when not in catalog or cache', async () => {
    const { cacheSet, geminiRecommend, service } = createMocks();
    const geminiRecommendation: PlantCareRecommendation = {
      source: 'gemini',
      matchLevel: 'SPECIES',
      watering: { intervalDays: 9, summary: 'Regar a cada 9 dias.' },
      light: { level: 'PARTIAL_SHADE', summary: 'Meia-sombra.' },
      recommendedEnvironment: 'BOTH',
      fertilizing: { intervalDays: 45, summary: 'Adubo a cada 45 dias.' },
      pruning: { summary: 'Poda leve.' },
      rainSensitive: true,
      warnings: ['Proteger de chuva intensa.'],
      summary: 'Recomendação via Gemini.',
    };
    geminiRecommend.mockResolvedValueOnce(geminiRecommendation);

    const result = await service.recommend({
      scientificName: 'Planta incomum abc',
      lang: 'pt',
    });

    expect(geminiRecommend).toHaveBeenCalledTimes(1);
    expect(cacheSet).toHaveBeenCalledWith(
      'plant-care:advice:v1:pt:planta incomum abc',
      geminiRecommendation,
      expect.any(Number),
    );
    expect(result).toEqual(geminiRecommendation);
  });

  it('falls back to botanical family when Gemini is unavailable', async () => {
    const { geminiRecommend, service } = createMocks();
    geminiRecommend.mockResolvedValueOnce(null);

    const result = await service.recommend({
      scientificName: 'Cactus desconhecido',
      family: 'Cactaceae',
    });

    expect(result.source).toBe('taxonomy_fallback');
    expect(result.matchLevel).toBe('FAMILY');
    expect(result.rainSensitive).toBe(true);
    expect(result.watering.intervalDays).toBe(18);
  });

  it('falls back to generic recommendation when no catalog, Gemini, or family matches', async () => {
    const { service } = createMocks();

    const result = await service.recommend({
      scientificName: 'Unknown species',
      family: 'Unknownaceae',
    });

    expect(result.source).toBe('generic');
    expect(result.matchLevel).toBe('GENERIC');
    expect(result.watering.intervalDays).toBe(7);
  });
});
