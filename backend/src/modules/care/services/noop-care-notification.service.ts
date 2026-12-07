import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import {
  CareNotificationPreparationResult,
  CareReminderNotificationPayload,
  CareReminderNotificationPort,
} from '../contracts/care-notification.port';

/**
 * Checks client notification preference and exposes integration status
 * without simulating push delivery until Expo/FCM worker is configured.
 */
@Injectable()
export class NoopCareNotificationService implements CareReminderNotificationPort {
  constructor(private readonly prisma: PrismaService) {}

  async prepareReminder(
    payload: CareReminderNotificationPayload,
  ): Promise<CareNotificationPreparationResult> {
    const preferences = await this.prisma.clientPreferences.findUnique({
      where: { accountId: payload.accountId },
      select: { notificationsEnabled: true },
    });

    if (preferences && !preferences.notificationsEnabled) {
      return {
        eligible: false,
        reason: 'Client notifications preference is disabled',
      };
    }

    return {
      eligible: true,
      reason: 'Pending external push notification infrastructure (Expo/FCM)',
    };
  }
}
