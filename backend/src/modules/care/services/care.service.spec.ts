import { ConflictException, ForbiddenException } from '@nestjs/common';
import { CareScheduleStatus, CareType, RecurrenceType } from '@prisma/client';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import { PlantsService } from '../../plants/services/plants.service';
import { CareReminderNotificationPort } from '../contracts/care-notification.port';
import { CareService } from './care.service';

describe('CareService', () => {
  const createMocks = () => {
    const prisma = {
      plant: { findUnique: jest.fn() },
      careLog: { create: jest.fn(), count: jest.fn(), findMany: jest.fn() },
      careSchedule: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      $transaction: jest.fn(),
    } as unknown as PrismaService;

    const invalidateOwnerCache = jest.fn().mockResolvedValue(undefined);
    const plantsService = {
      invalidateOwnerCache,
    } as unknown as PlantsService;

    const notificationPort: CareReminderNotificationPort = {
      prepareReminder: jest.fn().mockResolvedValue({
        eligible: true,
        reason: 'Pending push infra',
      }),
    };

    const service = new CareService(prisma, plantsService, notificationPort);
    return { prisma, invalidateOwnerCache, service };
  };

  it('throws ForbiddenException when creating care log on another user plant', async () => {
    const { prisma, service } = createMocks();
    (prisma.plant.findUnique as jest.Mock).mockResolvedValue({
      id: 'plant-1',
      name: 'Samambaia',
      ownerAccountId: 'acc-owner',
    });

    await expect(
      service.createCareLog('acc-other', 'plant-1', {
        type: 'WATERING',
        performedAt: new Date(),
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('rejects completing a schedule that is already completed', async () => {
    const { prisma, service } = createMocks();
    (prisma.careSchedule.findUnique as jest.Mock).mockResolvedValue({
      id: 'sched-1',
      plantId: 'plant-1',
      status: CareScheduleStatus.COMPLETED,
      generatedNextScheduleId: null,
      plant: { ownerAccountId: 'acc-1' },
    });

    await expect(service.completeSchedule('acc-1', 'sched-1')).rejects.toThrow(
      ConflictException,
    );
  });

  it('completes a recurring schedule, creates CareLog, and generates next occurrence', async () => {
    const { prisma, invalidateOwnerCache, service } = createMocks();
    const futureDate = new Date(Date.now() + 3600_000);
    (prisma.careSchedule.findUnique as jest.Mock).mockResolvedValue({
      id: 'sched-1',
      plantId: 'plant-1',
      type: CareType.WATERING,
      scheduledAt: futureDate,
      recurrenceType: RecurrenceType.DAILY,
      recurrenceIntervalDays: null,
      status: CareScheduleStatus.PENDING,
      notes: 'Regar pela manhã',
      generatedNextScheduleId: null,
      plant: { ownerAccountId: 'acc-1' },
    });

    (prisma.$transaction as jest.Mock).mockImplementation(
      async (cb: (tx: PrismaService) => Promise<unknown>) => cb(prisma),
    );
    (prisma.careLog.create as jest.Mock).mockResolvedValue({ id: 'log-1' });
    (prisma.careSchedule.create as jest.Mock).mockResolvedValue({
      id: 'sched-2',
      status: CareScheduleStatus.PENDING,
    });
    (prisma.careSchedule.update as jest.Mock).mockResolvedValue({
      id: 'sched-1',
      status: CareScheduleStatus.COMPLETED,
      generatedNextScheduleId: 'sched-2',
    });

    const result = await service.completeSchedule('acc-1', 'sched-1');

    expect(result.careLog.id).toBe('log-1');
    expect(result.nextSchedule?.id).toBe('sched-2');
    expect(result.completedSchedule.status).toBe(CareScheduleStatus.COMPLETED);
    expect(invalidateOwnerCache).toHaveBeenCalledWith('acc-1');
  });

  it('marks overdue and today tasks accurately in getTodayAndOverdue', async () => {
    const { prisma, service } = createMocks();
    const referenceNow = new Date('2026-12-07T15:00:00.000Z');
    (prisma.careSchedule.findMany as jest.Mock).mockResolvedValue([
      {
        id: 's-overdue',
        plantId: 'p-1',
        plant: { name: 'Monstera' },
        type: CareType.WATERING,
        scheduledAt: new Date('2026-12-06T10:00:00.000Z'),
        recurrenceType: RecurrenceType.NONE,
        recurrenceIntervalDays: null,
        status: CareScheduleStatus.PENDING,
        notes: null,
      },
      {
        id: 's-today',
        plantId: 'p-2',
        plant: { name: 'Jiboia' },
        type: CareType.FERTILIZING,
        scheduledAt: new Date('2026-12-07T18:00:00.000Z'),
        recurrenceType: RecurrenceType.NONE,
        recurrenceIntervalDays: null,
        status: CareScheduleStatus.PENDING,
        notes: null,
      },
    ]);

    const result = await service.getTodayAndOverdue('acc-1', 0, referenceNow);

    expect(result.summary).toEqual({
      total: 2,
      overdueCount: 1,
      todayCount: 1,
    });
    expect(result.items[0].isOverdue).toBe(true);
    expect(result.items[1].isOverdue).toBe(false);
  });
});
