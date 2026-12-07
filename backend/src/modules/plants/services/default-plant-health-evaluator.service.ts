import { Injectable } from '@nestjs/common';
import {
  PlantHealthEvaluatorPort,
  PlantHealthStatus,
} from '../contracts/plant-health-evaluator.port';

/**
 * Default evaluator until the care/reminders module is implemented (Etapa 04).
 */
@Injectable()
export class DefaultPlantHealthEvaluatorService implements PlantHealthEvaluatorPort {
  evaluateMany(plantIds: string[]): Promise<Record<string, PlantHealthStatus>> {
    const statuses: Record<string, PlantHealthStatus> = {};
    for (const id of plantIds) {
      statuses[id] = 'HEALTHY';
    }

    return Promise.resolve(statuses);
  }
}
