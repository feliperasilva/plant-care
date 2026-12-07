import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AccountStatus,
  type Florist,
  type FloristProduct,
  Prisma,
} from '@prisma/client';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import type {
  ListFloristsQuery,
  PaginationQuery,
} from '../validators/discovery.schemas';

const COMPLETED_REGISTRATION_STEP = 2;
const CATALOG_EMPTY_MESSAGE = 'Catalog has not been registered yet';
const FOLLOWING_EMPTY_MESSAGE =
  'Followed florists will appear here once you follow a store';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
}

export interface FloristSummaryItem {
  id: string;
  name: string;
  coverImageUrl: string | null;
  shortDescription: string | null;
  location: {
    city: string;
    state: string;
    summary: string;
  };
  isFollowing: boolean;
}

export interface FloristCatalogProductItem {
  id: string;
  name: string;
  category: string | null;
  priceCents: number | null;
  imageUrl: string | null;
  isAvailable: boolean;
}

export interface FloristPublicProfileResponse {
  id: string;
  name: string;
  coverImageUrl: string | null;
  shortDescription: string | null;
  aboutText: string | null;
  openingHours: string | null;
  deliveryPickupInfo: string | null;
  commercialEmail: string;
  whatsapp: {
    phone: string;
    digits: string;
    waMeUrl: string;
  };
  location: {
    city: string;
    state: string;
    summary: string;
  };
  address: {
    zipCode: string;
    state: string;
    city: string;
    neighborhood: string;
    street: string;
    number: string;
    complement: string | null;
    formattedAddress: string;
    mapQuery: string;
  };
  isFollowing: boolean;
  catalog: {
    items: FloristCatalogProductItem[];
    total: number;
    isEmpty: boolean;
    emptyMessage: string | null;
  };
}

export interface PaginatedFloristsResponse {
  items: FloristSummaryItem[];
  pagination: PaginationMeta;
  isEmpty: boolean;
  emptyMessage?: string | null;
}

export interface PaginatedFloristCatalogResponse {
  floristId: string;
  items: FloristCatalogProductItem[];
  pagination: PaginationMeta;
  isEmpty: boolean;
  emptyMessage: string | null;
}

/**
 * Handles public florist discovery, public profile/catalog retrieval, and client follow relationships.
 */
@Injectable()
export class DiscoveryService {
  constructor(private readonly prisma: PrismaService) {}

  async listFlorists(
    query: ListFloristsQuery,
    clientAccountId?: string,
  ): Promise<PaginatedFloristsResponse> {
    const where = this.buildPublishedFloristWhere(query.search);
    const skip = (query.page - 1) * query.limit;

    const [florists, total] = await Promise.all([
      this.prisma.florist.findMany({
        where,
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        skip,
        take: query.limit,
      }),
      this.prisma.florist.count({ where }),
    ]);

    const followedIds = await this.findFollowedIds(
      clientAccountId,
      florists.map((f) => f.id),
    );

    return {
      items: florists.map((florist) =>
        this.toFloristSummary(florist, followedIds.has(florist.id)),
      ),
      pagination: this.buildPaginationMeta(query.page, query.limit, total),
      isEmpty: total === 0,
    };
  }

  async getFloristPublicProfile(
    floristId: string,
    clientAccountId?: string,
  ): Promise<FloristPublicProfileResponse> {
    const florist = await this.findPublishedFloristOrThrow(floristId);

    const [products, isFollowing] = await Promise.all([
      this.prisma.floristProduct.findMany({
        where: { floristId: florist.id },
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
      }),
      this.isClientFollowing(clientAccountId, florist.id),
    ]);

    const catalogItems = products.map((product) => this.toProductItem(product));
    const isEmpty = catalogItems.length === 0;

    return {
      id: florist.id,
      name: florist.name,
      coverImageUrl: florist.coverImageUrl,
      shortDescription: florist.shortDescription,
      aboutText: florist.aboutText,
      openingHours: florist.openingHours,
      deliveryPickupInfo: florist.deliveryPickupInfo,
      commercialEmail: florist.commercialEmail,
      whatsapp: this.formatWhatsappContact(florist.commercialPhone),
      location: {
        city: florist.city,
        state: florist.state,
        summary: `${florist.city} - ${florist.state}`,
      },
      address: this.formatAddressForMap(florist),
      isFollowing,
      catalog: {
        items: catalogItems,
        total: catalogItems.length,
        isEmpty,
        emptyMessage: isEmpty ? CATALOG_EMPTY_MESSAGE : null,
      },
    };
  }

  async getFloristCatalog(
    floristId: string,
    query: PaginationQuery,
  ): Promise<PaginatedFloristCatalogResponse> {
    await this.findPublishedFloristOrThrow(floristId);
    const skip = (query.page - 1) * query.limit;

    const [products, total] = await Promise.all([
      this.prisma.floristProduct.findMany({
        where: { floristId },
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        skip,
        take: query.limit,
      }),
      this.prisma.floristProduct.count({ where: { floristId } }),
    ]);

    const isEmpty = total === 0;

    return {
      floristId,
      items: products.map((product) => this.toProductItem(product)),
      pagination: this.buildPaginationMeta(query.page, query.limit, total),
      isEmpty,
      emptyMessage: isEmpty ? CATALOG_EMPTY_MESSAGE : null,
    };
  }

  async followFlorist(clientAccountId: string, floristId: string) {
    await this.findPublishedFloristOrThrow(floristId);

    const existing = await this.prisma.floristFollow.findUnique({
      where: {
        clientAccountId_floristId: {
          clientAccountId,
          floristId,
        },
      },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException('You are already following this florist');
    }

    try {
      const follow = await this.prisma.floristFollow.create({
        data: {
          clientAccountId,
          floristId,
        },
      });

      return {
        floristId: follow.floristId,
        following: true,
        followedAt: follow.createdAt.toISOString(),
      };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('You are already following this florist');
      }
      throw error;
    }
  }

  async unfollowFlorist(clientAccountId: string, floristId: string) {
    await this.findPublishedFloristOrThrow(floristId);

    const deleted = await this.prisma.floristFollow.deleteMany({
      where: {
        clientAccountId,
        floristId,
      },
    });

    if (deleted.count === 0) {
      throw new NotFoundException('Follow relationship not found');
    }

    return {
      floristId,
      following: false,
    };
  }

  async listFollowedFlorists(
    clientAccountId: string,
    query: PaginationQuery,
  ): Promise<PaginatedFloristsResponse> {
    const where: Prisma.FloristFollowWhereInput = {
      clientAccountId,
      florist: this.buildPublishedFloristWhere(),
    };
    const skip = (query.page - 1) * query.limit;

    const [follows, total] = await Promise.all([
      this.prisma.floristFollow.findMany({
        where,
        include: { florist: true },
        orderBy: [{ florist: { name: 'asc' } }, { floristId: 'asc' }],
        skip,
        take: query.limit,
      }),
      this.prisma.floristFollow.count({ where }),
    ]);

    const isEmpty = total === 0;

    return {
      items: follows.map((entry) => this.toFloristSummary(entry.florist, true)),
      pagination: this.buildPaginationMeta(query.page, query.limit, total),
      isEmpty,
      emptyMessage: isEmpty ? FOLLOWING_EMPTY_MESSAGE : null,
    };
  }

  private buildPublishedFloristWhere(
    search?: string,
  ): Prisma.FloristWhereInput {
    const trimmedSearch = search?.trim();
    return {
      registrationStep: COMPLETED_REGISTRATION_STEP,
      OR: [
        { ownerAccountId: null },
        {
          ownerAccount: {
            deletionRequestedAt: null,
            status: { not: AccountStatus.BLOCKED },
          },
        },
      ],
      ...(trimmedSearch ? { name: { contains: trimmedSearch } } : {}),
    };
  }

  private async findPublishedFloristOrThrow(
    floristId: string,
  ): Promise<Florist> {
    const florist = await this.prisma.florist.findFirst({
      where: {
        id: floristId,
        ...this.buildPublishedFloristWhere(),
      },
    });

    if (!florist) {
      throw new NotFoundException('Florist not found');
    }

    return florist;
  }

  private async findFollowedIds(
    clientAccountId: string | undefined,
    floristIds: string[],
  ): Promise<Set<string>> {
    if (!clientAccountId || floristIds.length === 0) {
      return new Set<string>();
    }

    const rows = await this.prisma.floristFollow.findMany({
      where: {
        clientAccountId,
        floristId: { in: floristIds },
      },
      select: { floristId: true },
    });

    return new Set(rows.map((row) => row.floristId));
  }

  private async isClientFollowing(
    clientAccountId: string | undefined,
    floristId: string,
  ): Promise<boolean> {
    if (!clientAccountId) {
      return false;
    }

    const follow = await this.prisma.floristFollow.findUnique({
      where: {
        clientAccountId_floristId: {
          clientAccountId,
          floristId,
        },
      },
      select: { id: true },
    });

    return Boolean(follow);
  }

  private toFloristSummary(
    florist: Florist,
    isFollowing: boolean,
  ): FloristSummaryItem {
    return {
      id: florist.id,
      name: florist.name,
      coverImageUrl: florist.coverImageUrl,
      shortDescription: florist.shortDescription,
      location: {
        city: florist.city,
        state: florist.state,
        summary: `${florist.city} - ${florist.state}`,
      },
      isFollowing,
    };
  }

  private toProductItem(product: FloristProduct): FloristCatalogProductItem {
    return {
      id: product.id,
      name: product.name,
      category: product.category,
      priceCents: product.priceCents,
      imageUrl: product.imageUrl,
      isAvailable: product.isAvailable,
    };
  }

  private formatWhatsappContact(commercialPhone: string) {
    const digits = commercialPhone.replace(/\D/g, '');
    const waDigits =
      digits.length === 10 || digits.length === 11 ? `55${digits}` : digits;

    return {
      phone: commercialPhone,
      digits,
      waMeUrl: `https://wa.me/${waDigits}`,
    };
  }

  private formatAddressForMap(florist: Florist) {
    const formattedZip =
      florist.zipCode.length === 8
        ? `${florist.zipCode.slice(0, 5)}-${florist.zipCode.slice(5)}`
        : florist.zipCode;
    const complementSuffix = florist.complement
      ? ` - ${florist.complement}`
      : '';
    const formattedAddress = `${florist.street}, ${florist.number}${complementSuffix}, ${florist.neighborhood}, ${florist.city} - ${florist.state}, ${formattedZip}`;

    return {
      zipCode: florist.zipCode,
      state: florist.state,
      city: florist.city,
      neighborhood: florist.neighborhood,
      street: florist.street,
      number: florist.number,
      complement: florist.complement,
      formattedAddress,
      mapQuery: encodeURIComponent(formattedAddress),
    };
  }

  private buildPaginationMeta(
    page: number,
    limit: number,
    total: number,
  ): PaginationMeta {
    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
    return {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
    };
  }
}
