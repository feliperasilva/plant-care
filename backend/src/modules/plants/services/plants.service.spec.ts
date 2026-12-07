import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { PlantEnvironment } from '@prisma/client';
import { CachePort } from '../../../common/contracts/cache.port';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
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
});
