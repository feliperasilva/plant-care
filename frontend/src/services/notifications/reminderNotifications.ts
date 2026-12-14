import {
  AndroidImportance,
  cancelScheduledNotificationAsync,
  getExactAlarmPermissionsAsync,
  getNotificationChannelAsync,
  getPermissionsAsync,
  IosAuthorizationStatus,
  requestExactAlarmPermissionsAsync,
  requestPermissionsAsync,
  SchedulableTriggerInputTypes,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
  type NotificationTriggerInput,
} from 'expo-notifications';
import { Platform } from 'react-native';

import type { CustomRecurrenceConfig, RecurrenceType } from '@/features/reminder/types';

import {
  buildReminderNotificationContent,
  type NotificationCareType,
} from './reminderMessages';

const CARE_CHANNEL_ID = 'care-reminders';
const CARE_CHANNEL_NAME = 'PlantCare — Cuidados';
const CARE_CHANNEL_DESCRIPTION = 'Lembretes para cuidar das suas plantas.';

let hasRequestedExactAlarmInSession = false;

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

async function ensureAndroidChannel(): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return false;
  }

  try {
    const existingChannel = await getNotificationChannelAsync(CARE_CHANNEL_ID);
    if (
      existingChannel &&
      existingChannel.name === CARE_CHANNEL_NAME &&
      existingChannel.description === CARE_CHANNEL_DESCRIPTION
    ) {
      return true;
    }

    await setNotificationChannelAsync(CARE_CHANNEL_ID, {
      name: CARE_CHANNEL_NAME,
      description: CARE_CHANNEL_DESCRIPTION,
      importance: existingChannel?.importance ?? AndroidImportance.HIGH,
      sound: existingChannel?.sound ?? 'default',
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

async function ensureAndroidExactAlarmPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return true;
  }

  try {
    const current = await getExactAlarmPermissionsAsync();
    if (current.granted) {
      return true;
    }

    if (!current.canAskAgain || hasRequestedExactAlarmInSession) {
      return false;
    }

    hasRequestedExactAlarmInSession = true;
    const requested = await requestExactAlarmPermissionsAsync();
    return requested.granted;
  } catch {
    return false;
  }
}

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

function buildTrigger(params: {
  scheduledAt: Date;
  recurrence: RecurrenceType;
  customRecurrence: CustomRecurrenceConfig;
  useCustomChannel: boolean;
  useExactAlarm: boolean;
}): NotificationTriggerInput {
  const androidProps =
    Platform.OS === 'android'
      ? {
          delivery: (params.useExactAlarm ? 'alarmClock' : 'bestEffort') as
            | 'alarmClock'
            | 'bestEffort',
          ...(params.useCustomChannel ? { channelId: CARE_CHANNEL_ID } : {}),
        }
      : {};
  const channelProps = params.useCustomChannel ? { channelId: CARE_CHANNEL_ID } : {};
  const hour = params.scheduledAt.getHours();
  const minute = params.scheduledAt.getMinutes();

  if (params.recurrence === 'daily') {
    const now = new Date();
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    const todayTriggerTime = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      hour,
      minute,
      0,
      0
    );

    // If today's occurrence was already completed early and next scheduledAt is a future day
    // before today's hour:minute has passed, schedule for the exact future date so it won't
    // fire again today.
    if (params.scheduledAt.getTime() > endOfToday.getTime() && now < todayTriggerTime) {
      return {
        type: SchedulableTriggerInputTypes.DATE,
        date: params.scheduledAt,
        ...androidProps,
      };
    }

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
  careType: NotificationCareType;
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
  const useExactAlarm =
    Platform.OS === 'android' && params.recurrence !== 'custom'
      ? await ensureAndroidExactAlarmPermission()
      : false;
  const content = {
    ...buildReminderNotificationContent({
      plantName: params.plantName,
      careType: params.careType,
    }),
    sound: 'default' as const,
    threadIdentifier: CARE_CHANNEL_ID,
  };
  const trigger = buildTrigger({
    ...params,
    useCustomChannel,
    useExactAlarm,
  });

  try {
    return await scheduleNotificationAsync({
      content,
      trigger,
    });
  } catch (error) {
    if (!useExactAlarm) {
      throw error;
    }

    const fallbackTrigger = buildTrigger({
      ...params,
      useCustomChannel,
      useExactAlarm: false,
    });
    return scheduleNotificationAsync({
      content,
      trigger: fallbackTrigger,
    });
  }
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
