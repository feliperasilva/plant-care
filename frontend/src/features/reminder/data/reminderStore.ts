import { useSyncExternalStore } from 'react';

import { PLANT_OPTIONS } from './reminderOptions';
import type { CareType, CustomRecurrenceConfig, RecurrenceType, ReminderDraft } from '../types';

export interface SavedReminder {
  id: string;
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

function createInitialSeedReminders(): SavedReminder[] {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);

  return [
    {
      id: 'seed-1',
      plantId: 'monstera',
      plantName: 'Costela-de-adão',
      careType: 'water',
      dateIso: tomorrow.toISOString(),
      timeHour: 8,
      timeMinute: 0,
      recurrence: 'weekly',
      customRecurrence: { interval: 3, unit: 'days' },
      notificationsEnabled: true,
      createdAt: new Date().toISOString(),
    },
  ];
}

let reminders: SavedReminder[] = createInitialSeedReminders();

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

export function addSavedReminder(draft: ReminderDraft): SavedReminder {
  const plant = PLANT_OPTIONS.find((item) => item.id === draft.plantId);
  const newReminder: SavedReminder = {
    id: `rem-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    plantId: draft.plantId,
    plantName: plant?.name ?? 'Planta',
    careType: draft.careType,
    dateIso: draft.date.toISOString(),
    timeHour: draft.timeHour,
    timeMinute: draft.timeMinute,
    recurrence: draft.recurrence,
    customRecurrence: { ...draft.customRecurrence },
    notificationsEnabled: draft.notificationsEnabled,
    createdAt: new Date().toISOString(),
  };

  reminders = [newReminder, ...reminders];
  emitChange();
  return newReminder;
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
