import { Module } from '@nestjs/common';
import { PLANT_HEALTH_EVALUATOR_PORT } from './contracts/plant-health-evaluator.port';
import { PLANT_IDENTIFIER_PORT } from './contracts/plant-identifier.port';
import { PlantsController } from './plants.controller';
import { PlantNetPlantIdentifierService } from './services/plantnet-plant-identifier.service';
import { PlantsService } from './services/plants.service';
import { ScheduleBasedPlantHealthEvaluatorService } from './services/schedule-based-plant-health-evaluator.service';

@Module({
  controllers: [PlantsController],
  providers: [
    PlantsService,
    ScheduleBasedPlantHealthEvaluatorService,
    PlantNetPlantIdentifierService,
    {
      provide: PLANT_HEALTH_EVALUATOR_PORT,
      useExisting: ScheduleBasedPlantHealthEvaluatorService,
    },
    {
      provide: PLANT_IDENTIFIER_PORT,
      useExisting: PlantNetPlantIdentifierService,
    },
  ],
  exports: [PlantsService],
})
export class PlantsModule {}
