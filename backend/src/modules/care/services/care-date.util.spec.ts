import { RecurrenceType } from '@prisma/client';
import {
  calculateNextOccurrence,
  getDayBoundsForOffset,
} from './care-date.util';

describe('care-date.util', () => {
  it('calculates day bounds respecting negative UTC offset (UTC-3)', () => {
    // 2026-12-08 01:30 UTC is still 2026-12-07 22:30 in UTC-3
    const now = new Date('2026-12-08T01:30:00.000Z');
    const { startOfToday, endOfToday } = getDayBoundsForOffset(now, -180);

    expect(startOfToday.toISOString()).toBe('2026-12-07T03:00:00.000Z');
    expect(endOfToday.toISOString()).toBe('2026-12-08T02:59:59.999Z');
  });

  it('returns null for NONE recurrence', () => {
    const scheduled = new Date('2026-12-07T12:00:00.000Z');
    const now = new Date('2026-12-07T12:05:00.000Z');

    expect(
      calculateNextOccurrence(scheduled, RecurrenceType.NONE, null, now),
    ).toBeNull();
  });

  it('calculates DAILY, WEEKLY, and CUSTOM_DAYS future occurrences', () => {
    const scheduled = new Date('2026-12-07T12:00:00.000Z');
    const now = new Date('2026-12-07T12:05:00.000Z');

    expect(
      calculateNextOccurrence(scheduled, RecurrenceType.DAILY, null, now),
    ).toEqual(new Date('2026-12-08T12:00:00.000Z'));

    expect(
      calculateNextOccurrence(scheduled, RecurrenceType.WEEKLY, null, now),
    ).toEqual(new Date('2026-12-14T12:00:00.000Z'));

    expect(
      calculateNextOccurrence(scheduled, RecurrenceType.CUSTOM_DAYS, 3, now),
    ).toEqual(new Date('2026-12-10T12:00:00.000Z'));
  });

  it('advances overdue recurring schedule to the next future cycle preserving time', () => {
    const overdueScheduled = new Date('2026-12-01T09:00:00.000Z');
    const now = new Date('2026-12-07T16:00:00.000Z');

    // Every 3 days from Dec 1 -> Dec 4 -> Dec 7 09:00 (still <= 16:00) -> Dec 10 09:00
    expect(
      calculateNextOccurrence(
        overdueScheduled,
        RecurrenceType.CUSTOM_DAYS,
        3,
        now,
      ),
    ).toEqual(new Date('2026-12-10T09:00:00.000Z'));
  });
});
