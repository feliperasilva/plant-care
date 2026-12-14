import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

import {
  cancelReminderNotification,
  scheduleReminderNotification,
} from '@/services/notifications/reminderNotifications';
import type { CareLogType, CareScheduleDto } from '@/services/plants/plantsApi';

import { PLANT_OPTIONS } from './reminderOptions';
import type { CareType, CustomRecurrenceConfig, RecurrenceType, ReminderDraft } from '../types';

export interface SavedReminder {
  id: string;
  scheduleId?: string;
  notificationId?: string | null;
  status?: 'PENDING' | 'COMPLETED';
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

const NOTIFICATION_STATE_STORAGE_KEY = 'plantcare.reminder.notifications';
const REMINDERS_CACHE_STORAGE_KEY = 'plantcare.reminder.cache';

interface PersistedNotificationState {
  enabled: boolean;
  notificationId: string | null;
}

type NotificationStateMap = Record<string, PersistedNotificationState>;

type Listener = () => void;

const listeners = new Set<Listener>();

let reminders: SavedReminder[] = [];
let cachedNotificationStates: NotificationStateMap | null = null;
let storageQueue: Promise<unknown> = Promise.resolve();
let hasHydratedCache = false;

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

function enqueueStorageOp<T>(task: () => Promise<T>): Promise<T> {
  const next = storageQueue.then(task, task);
  storageQueue = next.catch(() => undefined);
  return next;
}

async function readStorageValue(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(key);
    }
    return null;
  }

  return SecureStore.getItemAsync(key);
}

async function writeStorageValue(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, value);
    }
    return;
  }

  await SecureStore.setItemAsync(key, value);
}

function parseNotificationStates(raw: string | null): NotificationStateMap {
  if (!raw) {
    return {};
  }

  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const sanitized: NotificationStateMap = {};
    if (!parsed || typeof parsed !== 'object') {
      return sanitized;
    }

    for (const [id, entry] of Object.entries(parsed)) {
      if (!entry || typeof entry !== 'object') {
        continue;
      }
      const candidate = entry as {
        e?: unknown;
        n?: unknown;
        enabled?: unknown;
        notificationId?: unknown;
      };
      const rawEnabled = candidate.e !== undefined ? candidate.e : candidate.enabled;
      const rawNotificationId =
        candidate.n !== undefined ? candidate.n : candidate.notificationId;
      sanitized[id] = {
        enabled: typeof rawEnabled === 'boolean' ? rawEnabled : true,
        notificationId: typeof rawNotificationId === 'string' ? rawNotificationId : null,
      };
    }
    return sanitized;
  } catch {
    return {};
  }
}

function serializeNotificationStates(states: NotificationStateMap): string {
  const compact: Record<string, { e: boolean; n: string | null }> = {};
  for (const [id, state] of Object.entries(states)) {
    compact[id] = {
      e: state.enabled,
      n: state.notificationId ?? null,
    };
  }
  return JSON.stringify(compact);
}

async function loadNotificationStatesUnlocked(): Promise<NotificationStateMap> {
  if (cachedNotificationStates) {
    return cachedNotificationStates;
  }

  try {
    const raw = await readStorageValue(NOTIFICATION_STATE_STORAGE_KEY);
    cachedNotificationStates = parseNotificationStates(raw);
    return cachedNotificationStates;
  } catch {
    cachedNotificationStates = {};
    return cachedNotificationStates;
  }
}

async function persistRemindersCacheUnlocked(items: SavedReminder[]): Promise<void> {
  try {
    await writeStorageValue(REMINDERS_CACHE_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore cache write errors (e.g., SecureStore 2KB limit on large lists).
  }
}

function scheduleNotificationStateUpdate(
  reminderId: string,
  state: PersistedNotificationState | null
): void {
  void enqueueStorageOp(async () => {
    try {
      const current = { ...(await loadNotificationStatesUnlocked()) };
      if (state === null) {
        delete current[reminderId];
      } else {
        current[reminderId] = state;
      }
      cachedNotificationStates = current;
      await writeStorageValue(
        NOTIFICATION_STATE_STORAGE_KEY,
        serializeNotificationStates(current)
      );
      await persistRemindersCacheUnlocked(reminders);
    } catch {
      // Ignore storage write errors so reminder UI stays responsive.
    }
  });
}

export async function hydrateSavedReminders(): Promise<SavedReminder[]> {
  if (hasHydratedCache && reminders.length > 0) {
    return reminders;
  }

  return enqueueStorageOp(async () => {
    hasHydratedCache = true;
    const states = await loadNotificationStatesUnlocked();

    if (reminders.length > 0) {
      return reminders;
    }

    try {
      const rawCache = await readStorageValue(REMINDERS_CACHE_STORAGE_KEY);
      if (!rawCache) {
        return reminders;
      }

      const parsed = JSON.parse(rawCache);
      if (!Array.isArray(parsed)) {
        return reminders;
      }

      reminders = parsed
        .filter((item): item is SavedReminder => Boolean(item && typeof item.id === 'string'))
        .map((item) => {
          const persisted = states[item.id];
          if (!persisted) {
            return item;
          }
          return {
            ...item,
            notificationsEnabled: persisted.enabled,
            notificationId: persisted.notificationId,
          };
        });
      emitChange();
    } catch {
      // Ignore malformed cache and wait for backend sync.
    }

    return reminders;
  });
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
  const id = meta?.scheduleId ?? `rem-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const existing = reminders.find((item) => item.id === id);
  const nextNotificationId = meta?.notificationId ?? null;

  if (existing?.notificationId && existing.notificationId !== nextNotificationId) {
    void cancelReminderNotification(existing.notificationId);
  }

  const newReminder: SavedReminder = {
    id,
    scheduleId: meta?.scheduleId,
    notificationId: nextNotificationId,
    plantId: draft.plantId,
    plantName: meta?.plantName ?? fallbackPlant?.name ?? 'Planta',
    careType: draft.careType,
    dateIso: draft.date.toISOString(),
    timeHour: draft.timeHour,
    timeMinute: draft.timeMinute,
    recurrence: draft.recurrence,
    customRecurrence: { ...draft.customRecurrence },
    notificationsEnabled: draft.notificationsEnabled,
    status: 'PENDING',
    createdAt: new Date().toISOString(),
  };

  reminders = [newReminder, ...reminders.filter((item) => item.id !== newReminder.id)];
  scheduleNotificationStateUpdate(newReminder.id, {
    enabled: newReminder.notificationsEnabled,
    notificationId: newReminder.notificationId ?? null,
  });
  emitChange();
  return newReminder;
}

export function updateSavedReminder(
  reminderId: string,
  draft: ReminderDraft,
  meta?: {
    plantName?: string;
    notificationId?: string | null;
  }
): SavedReminder | null {
  const existing = reminders.find(
    (item) => item.id === reminderId || item.scheduleId === reminderId
  );
  if (!existing) {
    return null;
  }

  const nextNotificationId =
    meta && 'notificationId' in meta
      ? (meta.notificationId ?? null)
      : (existing.notificationId ?? null);

  if (existing.notificationId && existing.notificationId !== nextNotificationId) {
    void cancelReminderNotification(existing.notificationId);
  }

  const updated: SavedReminder = {
    ...existing,
    plantId: draft.plantId,
    plantName: meta?.plantName ?? existing.plantName,
    careType: draft.careType,
    dateIso: draft.date.toISOString(),
    timeHour: draft.timeHour,
    timeMinute: draft.timeMinute,
    recurrence: draft.recurrence,
    customRecurrence: { ...draft.customRecurrence },
    notificationsEnabled: draft.notificationsEnabled,
    notificationId: nextNotificationId,
  };

  reminders = reminders.map((item) => (item.id === existing.id ? updated : item));
  scheduleNotificationStateUpdate(existing.id, {
    enabled: updated.notificationsEnabled,
    notificationId: updated.notificationId ?? null,
  });
  emitChange();
  return updated;
}

export async function syncRemindersFromBackend(incoming: SavedReminder[]): Promise<void> {
  return enqueueStorageOp(async () => {
    const persistedById = await loadNotificationStatesUnlocked();
    const previousById = new Map(reminders.map((item) => [item.id, item]));
    const incomingIds = new Set(incoming.map((item) => item.id));

    // Cancel any orphaned local notifications for reminders removed on the backend.
    const orphanedNotificationIds = new Set<string>();
    for (const prev of reminders) {
      if (!incomingIds.has(prev.id) && prev.notificationId) {
        orphanedNotificationIds.add(prev.notificationId);
      }
    }
    for (const [persistedId, persistedState] of Object.entries(persistedById)) {
      if (!incomingIds.has(persistedId) && persistedState.notificationId) {
        orphanedNotificationIds.add(persistedState.notificationId);
      }
    }
    if (orphanedNotificationIds.size > 0) {
      await Promise.allSettled(
        Array.from(orphanedNotificationIds).map((id) => cancelReminderNotification(id))
      );
    }

    const nextPersisted: NotificationStateMap = {};
    reminders = incoming.map((item) => {
      const previous = previousById.get(item.id);
      const persisted = persistedById[item.id];
      const resolvedEnabled =
        previous !== undefined
          ? previous.notificationsEnabled
          : persisted !== undefined
            ? persisted.enabled
            : item.notificationsEnabled;
      const resolvedNotificationId =
        previous !== undefined
          ? (previous.notificationId ?? null)
          : persisted !== undefined
            ? persisted.notificationId
            : (item.notificationId ?? null);

      nextPersisted[item.id] = {
        enabled: resolvedEnabled,
        notificationId: resolvedNotificationId,
      };

      return {
        ...item,
        notificationId: resolvedNotificationId,
        notificationsEnabled: resolvedEnabled,
      };
    });

    cachedNotificationStates = nextPersisted;
    try {
      await writeStorageValue(
        NOTIFICATION_STATE_STORAGE_KEY,
        serializeNotificationStates(nextPersisted)
      );
    } catch {
      // Ignore storage write errors.
    }
    await persistRemindersCacheUnlocked(reminders);

    emitChange();
  });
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
  scheduleNotificationStateUpdate(reminderId, {
    enabled: notificationsEnabled,
    notificationId,
  });
  emitChange();
}

export function toggleReminderNotification(reminderId: string): void {
  let updatedState: PersistedNotificationState | null = null;
  reminders = reminders.map((item) => {
    if (item.id !== reminderId) {
      return item;
    }
    const nextEnabled = !item.notificationsEnabled;
    updatedState = {
      enabled: nextEnabled,
      notificationId: item.notificationId ?? null,
    };
    return { ...item, notificationsEnabled: nextEnabled };
  });
  if (updatedState) {
    scheduleNotificationStateUpdate(reminderId, updatedState);
  }
  emitChange();
}

export function removeSavedReminder(reminderId: string): void {
  reminders = reminders.filter((item) => item.id !== reminderId);
  scheduleNotificationStateUpdate(reminderId, null);
  emitChange();
}

function mapApiCareTypeToReminder(type: CareLogType): CareType {
  switch (type) {
    case 'FERTILIZING':
      return 'fertilize';
    case 'PRUNING':
      return 'prune';
    default:
      return 'water';
  }
}

function mapApiRecurrenceToReminder(recurrenceType: string): RecurrenceType {
  switch (recurrenceType) {
    case 'DAILY':
      return 'daily';
    case 'WEEKLY':
      return 'weekly';
    case 'CUSTOM_DAYS':
      return 'custom';
    default:
      return 'none';
  }
}

export async function syncCompletedScheduleNotification(params: {
  completedScheduleId: string;
  nextSchedule: CareScheduleDto | null;
  plantName: string;
}): Promise<void> {
  await hydrateSavedReminders();

  let previousNotificationId: string | null = null;
  let wasEnabled = true;

  await enqueueStorageOp(async () => {
    const states = await loadNotificationStatesUnlocked();
    const inMemory = reminders.find(
      (item) =>
        item.id === params.completedScheduleId || item.scheduleId === params.completedScheduleId
    );
    const persisted = states[params.completedScheduleId];

    previousNotificationId =
      inMemory !== undefined
        ? (inMemory.notificationId ?? null)
        : persisted !== undefined
          ? persisted.notificationId
          : null;
    wasEnabled =
      inMemory !== undefined
        ? inMemory.notificationsEnabled
        : persisted !== undefined
          ? persisted.enabled
          : true;
  });

  if (previousNotificationId) {
    await cancelReminderNotification(previousNotificationId);
  }

  const hasInMemory = reminders.some(
    (item) =>
      item.id === params.completedScheduleId || item.scheduleId === params.completedScheduleId
  );
  if (hasInMemory) {
    reminders = reminders.map((item) =>
      item.id === params.completedScheduleId || item.scheduleId === params.completedScheduleId
        ? { ...item, status: 'COMPLETED', notificationId: null }
        : item
    );
    scheduleNotificationStateUpdate(params.completedScheduleId, {
      enabled: wasEnabled,
      notificationId: null,
    });
    emitChange();
  } else {
    scheduleNotificationStateUpdate(params.completedScheduleId, {
      enabled: wasEnabled,
      notificationId: null,
    });
  }

  if (!params.nextSchedule) {
    return;
  }

  const scheduledDate = new Date(params.nextSchedule.scheduledAt);
  const careType = mapApiCareTypeToReminder(params.nextSchedule.type);
  const recurrence = mapApiRecurrenceToReminder(params.nextSchedule.recurrenceType);
  const intervalDays = params.nextSchedule.recurrenceIntervalDays ?? 3;
  const isWholeWeeks =
    params.nextSchedule.recurrenceType === 'CUSTOM_DAYS' &&
    intervalDays >= 7 &&
    intervalDays % 7 === 0;
  const customRecurrence: CustomRecurrenceConfig = isWholeWeeks
    ? { interval: intervalDays / 7, unit: 'weeks' }
    : { interval: intervalDays, unit: 'days' };

  let nextNotificationId: string | null = null;
  if (wasEnabled) {
    try {
      nextNotificationId = await scheduleReminderNotification({
        plantName: params.plantName,
        careType,
        scheduledAt: scheduledDate,
        recurrence,
        customRecurrence,
      });
    } catch {
      nextNotificationId = null;
    }
  }

  addSavedReminder(
    {
      plantId: params.nextSchedule.plantId,
      careType,
      date: scheduledDate,
      timeHour: scheduledDate.getHours(),
      timeMinute: scheduledDate.getMinutes(),
      recurrence,
      customRecurrence,
      notificationsEnabled: wasEnabled,
    },
    {
      plantName: params.plantName,
      scheduleId: params.nextSchedule.id,
      notificationId: nextNotificationId,
    }
  );
}

export function useSavedReminders(): SavedReminder[] {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
