import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EvolutionEntry } from '@prisma/client';
import {
  FILE_STORAGE_PORT,
  type FileStoragePort,
} from '../../../common/contracts/file-storage.port';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import {
  type UploadedImageFile,
  validateImageFileOrThrow,
} from '../../../infrastructure/storage/image-upload.validator';
import { assertResourceOwnership } from '../../auth/guards/roles.guard';
import {
  CreateEvolutionEntryInput,
  ListEvolutionEntriesQuery,
  UpdateEvolutionEntryInput,
} from '../validators/evolution.schemas';

const EVOLUTION_STORAGE_FOLDER = 'evolution';

export interface PaginatedEvolutionEntriesResponse {
  items: EvolutionEntry[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    order: 'desc' | 'asc';
  };
}

/**
 * Manages plant evolution diary entries and associated image files.
 */
@Injectable()
export class EvolutionService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(FILE_STORAGE_PORT)
    private readonly fileStorage: FileStoragePort,
  ) {}

  async create(
    ownerAccountId: string,
    plantId: string,
    input: CreateEvolutionEntryInput,
    file?: UploadedImageFile,
  ): Promise<EvolutionEntry> {
    await this.findOwnedPlantOrThrow(ownerAccountId, plantId);

    let savedPhotoUrl: string | null = null;
    if (file) {
      const extension = validateImageFileOrThrow(file);
      savedPhotoUrl = await this.fileStorage.save({
        folder: EVOLUTION_STORAGE_FOLDER,
        buffer: file.buffer,
        extension,
      });
    }

    try {
      return await this.prisma.evolutionEntry.create({
        data: {
          plantId,
          description: input.description,
          entryDate: input.entryDate,
          photoUrl: savedPhotoUrl,
        },
      });
    } catch (error) {
      if (savedPhotoUrl) {
        await this.fileStorage.delete(savedPhotoUrl);
      }
      throw error;
    }
  }

  async findAll(
    ownerAccountId: string,
    plantId: string,
    query: ListEvolutionEntriesQuery,
  ): Promise<PaginatedEvolutionEntriesResponse> {
    await this.findOwnedPlantOrThrow(ownerAccountId, plantId);

    const skip = (query.page - 1) * query.limit;
    const where = { plantId };

    const [total, items] = await Promise.all([
      this.prisma.evolutionEntry.count({ where }),
      this.prisma.evolutionEntry.findMany({
        where,
        orderBy: [{ entryDate: query.order }, { createdAt: query.order }],
        skip,
        take: query.limit,
      }),
    ]);

    return {
      items,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: total === 0 ? 0 : Math.ceil(total / query.limit),
        order: query.order,
      },
    };
  }

  async findOne(
    ownerAccountId: string,
    entryId: string,
  ): Promise<EvolutionEntry> {
    return this.findOwnedEntryOrThrow(ownerAccountId, entryId);
  }

  async update(
    ownerAccountId: string,
    entryId: string,
    input: UpdateEvolutionEntryInput,
    file?: UploadedImageFile,
  ): Promise<EvolutionEntry> {
    const existing = await this.findOwnedEntryOrThrow(ownerAccountId, entryId);

    const hasUpdates =
      input.description !== undefined ||
      input.entryDate !== undefined ||
      input.removePhoto !== undefined ||
      file !== undefined;

    if (!hasUpdates) {
      throw new BadRequestException(
        'At least one field or photo update must be provided',
      );
    }

    let uploadedPhotoUrl: string | undefined;
    if (file) {
      const extension = validateImageFileOrThrow(file);
      uploadedPhotoUrl = await this.fileStorage.save({
        folder: EVOLUTION_STORAGE_FOLDER,
        buffer: file.buffer,
        extension,
      });
    }

    let nextPhotoUrl = existing.photoUrl;
    if (uploadedPhotoUrl !== undefined) {
      nextPhotoUrl = uploadedPhotoUrl;
    } else if (input.removePhoto) {
      nextPhotoUrl = null;
    }

    try {
      const updated = await this.prisma.evolutionEntry.update({
        where: { id: entryId },
        data: {
          ...(input.description !== undefined
            ? { description: input.description }
            : {}),
          ...(input.entryDate !== undefined
            ? { entryDate: input.entryDate }
            : {}),
          ...(nextPhotoUrl !== existing.photoUrl
            ? { photoUrl: nextPhotoUrl }
            : {}),
        },
      });

      if (existing.photoUrl && nextPhotoUrl !== existing.photoUrl) {
        await this.deletePhotoIfUnused(existing.photoUrl);
      }

      return updated;
    } catch (error) {
      if (uploadedPhotoUrl) {
        await this.fileStorage.delete(uploadedPhotoUrl);
      }
      throw error;
    }
  }

  async remove(ownerAccountId: string, entryId: string): Promise<void> {
    const existing = await this.findOwnedEntryOrThrow(ownerAccountId, entryId);

    await this.prisma.evolutionEntry.delete({
      where: { id: entryId },
    });

    if (existing.photoUrl) {
      await this.deletePhotoIfUnused(existing.photoUrl);
    }
  }

  private async deletePhotoIfUnused(photoUrl: string): Promise<void> {
    const [evolutionRefs, plantRefs, profileRefs] = await Promise.all([
      this.prisma.evolutionEntry.count({ where: { photoUrl } }),
      this.prisma.plant.count({ where: { photoUrl } }),
      this.prisma.clientProfile.count({ where: { avatarUrl: photoUrl } }),
    ]);

    if (evolutionRefs + plantRefs + profileRefs === 0) {
      await this.fileStorage.delete(photoUrl);
    }
  }

  private async findOwnedPlantOrThrow(
    ownerAccountId: string,
    plantId: string,
  ): Promise<void> {
    const plant = await this.prisma.plant.findUnique({
      where: { id: plantId },
      select: { ownerAccountId: true },
    });

    if (!plant) {
      throw new NotFoundException('Plant not found');
    }

    assertResourceOwnership(ownerAccountId, plant.ownerAccountId);
  }

  private async findOwnedEntryOrThrow(
    ownerAccountId: string,
    entryId: string,
  ): Promise<EvolutionEntry> {
    const entry = await this.prisma.evolutionEntry.findUnique({
      where: { id: entryId },
      include: { plant: { select: { ownerAccountId: true } } },
    });

    if (!entry) {
      throw new NotFoundException('Evolution entry not found');
    }

    assertResourceOwnership(ownerAccountId, entry.plant.ownerAccountId);

    const { plant: _plant, ...entryData } = entry;
    return entryData;
  }
}
