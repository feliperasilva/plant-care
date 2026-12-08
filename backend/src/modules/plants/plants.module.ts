import { Module } from '@nestjs/common';
import { PLANT_HEALTH_EVALUATOR_PORT } from './contracts/plant-health-evaluator.port';
import { PlantsController } from './plants.controller';
import { PlantsService } from './services/plants.service';
import { ScheduleBasedPlantHealthEvaluatorService } from './services/schedule-based-plant-health-evaluator.service';

@Module({
  controllers: [PlantsController],
  providers: [
    PlantsService,
    ScheduleBasedPlantHealthEvaluatorService,
    {
      provide: PLANT_HEALTH_EVALUATOR_PORT,
      useExisting: ScheduleBasedPlantHealthEvaluatorService,
    },
  ],
  exports: [PlantsService],
})
export class PlantsModule {}
