import { Module } from '@nestjs/common';
import { PLANT_HEALTH_EVALUATOR_PORT } from './contracts/plant-health-evaluator.port';
import { PlantsController } from './plants.controller';
import { DefaultPlantHealthEvaluatorService } from './services/default-plant-health-evaluator.service';
import { PlantsService } from './services/plants.service';

@Module({
  controllers: [PlantsController],
  providers: [
    PlantsService,
    DefaultPlantHealthEvaluatorService,
    {
      provide: PLANT_HEALTH_EVALUATOR_PORT,
      useExisting: DefaultPlantHealthEvaluatorService,
    },
  ],
  exports: [PlantsService],
})
export class PlantsModule {}
