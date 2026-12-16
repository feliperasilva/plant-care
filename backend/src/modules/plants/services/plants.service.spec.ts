import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { PlantEnvironment } from '@prisma/client';
import { CachePort } from '../../../common/contracts/cache.port';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import type {
  PlantCareAdvisorPort,
  PlantCareRecommendation,
} from '../contracts/plant-care-advisor.port';
import type { PlantIdentifierPort } from '../contracts/plant-identifier.port';
import { DefaultPlantHealthEvaluatorService } from './default-plant-health-evaluator.service';
import { PlantsService } from './plants.service';

describe('PlantsService', () => {
  const createMocks = () => {
    const prisma = {
      plant: {
        create: jest.fn(),
        count: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    } as unknown as PrismaService;

    const cacheSet = jest.fn().mockResolvedValue(undefined);
    const cache: CachePort = {
      get: jest.fn().mockResolvedValue(null),
      set: cacheSet,
      delete: jest.fn().mockResolvedValue(undefined),
    };

    const evaluator = new DefaultPlantHealthEvaluatorService();
    const service = new PlantsService(prisma, cache, evaluator);

    return { prisma, cacheSet, service };
  };

  it('creates a plant for the authenticated owner and bumps cache version', async () => {
    const { prisma, cacheSet, service } = createMocks();
    const createdPlant = {
      id: 'plant-1',
      ownerAccountId: 'acc-1',
      name: 'Costela-de-adão',
      species: null,
      photoUrl: null,
      location: 'Sala de estar',
      environment: PlantEnvironment.INDOOR,
      notes: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    (prisma.plant.create as jest.Mock).mockResolvedValue(createdPlant);

    const result = await service.create('acc-1', {
      name: 'Costela-de-adão',
      location: 'Sala de estar',
      environment: 'INDOOR',
    });

    expect(result.ownerAccountId).toBe('acc-1');
    expect(result.healthStatus).toBe('HEALTHY');
    expect(cacheSet).toHaveBeenCalledWith(
      'plants:list:version:acc-1',
      2,
      expect.any(Number),
    );
  });

  it('throws NotFoundException when plant does not exist', async () => {
    const { prisma, service } = createMocks();
    (prisma.plant.findUnique as jest.Mock).mockResolvedValue(null);

    await expect(service.findOne('acc-1', 'missing-id')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('throws ForbiddenException when accessing another user plant', async () => {
    const { prisma, service } = createMocks();
    (prisma.plant.findUnique as jest.Mock).mockResolvedValue({
      id: 'plant-1',
      ownerAccountId: 'acc-owner',
    });

    await expect(service.findOne('acc-other', 'plant-1')).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('returns empty paginated result for NEEDS_CARE while care module is not active', async () => {
    const { prisma, service } = createMocks();
    (prisma.plant.findMany as jest.Mock).mockResolvedValue([
      {
        id: 'plant-1',
        ownerAccountId: 'acc-1',
        name: 'Samambaia',
        species: null,
        photoUrl: null,
        location: null,
        environment: PlantEnvironment.INDOOR,
        notes: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);

    const result = await service.findAll('acc-1', {
      page: 1,
      limit: 20,
      health: 'NEEDS_CARE',
    });

    expect(result.items).toEqual([]);
    expect(result.meta.total).toBe(0);
  });

  it('enriches plant identification with careRecommendation and careGuidance', async () => {
    const { prisma, service: baseService } = createMocks();
    const cache: CachePort = {
      get: jest.fn().mockResolvedValue(null),
      set: jest.fn().mockResolvedValue(undefined),
      delete: jest.fn().mockResolvedValue(undefined),
    };
    const recommendation: PlantCareRecommendation = {
      source: 'catalog',
      matchLevel: 'SPECIES',
      watering: { intervalDays: 7, summary: 'Regar a cada 7 dias.' },
      light: { level: 'INDIRECT_BRIGHT', summary: 'Luz indireta.' },
      recommendedEnvironment: 'INDOOR',
      fertilizing: { intervalDays: 30, summary: 'Adubo mensal.' },
      pruning: { summary: 'Podar folhas secas.' },
      rainSensitive: false,
      warnings: [],
      summary: 'Costela-de-Adão: rega a cada 7 dias.',
    };

    const identifier: PlantIdentifierPort = {
      identify: jest.fn().mockResolvedValue({
        provider: 'plantnet',
        identified: true,
        popularName: 'Costela-de-adão',
        commonNames: ['Costela-de-adão'],
        scientificName: 'Monstera deliciosa',
        scientificNameWithAuthor: 'Monstera deliciosa Liebm.',
        family: 'Araceae',
        genus: 'Monstera',
        score: 0.94,
        careGuidance: null,
        careRecommendation: null,
        alternatives: [],
      }),
    };

    const recommendMock = jest.fn().mockResolvedValue(recommendation);
    const advisor: PlantCareAdvisorPort = {
      recommend: recommendMock,
    };

    const service = new PlantsService(
      prisma,
      cache,
      new DefaultPlantHealthEvaluatorService(),
      identifier,
      advisor,
    );

    const result = await service.identifyPlantFromImage(
      {
        fieldname: 'photo',
        originalname: 'plant.jpg',
        encoding: '7bit',
        mimetype: 'image/jpeg',
        buffer: Buffer.from([0xff, 0xd8, 0xff]),
        size: 3,
      },
      { organ: 'leaf', lang: 'pt' },
    );

    expect(recommendMock).toHaveBeenCalledWith({
      scientificName: 'Monstera deliciosa',
      popularName: 'Costela-de-adão',
      genus: 'Monstera',
      family: 'Araceae',
      lang: 'pt',
    });
    expect(result.careGuidance).toBe(recommendation.summary);
    expect(result.careRecommendation).toEqual(recommendation);
    expect(baseService).toBeDefined();
  });

  it('returns care recommendations for an owned plant using its species and name', async () => {
    const { prisma } = createMocks();
    const cache: CachePort = {
      get: jest.fn().mockResolvedValue(null),
      set: jest.fn().mockResolvedValue(undefined),
      delete: jest.fn().mockResolvedValue(undefined),
    };
    const recommendMock = jest.fn().mockResolvedValue({
      source: 'catalog',
      matchLevel: 'SPECIES',
      watering: { intervalDays: 14, summary: 'Regar a cada 14 dias.' },
      light: { level: 'LOW_LIGHT', summary: 'Meia-sombra.' },
      recommendedEnvironment: 'INDOOR',
      fertilizing: { intervalDays: 60, summary: 'Adubo bimestral.' },
      pruning: { summary: 'Remover hastes secas.' },
      rainSensitive: true,
      warnings: ['Evite encharcamento.'],
      summary: 'Zamioculca: rega a cada 14 dias.',
    });
    const advisor: PlantCareAdvisorPort = {
      recommend: recommendMock,
    };

    (prisma.plant.findUnique as jest.Mock).mockResolvedValue({
      id: 'plant-1',
      ownerAccountId: 'acc-1',
      name: 'Minha Zamioculca',
      species: 'Zamioculcas zamiifolia',
      photoUrl: null,
      location: null,
      environment: PlantEnvironment.INDOOR,
      notes: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const service = new PlantsService(
      prisma,
      cache,
      new DefaultPlantHealthEvaluatorService(),
      undefined,
      advisor,
    );

    const result = await service.getOwnedPlantCareRecommendation(
      'acc-1',
      'plant-1',
      'pt',
    );

    expect(recommendMock).toHaveBeenCalledWith({
      scientificName: 'Zamioculcas zamiifolia',
      popularName: 'Minha Zamioculca',
      lang: 'pt',
    });
    expect(result.watering.intervalDays).toBe(14);
  });
});
