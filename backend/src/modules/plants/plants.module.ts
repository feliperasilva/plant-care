import { Module } from '@nestjs/common';
import { PLANT_CARE_ADVISOR_PORT } from './contracts/plant-care-advisor.port';
import { PLANT_HEALTH_EVALUATOR_PORT } from './contracts/plant-health-evaluator.port';
import { PLANT_IDENTIFIER_PORT } from './contracts/plant-identifier.port';
import { PlantsController } from './plants.controller';
import { CompositePlantCareAdvisorService } from './services/composite-plant-care-advisor.service';
import { GeminiPlantCareAdvisorService } from './services/gemini-plant-care-advisor.service';
import { PlantNetPlantIdentifierService } from './services/plantnet-plant-identifier.service';
import { PlantsService } from './services/plants.service';
import { ScheduleBasedPlantHealthEvaluatorService } from './services/schedule-based-plant-health-evaluator.service';

@Module({
  controllers: [PlantsController],
  providers: [
    PlantsService,
    ScheduleBasedPlantHealthEvaluatorService,
    PlantNetPlantIdentifierService,
    GeminiPlantCareAdvisorService,
    CompositePlantCareAdvisorService,
    {
      provide: PLANT_HEALTH_EVALUATOR_PORT,
      useExisting: ScheduleBasedPlantHealthEvaluatorService,
    },
    {
      provide: PLANT_IDENTIFIER_PORT,
      useExisting: PlantNetPlantIdentifierService,
    },
    {
      provide: PLANT_CARE_ADVISOR_PORT,
      useExisting: CompositePlantCareAdvisorService,
    },
  ],
  exports: [PlantsService],
})
export class PlantsModule {}
