import { RecurrenceType } from '@prisma/client';

const MS_PER_MINUTE = 60 * 1000;
const MS_PER_DAY = 24 * 60 * 60 * 1000;
const DAILY_INTERVAL_DAYS = 1;
const WEEKLY_INTERVAL_DAYS = 7;

export interface DayBounds {
  startOfToday: Date;
  endOfToday: Date;
}

/**
 * Calculates UTC boundaries for the current calendar day at a given UTC offset.
 */
export function getDayBoundsForOffset(
  now: Date,
  tzOffsetMinutes = 0,
): DayBounds {
  const offsetMs = tzOffsetMinutes * MS_PER_MINUTE;
  const shifted = new Date(now.getTime() + offsetMs);

  const startOfShiftedDayMs = Date.UTC(
    shifted.getUTCFullYear(),
    shifted.getUTCMonth(),
    shifted.getUTCDate(),
    0,
    0,
    0,
    0,
  );

  const startOfToday = new Date(startOfShiftedDayMs - offsetMs);
  const endOfToday = new Date(startOfToday.getTime() + MS_PER_DAY - 1);

  return { startOfToday, endOfToday };
}

/**
 * Computes the next future occurrence preserving the original scheduled time-of-day.
 */
export function calculateNextOccurrence(
  scheduledAt: Date,
  recurrenceType: RecurrenceType,
  customIntervalDays: number | null,
  now: Date,
): Date | null {
  if (recurrenceType === RecurrenceType.NONE) {
    return null;
  }

  let intervalDays: number;
  if (recurrenceType === RecurrenceType.DAILY) {
    intervalDays = DAILY_INTERVAL_DAYS;
  } else if (recurrenceType === RecurrenceType.WEEKLY) {
    intervalDays = WEEKLY_INTERVAL_DAYS;
  } else {
    if (!customIntervalDays || customIntervalDays < 1) {
      throw new Error('Custom recurrence requires a positive interval in days');
    }
    intervalDays = customIntervalDays;
  }

  const stepMs = intervalDays * MS_PER_DAY;
  let nextDate = new Date(scheduledAt.getTime() + stepMs);

  while (nextDate.getTime() <= now.getTime()) {
    nextDate = new Date(nextDate.getTime() + stepMs);
  }

  return nextDate;
}
