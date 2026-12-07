export type PlantHealthStatus = 'HEALTHY' | 'NEEDS_CARE';

export type PlantHealthFilter = 'ALL' | PlantHealthStatus;

export const PLANT_HEALTH_EVALUATOR_PORT = Symbol(
  'PLANT_HEALTH_EVALUATOR_PORT',
);

/**
 * Evaluates plant health classification based on care/schedule rules (DIP + OCP).
 */
export interface PlantHealthEvaluatorPort {
  evaluateMany(plantIds: string[]): Promise<Record<string, PlantHealthStatus>>;
}
