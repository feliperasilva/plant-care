import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CareLog,
  CareSchedule,
  CareScheduleStatus,
  RecurrenceType,
} from '@prisma/client';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import { assertResourceOwnership } from '../../auth/guards/roles.guard';
import { PlantsService } from '../../plants/services/plants.service';
import {
  CARE_NOTIFICATION_PORT,
  type CareReminderNotificationPort,
} from '../contracts/care-notification.port';
import {
  CreateCareLogInput,
  CreateCareScheduleInput,
  ListCareLogsQuery,
  ListCareSchedulesQuery,
  UpdateCareScheduleInput,
} from '../validators/care.schemas';
import {
  calculateNextOccurrence,
  getDayBoundsForOffset,
} from './care-date.util';

export interface PaginatedCareLogsResponse {
  items: CareLog[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface TodayCareItem {
  id: string;
  plantId: string;
  plantName: string;
  type: CareSchedule['type'];
  scheduledAt: Date;
  recurrenceType: RecurrenceType;
  recurrenceIntervalDays: number | null;
  status: CareScheduleStatus;
  notes: string | null;
  isOverdue: boolean;
}

export interface TodayCareResponse {
  items: TodayCareItem[];
  summary: {
    total: number;
    overdueCount: number;
    todayCount: number;
  };
}

/**
 * Manages plant care logs, schedules, recurrence, and daily/overdue tasks.
 */
@Injectable()
export class CareService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly plantsService: PlantsService,
    @Inject(CARE_NOTIFICATION_PORT)
    private readonly notificationPort: CareReminderNotificationPort,
  ) {}

  async createCareLog(
    ownerAccountId: string,
    plantId: string,
    input: CreateCareLogInput,
  ): Promise<CareLog> {
    await this.findOwnedPlantOrThrow(ownerAccountId, plantId);

    return this.prisma.careLog.create({
      data: {
        plantId,
        type: input.type,
        performedAt: input.performedAt,
        notes: input.notes ?? null,
      },
    });
  }

  async listCareLogs(
    ownerAccountId: string,
    plantId: string,
    query: ListCareLogsQuery,
  ): Promise<PaginatedCareLogsResponse> {
    await this.findOwnedPlantOrThrow(ownerAccountId, plantId);

    const skip = (query.page - 1) * query.limit;
    const where = { plantId };

    const [total, items] = await Promise.all([
      this.prisma.careLog.count({ where }),
      this.prisma.careLog.findMany({
        where,
        orderBy: { performedAt: 'desc' },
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
      },
    };
  }

  async createSchedule(
    ownerAccountId: string,
    plantId: string,
    input: CreateCareScheduleInput,
  ) {
    const plant = await this.findOwnedPlantOrThrow(ownerAccountId, plantId);

    const intervalDays =
      input.recurrenceType === 'CUSTOM_DAYS'
        ? (input.recurrenceIntervalDays ?? null)
        : null;

    const schedule = await this.prisma.careSchedule.create({
      data: {
        plantId,
        type: input.type,
        scheduledAt: input.scheduledAt,
        recurrenceType: input.recurrenceType,
        recurrenceIntervalDays: intervalDays,
        status: CareScheduleStatus.PENDING,
        notes: input.notes ?? null,
      },
    });

    await this.plantsService.invalidateOwnerCache(ownerAccountId);

    const notification = await this.notificationPort.prepareReminder({
      scheduleId: schedule.id,
      plantId: plant.id,
      plantName: plant.name,
      accountId: ownerAccountId,
      careType: schedule.type,
      scheduledAt: schedule.scheduledAt,
    });

    return { schedule, notification };
  }

  async listSchedules(
    ownerAccountId: string,
    plantId: string,
    query: ListCareSchedulesQuery,
  ): Promise<CareSchedule[]> {
    await this.findOwnedPlantOrThrow(ownerAccountId, plantId);

    return this.prisma.careSchedule.findMany({
      where: {
        plantId,
        ...(query.status ? { status: query.status } : {}),
      },
      orderBy: { scheduledAt: 'asc' },
    });
  }

  async updateSchedule(
    ownerAccountId: string,
    scheduleId: string,
    input: UpdateCareScheduleInput,
  ): Promise<CareSchedule> {
    const existing = await this.findOwnedScheduleOrThrow(
      ownerAccountId,
      scheduleId,
    );

    if (existing.status !== CareScheduleStatus.PENDING) {
      throw new ConflictException('Only pending schedules can be updated');
    }

    const nextRecurrenceType = input.recurrenceType ?? existing.recurrenceType;
    const nextIntervalDays =
      nextRecurrenceType === RecurrenceType.CUSTOM_DAYS
        ? (input.recurrenceIntervalDays ?? existing.recurrenceIntervalDays)
        : null;

    if (
      nextRecurrenceType === RecurrenceType.CUSTOM_DAYS &&
      (!nextIntervalDays || nextIntervalDays < 1)
    ) {
      throw new BadRequestException(
        'recurrenceIntervalDays is required when recurrenceType is CUSTOM_DAYS',
      );
    }

    const updated = await this.prisma.careSchedule.update({
      where: { id: scheduleId },
      data: {
        ...(input.type !== undefined ? { type: input.type } : {}),
        ...(input.scheduledAt !== undefined
          ? { scheduledAt: input.scheduledAt }
          : {}),
        ...(input.recurrenceType !== undefined
          ? { recurrenceType: input.recurrenceType }
          : {}),
        recurrenceIntervalDays: nextIntervalDays,
        ...(input.notes !== undefined ? { notes: input.notes } : {}),
      },
    });

    await this.plantsService.invalidateOwnerCache(ownerAccountId);
    return updated;
  }

  async completeSchedule(ownerAccountId: string, scheduleId: string) {
    const existing = await this.findOwnedScheduleOrThrow(
      ownerAccountId,
      scheduleId,
    );

    if (
      existing.status !== CareScheduleStatus.PENDING ||
      existing.generatedNextScheduleId
    ) {
      throw new ConflictException('Schedule is already completed or cancelled');
    }

    const now = new Date();
    const nextScheduledAt = calculateNextOccurrence(
      existing.scheduledAt,
      existing.recurrenceType,
      existing.recurrenceIntervalDays,
      now,
    );

    const outcome = await this.prisma.$transaction(async (tx) => {
      const careLog = await tx.careLog.create({
        data: {
          plantId: existing.plantId,
          type: existing.type,
          performedAt: now,
          notes: existing.notes,
        },
      });

      let nextSchedule: CareSchedule | null = null;
      if (nextScheduledAt) {
        nextSchedule = await tx.careSchedule.create({
          data: {
            plantId: existing.plantId,
            type: existing.type,
            scheduledAt: nextScheduledAt,
            recurrenceType: existing.recurrenceType,
            recurrenceIntervalDays: existing.recurrenceIntervalDays,
            status: CareScheduleStatus.PENDING,
            notes: existing.notes,
          },
        });
      }

      const completedSchedule = await tx.careSchedule.update({
        where: { id: existing.id },
        data: {
          status: CareScheduleStatus.COMPLETED,
          completedAt: now,
          ...(nextSchedule ? { generatedNextScheduleId: nextSchedule.id } : {}),
        },
      });

      return { completedSchedule, careLog, nextSchedule };
    });

    await this.plantsService.invalidateOwnerCache(ownerAccountId);
    return outcome;
  }

  async cancelSchedule(
    ownerAccountId: string,
    scheduleId: string,
  ): Promise<CareSchedule> {
    const existing = await this.findOwnedScheduleOrThrow(
      ownerAccountId,
      scheduleId,
    );

    if (existing.status !== CareScheduleStatus.PENDING) {
      throw new ConflictException('Only pending schedules can be cancelled');
    }

    const cancelled = await this.prisma.careSchedule.update({
      where: { id: scheduleId },
      data: {
        status: CareScheduleStatus.CANCELLED,
        cancelledAt: new Date(),
      },
    });

    await this.plantsService.invalidateOwnerCache(ownerAccountId);
    return cancelled;
  }

  async removeSchedule(
    ownerAccountId: string,
    scheduleId: string,
  ): Promise<void> {
    await this.findOwnedScheduleOrThrow(ownerAccountId, scheduleId);

    await this.prisma.careSchedule.delete({
      where: { id: scheduleId },
    });

    await this.plantsService.invalidateOwnerCache(ownerAccountId);
  }

  async getTodayAndOverdue(
    ownerAccountId: string,
    tzOffsetMinutes: number,
    referenceNow: Date = new Date(),
  ): Promise<TodayCareResponse> {
    const { endOfToday } = getDayBoundsForOffset(referenceNow, tzOffsetMinutes);

    const schedules = await this.prisma.careSchedule.findMany({
      where: {
        status: CareScheduleStatus.PENDING,
        scheduledAt: { lte: endOfToday },
        plant: { ownerAccountId },
      },
      include: {
        plant: { select: { name: true } },
      },
      orderBy: { scheduledAt: 'asc' },
    });

    let overdueCount = 0;
    const items: TodayCareItem[] = schedules.map((schedule) => {
      const isOverdue = schedule.scheduledAt.getTime() < referenceNow.getTime();
      if (isOverdue) {
        overdueCount += 1;
      }

      return {
        id: schedule.id,
        plantId: schedule.plantId,
        plantName: schedule.plant.name,
        type: schedule.type,
        scheduledAt: schedule.scheduledAt,
        recurrenceType: schedule.recurrenceType,
        recurrenceIntervalDays: schedule.recurrenceIntervalDays,
        status: schedule.status,
        notes: schedule.notes,
        isOverdue,
      };
    });

    return {
      items,
      summary: {
        total: items.length,
        overdueCount,
        todayCount: items.length - overdueCount,
      },
    };
  }

  private async findOwnedPlantOrThrow(
    ownerAccountId: string,
    plantId: string,
  ): Promise<{ id: string; name: string; ownerAccountId: string }> {
    const plant = await this.prisma.plant.findUnique({
      where: { id: plantId },
      select: { id: true, name: true, ownerAccountId: true },
    });

    if (!plant) {
      throw new NotFoundException('Plant not found');
    }

    assertResourceOwnership(ownerAccountId, plant.ownerAccountId);
    return plant;
  }

  private async findOwnedScheduleOrThrow(
    ownerAccountId: string,
    scheduleId: string,
  ): Promise<CareSchedule & { plant: { ownerAccountId: string } }> {
    const schedule = await this.prisma.careSchedule.findUnique({
      where: { id: scheduleId },
      include: {
        plant: { select: { ownerAccountId: true } },
      },
    });

    if (!schedule) {
      throw new NotFoundException('Care schedule not found');
    }

    assertResourceOwnership(ownerAccountId, schedule.plant.ownerAccountId);
    return schedule;
  }
}
