import {
  AndroidImportance,
  cancelScheduledNotificationAsync,
  getPermissionsAsync,
  IosAuthorizationStatus,
  requestPermissionsAsync,
  SchedulableTriggerInputTypes,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
  type NotificationTriggerInput,
} from 'expo-notifications';
import { Platform } from 'react-native';

import type { CareType, CustomRecurrenceConfig, RecurrenceType } from '@/features/reminder/types';

const CARE_CHANNEL_ID = 'care-reminders';

if (Platform.OS !== 'web') {
  setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

const CARE_ACTION_LABELS: Record<CareType, string> = {
  water: 'Hora de regar',
  fertilize: 'Hora de adubar',
  prune: 'Hora de podar',
};

function getIntervalDays(
  recurrence: RecurrenceType,
  customRecurrence: CustomRecurrenceConfig
): number | null {
  switch (recurrence) {
    case 'daily':
      return 1;
    case 'weekly':
      return 7;
    case 'custom': {
      const base = Math.max(1, Math.floor(customRecurrence.interval || 1));
      return customRecurrence.unit === 'weeks' ? base * 7 : base;
    }
    case 'none':
      return null;
  }
}

async function ensureAndroidChannel(): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return false;
  }

  try {
    await setNotificationChannelAsync(CARE_CHANNEL_ID, {
      name: 'Lembretes de cuidado',
      importance: AndroidImportance.HIGH,
      sound: 'default',
    });
    return true;
  } catch (error) {
    console.warn('Could not configure custom Android notification channel:', error);
    return false;
  }
}

export async function ensureNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') {
    return false;
  }

  const current = await getPermissionsAsync();
  if (
    current.granted ||
    current.ios?.status === IosAuthorizationStatus.PROVISIONAL
  ) {
    return true;
  }

  const requested = await requestPermissionsAsync({
    ios: {
      allowAlert: true,
      allowBadge: true,
      allowSound: true,
    },
  });

  return (
    requested.granted ||
    requested.ios?.status === IosAuthorizationStatus.PROVISIONAL
  );
}

function buildTrigger(params: {
  scheduledAt: Date;
  recurrence: RecurrenceType;
  customRecurrence: CustomRecurrenceConfig;
  useCustomChannel: boolean;
}): NotificationTriggerInput {
  const androidProps =
    Platform.OS === 'android'
      ? {
          delivery: 'alarmClock' as const,
          ...(params.useCustomChannel ? { channelId: CARE_CHANNEL_ID } : {}),
        }
      : {};
  const channelProps = params.useCustomChannel ? { channelId: CARE_CHANNEL_ID } : {};
  const hour = params.scheduledAt.getHours();
  const minute = params.scheduledAt.getMinutes();

  if (params.recurrence === 'daily') {
    return {
      type: SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      ...androidProps,
    };
  }

  if (params.recurrence === 'weekly') {
    return {
      type: SchedulableTriggerInputTypes.WEEKLY,
      weekday: params.scheduledAt.getDay() + 1,
      hour,
      minute,
      ...androidProps,
    };
  }

  if (params.recurrence === 'custom') {
    const intervalDays = getIntervalDays(params.recurrence, params.customRecurrence) ?? 1;
    return {
      type: SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: intervalDays * 24 * 60 * 60,
      repeats: true,
      ...channelProps,
    };
  }

  const targetDate =
    params.scheduledAt.getTime() > Date.now() + 2000
      ? params.scheduledAt
      : new Date(Date.now() + 5000);

  return {
    type: SchedulableTriggerInputTypes.DATE,
    date: targetDate,
    ...androidProps,
  };
}

export async function scheduleReminderNotification(params: {
  plantName: string;
  careType: CareType;
  scheduledAt: Date;
  recurrence: RecurrenceType;
  customRecurrence: CustomRecurrenceConfig;
}): Promise<string | null> {
  if (Platform.OS === 'web') {
    return null;
  }

  const hasPermission = await ensureNotificationPermission();
  if (!hasPermission) {
    return null;
  }

  const useCustomChannel = await ensureAndroidChannel();
  const title = `${CARE_ACTION_LABELS[params.careType]} ${params.plantName}`;
  const body = `Lembrete de cuidado agendado no PlantCare.`;
  const trigger = buildTrigger({
    ...params,
    useCustomChannel,
  });

  return scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: 'default',
    },
    trigger,
  });
}

export async function cancelReminderNotification(
  notificationId: string | null | undefined
): Promise<void> {
  if (Platform.OS === 'web' || !notificationId) {
    return;
  }

  try {
    await cancelScheduledNotificationAsync(notificationId);
  } catch {
    // Ignore already-fired or unknown notification identifiers.
  }
}
