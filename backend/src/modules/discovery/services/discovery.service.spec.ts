import { ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import { DiscoveryService } from './discovery.service';

describe('DiscoveryService', () => {
  let service: DiscoveryService;
  let prisma: {
    florist: {
      findMany: jest.Mock;
      count: jest.Mock;
      findFirst: jest.Mock;
    };
    floristProduct: {
      findMany: jest.Mock;
      count: jest.Mock;
    };
    floristFollow: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      deleteMany: jest.Mock;
      count: jest.Mock;
    };
  };

  const baseFlorist = {
    id: '11111111-1111-4111-8111-111111111111',
    ownerAccountId: '22222222-2222-4222-8222-222222222222',
    name: 'Floricultura Jardim Verde',
    cnpj: '11222333000181',
    commercialPhone: '(11) 99999-8888',
    commercialEmail: 'contato@jardimverde.com.br',
    zipCode: '01310100',
    state: 'SP',
    city: 'São Paulo',
    neighborhood: 'Bela Vista',
    street: 'Av. Paulista',
    number: '1000',
    complement: 'Loja 2',
    ownerFullName: 'Responsável Privado',
    ownerPhone: '(11) 98888-7777',
    registrationStep: 2,
    draftTokenHash: null,
    coverImageUrl: 'https://cdn.example.com/cover.jpg',
    shortDescription: 'Plantas ornamentais e vasos.',
    aboutText: 'Atuamos há 10 anos cuidando de plantas.',
    openingHours: 'Seg a Sáb: 08h às 18h',
    deliveryPickupInfo: 'Entrega local e retirada no balcão.',
    createdAt: new Date('2026-01-01T10:00:00Z'),
    updatedAt: new Date('2026-01-01T10:00:00Z'),
  };

  beforeEach(() => {
    prisma = {
      florist: {
        findMany: jest.fn(),
        count: jest.fn(),
        findFirst: jest.fn(),
      },
      floristProduct: {
        findMany: jest.fn(),
        count: jest.fn(),
      },
      floristFollow: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        deleteMany: jest.fn(),
        count: jest.fn(),
      },
    };

    service = new DiscoveryService(prisma as unknown as PrismaService);
  });

  it('lists published florists in alphabetical order with pagination and follow flag', async () => {
    prisma.florist.findMany.mockResolvedValue([baseFlorist]);
    prisma.florist.count.mockResolvedValue(3);
    prisma.floristFollow.findMany.mockResolvedValue([
      { floristId: baseFlorist.id },
    ]);

    const result = await service.listFlorists(
      { page: 1, limit: 1, search: 'Jardim' },
      'client-1',
    );

    expect(prisma.florist.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        skip: 0,
        take: 1,
      }),
    );
    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toEqual({
      id: baseFlorist.id,
      name: baseFlorist.name,
      coverImageUrl: baseFlorist.coverImageUrl,
      shortDescription: baseFlorist.shortDescription,
      location: {
        city: 'São Paulo',
        state: 'SP',
        summary: 'São Paulo - SP',
      },
      isFollowing: true,
    });
    expect(result.pagination).toEqual({
      page: 1,
      limit: 1,
      total: 3,
      totalPages: 3,
      hasNextPage: true,
    });
  });

  it('returns public profile without sensitive fields and with empty catalog state', async () => {
    prisma.florist.findFirst.mockResolvedValue(baseFlorist);
    prisma.floristProduct.findMany.mockResolvedValue([]);
    prisma.floristFollow.findUnique.mockResolvedValue(null);

    const profile = await service.getFloristPublicProfile(
      baseFlorist.id,
      'client-1',
    );

    expect(profile.whatsapp).toEqual({
      phone: '(11) 99999-8888',
      digits: '11999998888',
      waMeUrl: 'https://wa.me/5511999998888',
    });
    expect(profile.address.formattedAddress).toContain('Av. Paulista, 1000');
    expect(profile.address.mapQuery).toBe(
      encodeURIComponent(profile.address.formattedAddress),
    );
    expect(profile.catalog).toEqual({
      items: [],
      total: 0,
      isEmpty: true,
      emptyMessage: 'Catalog has not been registered yet',
    });
    expect(profile).not.toHaveProperty('ownerAccountId');
    expect(profile).not.toHaveProperty('ownerFullName');
    expect(profile).not.toHaveProperty('ownerPhone');
    expect(profile).not.toHaveProperty('draftTokenHash');
    expect(profile).not.toHaveProperty('cnpj');
  });

  it('throws NotFoundException when florist is missing or incomplete', async () => {
    prisma.florist.findFirst.mockResolvedValue(null);

    await expect(service.getFloristPublicProfile('missing-id')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('returns paginated catalog products when present', async () => {
    prisma.florist.findFirst.mockResolvedValue(baseFlorist);
    prisma.floristProduct.findMany.mockResolvedValue([
      {
        id: 'prod-1',
        floristId: baseFlorist.id,
        name: 'Jiboia Verde',
        category: 'Folhagens',
        priceCents: 4500,
        imageUrl: 'https://cdn.example.com/jiboia.jpg',
        isAvailable: true,
      },
    ]);
    prisma.floristProduct.count.mockResolvedValue(1);

    const catalog = await service.getFloristCatalog(baseFlorist.id, {
      page: 1,
      limit: 20,
    });

    expect(catalog.isEmpty).toBe(false);
    expect(catalog.emptyMessage).toBeNull();
    expect(catalog.items).toEqual([
      {
        id: 'prod-1',
        name: 'Jiboia Verde',
        category: 'Folhagens',
        priceCents: 4500,
        imageUrl: 'https://cdn.example.com/jiboia.jpg',
        isAvailable: true,
      },
    ]);
  });

  it('prevents duplicate follow relationships', async () => {
    prisma.florist.findFirst.mockResolvedValue(baseFlorist);
    prisma.floristFollow.findUnique.mockResolvedValue({ id: 'follow-1' });

    await expect(
      service.followFlorist('client-1', baseFlorist.id),
    ).rejects.toThrow(ConflictException);
  });

  it('creates and removes follow relationships', async () => {
    prisma.florist.findFirst.mockResolvedValue(baseFlorist);
    prisma.floristFollow.findUnique.mockResolvedValue(null);
    prisma.floristFollow.create.mockResolvedValue({
      floristId: baseFlorist.id,
      createdAt: new Date('2026-02-01T12:00:00Z'),
    });

    const followed = await service.followFlorist('client-1', baseFlorist.id);
    expect(followed).toEqual({
      floristId: baseFlorist.id,
      following: true,
      followedAt: '2026-02-01T12:00:00.000Z',
    });

    prisma.floristFollow.deleteMany.mockResolvedValue({ count: 1 });
    const unfollowed = await service.unfollowFlorist(
      'client-1',
      baseFlorist.id,
    );
    expect(unfollowed).toEqual({
      floristId: baseFlorist.id,
      following: false,
    });
  });

  it('throws NotFoundException when unfollowing a florist not followed', async () => {
    prisma.florist.findFirst.mockResolvedValue(baseFlorist);
    prisma.floristFollow.deleteMany.mockResolvedValue({ count: 0 });

    await expect(
      service.unfollowFlorist('client-1', baseFlorist.id),
    ).rejects.toThrow(NotFoundException);
  });

  it('lists followed florists or empty state for client', async () => {
    prisma.floristFollow.findMany.mockResolvedValue([]);
    prisma.floristFollow.count.mockResolvedValue(0);

    const emptyResult = await service.listFollowedFlorists('client-1', {
      page: 1,
      limit: 20,
    });

    expect(emptyResult.isEmpty).toBe(true);
    expect(emptyResult.emptyMessage).toContain('Followed florists');
  });
});
