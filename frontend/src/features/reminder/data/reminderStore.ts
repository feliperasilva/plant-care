import { useSyncExternalStore } from 'react';

import { PLANT_OPTIONS } from './reminderOptions';
import type { CareType, CustomRecurrenceConfig, RecurrenceType, ReminderDraft } from '../types';

export interface SavedReminder {
  id: string;
  scheduleId?: string;
  notificationId?: string | null;
  plantId: string;
  plantName: string;
  careType: CareType;
  dateIso: string;
  timeHour: number;
  timeMinute: number;
  recurrence: RecurrenceType;
  customRecurrence: CustomRecurrenceConfig;
  notificationsEnabled: boolean;
  createdAt: string;
}

type Listener = () => void;

const listeners = new Set<Listener>();

let reminders: SavedReminder[] = [];

function emitChange() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): SavedReminder[] {
  return reminders;
}

export function addSavedReminder(
  draft: ReminderDraft,
  meta?: {
    plantName?: string;
    scheduleId?: string;
    notificationId?: string | null;
  }
): SavedReminder {
  const fallbackPlant = PLANT_OPTIONS.find((item) => item.id === draft.plantId);
  const newReminder: SavedReminder = {
    id: meta?.scheduleId ?? `rem-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    scheduleId: meta?.scheduleId,
    notificationId: meta?.notificationId ?? null,
    plantId: draft.plantId,
    plantName: meta?.plantName ?? fallbackPlant?.name ?? 'Planta',
    careType: draft.careType,
    dateIso: draft.date.toISOString(),
    timeHour: draft.timeHour,
    timeMinute: draft.timeMinute,
    recurrence: draft.recurrence,
    customRecurrence: { ...draft.customRecurrence },
    notificationsEnabled: draft.notificationsEnabled,
    createdAt: new Date().toISOString(),
  };

  reminders = [newReminder, ...reminders.filter((item) => item.id !== newReminder.id)];
  emitChange();
  return newReminder;
}

export function syncRemindersFromBackend(incoming: SavedReminder[]): void {
  const previousById = new Map(reminders.map((item) => [item.id, item]));
  reminders = incoming.map((item) => {
    const previous = previousById.get(item.id);
    if (!previous) {
      return item;
    }
    return {
      ...item,
      notificationId: previous.notificationId ?? item.notificationId,
      notificationsEnabled: previous.notificationsEnabled,
    };
  });
  emitChange();
}

export function setReminderNotificationState(
  reminderId: string,
  notificationsEnabled: boolean,
  notificationId: string | null
): void {
  reminders = reminders.map((item) =>
    item.id === reminderId
      ? { ...item, notificationsEnabled, notificationId }
      : item
  );
  emitChange();
}

export function toggleReminderNotification(reminderId: string): void {
  reminders = reminders.map((item) =>
    item.id === reminderId
      ? { ...item, notificationsEnabled: !item.notificationsEnabled }
      : item
  );
  emitChange();
}

export function removeSavedReminder(reminderId: string): void {
  reminders = reminders.filter((item) => item.id !== reminderId);
  emitChange();
}

export function useSavedReminders(): SavedReminder[] {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
