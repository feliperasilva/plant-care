import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { FileStoragePort } from '../../../common/contracts/file-storage.port';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import { EvolutionService } from './evolution.service';

describe('EvolutionService', () => {
  const createMocks = () => {
    const prisma = {
      plant: { findUnique: jest.fn(), count: jest.fn() },
      clientProfile: { count: jest.fn() },
      evolutionEntry: {
        create: jest.fn(),
        count: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    } as unknown as PrismaService;

    const saveMock = jest.fn().mockResolvedValue('/uploads/evolution/test.png');
    const deleteMock = jest.fn().mockResolvedValue(undefined);
    const fileStorage: FileStoragePort = {
      save: saveMock,
      delete: deleteMock,
    };

    const service = new EvolutionService(prisma, fileStorage);
    return { prisma, saveMock, deleteMock, service };
  };

  it('throws NotFoundException when plant does not exist', async () => {
    const { prisma, service } = createMocks();
    (prisma.plant.findUnique as jest.Mock).mockResolvedValue(null);

    await expect(
      service.create('acc-1', 'missing-plant', {
        description: 'Nova folha',
        entryDate: new Date(),
      }),
    ).rejects.toThrow(NotFoundException);
  });

  it('throws ForbiddenException when creating entry on another user plant', async () => {
    const { prisma, service } = createMocks();
    (prisma.plant.findUnique as jest.Mock).mockResolvedValue({
      ownerAccountId: 'acc-owner',
    });

    await expect(
      service.create('acc-other', 'plant-1', {
        description: 'Nova folha',
        entryDate: new Date(),
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('deletes photo file only when no other record references the same URL', async () => {
    const { prisma, deleteMock, service } = createMocks();
    (prisma.evolutionEntry.findUnique as jest.Mock).mockResolvedValue({
      id: 'entry-1',
      plantId: 'plant-1',
      photoUrl: '/uploads/evolution/shared.png',
      plant: { ownerAccountId: 'acc-1' },
    });
    (prisma.evolutionEntry.count as jest.Mock).mockResolvedValue(1);
    (prisma.plant.count as jest.Mock).mockResolvedValue(0);
    (prisma.clientProfile.count as jest.Mock).mockResolvedValue(0);

    await service.remove('acc-1', 'entry-1');
    expect(deleteMock).not.toHaveBeenCalled();

    (prisma.evolutionEntry.count as jest.Mock).mockResolvedValue(0);
    await service.remove('acc-1', 'entry-1');
    expect(deleteMock).toHaveBeenCalledWith('/uploads/evolution/shared.png');
  });
});
