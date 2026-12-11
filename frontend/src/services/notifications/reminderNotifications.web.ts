import type { CareType, CustomRecurrenceConfig, RecurrenceType } from '@/features/reminder/types';

const CARE_ACTION_LABELS: Record<CareType, string> = {
  water: 'Hora de regar',
  fertilize: 'Hora de adubar',
  prune: 'Hora de podar',
};

const MAX_TIMEOUT_MS = 2_147_483_647;
const scheduledTimers = new Map<string, number>();

function getIntervalMs(
  recurrence: RecurrenceType,
  customRecurrence: CustomRecurrenceConfig
): number | null {
  const dayMs = 24 * 60 * 60 * 1000;
  switch (recurrence) {
    case 'daily':
      return dayMs;
    case 'weekly':
      return 7 * dayMs;
    case 'custom': {
      const base = Math.max(1, Math.floor(customRecurrence.interval || 1));
      const days = customRecurrence.unit === 'weeks' ? base * 7 : base;
      return days * dayMs;
    }
    case 'none':
      return null;
  }
}

export async function ensureNotificationPermission(): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }

  if (window.Notification.permission === 'granted') {
    return true;
  }

  if (window.Notification.permission === 'denied') {
    return false;
  }

  const result = await window.Notification.requestPermission();
  return result === 'granted';
}

export async function scheduleReminderNotification(params: {
  plantName: string;
  careType: CareType;
  scheduledAt: Date;
  recurrence: RecurrenceType;
  customRecurrence: CustomRecurrenceConfig;
}): Promise<string | null> {
  const hasPermission = await ensureNotificationPermission();
  if (!hasPermission || typeof window === 'undefined') {
    return null;
  }

  const title = `${CARE_ACTION_LABELS[params.careType]} ${params.plantName}`;
  const body = 'Lembrete de cuidado agendado no PlantCare.';
  const now = Date.now();
  const rawDelay = params.scheduledAt.getTime() - now;
  const initialDelay = rawDelay > 2000 ? rawDelay : 5000;
  const cappedDelay = Math.min(initialDelay, MAX_TIMEOUT_MS);
  const intervalMs = getIntervalMs(params.recurrence, params.customRecurrence);

  const id = `web-notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  const scheduleNext = (delay: number) => {
    const timerId = window.setTimeout(() => {
      try {
        new window.Notification(title, { body });
      } catch {
        // Ignore browser notification presentation errors.
      }

      if (intervalMs && scheduledTimers.has(id)) {
        scheduleNext(Math.min(intervalMs, MAX_TIMEOUT_MS));
      } else {
        scheduledTimers.delete(id);
      }
    }, delay);

    scheduledTimers.set(id, timerId);
  };

  scheduleNext(cappedDelay);
  return id;
}

export async function cancelReminderNotification(
  notificationId: string | null | undefined
): Promise<void> {
  if (typeof window === 'undefined' || !notificationId) {
    return;
  }

  const timerId = scheduledTimers.get(notificationId);
  if (timerId !== undefined) {
    window.clearTimeout(timerId);
    scheduledTimers.delete(notificationId);
  }
}
