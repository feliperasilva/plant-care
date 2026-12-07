import { Module } from '@nestjs/common';
import { PlantsModule } from '../plants/plants.module';
import { CareController } from './care.controller';
import { CARE_NOTIFICATION_PORT } from './contracts/care-notification.port';
import { CareService } from './services/care.service';
import { NoopCareNotificationService } from './services/noop-care-notification.service';

@Module({
  imports: [PlantsModule],
  controllers: [CareController],
  providers: [
    CareService,
    NoopCareNotificationService,
    {
      provide: CARE_NOTIFICATION_PORT,
      useExisting: NoopCareNotificationService,
    },
  ],
  exports: [CareService],
})
export class CareModule {}
