import { Injectable } from '@nestjs/common';
import { CareScheduleStatus } from '@prisma/client';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import { getDayBoundsForOffset } from '../../care/services/care-date.util';
import {
  PlantHealthEvaluatorPort,
  PlantHealthStatus,
} from '../contracts/plant-health-evaluator.port';

/**
 * Classifies plants as NEEDS_CARE when they have pending schedules due today or overdue.
 */
@Injectable()
export class ScheduleBasedPlantHealthEvaluatorService implements PlantHealthEvaluatorPort {
  constructor(private readonly prisma: PrismaService) {}

  async evaluateMany(
    plantIds: string[],
  ): Promise<Record<string, PlantHealthStatus>> {
    const statuses: Record<string, PlantHealthStatus> = {};
    if (plantIds.length === 0) {
      return statuses;
    }

    for (const id of plantIds) {
      statuses[id] = 'HEALTHY';
    }

    const { endOfToday } = getDayBoundsForOffset(new Date(), 0);
    const pendingDue = await this.prisma.careSchedule.findMany({
      where: {
        plantId: { in: plantIds },
        status: CareScheduleStatus.PENDING,
        scheduledAt: { lte: endOfToday },
      },
      select: { plantId: true },
      distinct: ['plantId'],
    });

    for (const item of pendingDue) {
      statuses[item.plantId] = 'NEEDS_CARE';
    }

    return statuses;
  }
}
