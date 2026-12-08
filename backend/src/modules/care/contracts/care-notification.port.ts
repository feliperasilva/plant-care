import { CareType } from '@prisma/client';

export const CARE_NOTIFICATION_PORT = Symbol('CARE_NOTIFICATION_PORT');

export interface CareReminderNotificationPayload {
  scheduleId: string;
  plantId: string;
  plantName: string;
  accountId: string;
  careType: CareType;
  scheduledAt: Date;
}

export interface CareNotificationPreparationResult {
  eligible: boolean;
  reason: string;
}

/**
 * Integration point for scheduling/dispatching push reminders (DIP).
 */
export interface CareReminderNotificationPort {
  prepareReminder(
    payload: CareReminderNotificationPayload,
  ): Promise<CareNotificationPreparationResult>;
}
