import { z } from 'zod';

const MAX_NOTES_LENGTH = 2000;
const MAX_CUSTOM_INTERVAL_DAYS = 365;
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;
const MIN_TZ_OFFSET_MINUTES = -720;
const MAX_TZ_OFFSET_MINUTES = 840;

export const careTypeSchema = z.enum([
  'WATERING',
  'FERTILIZING',
  'PRUNING',
  'OTHER',
]);

export const recurrenceTypeSchema = z.enum([
  'NONE',
  'DAILY',
  'WEEKLY',
  'CUSTOM_DAYS',
]);

export const careScheduleStatusSchema = z.enum([
  'PENDING',
  'COMPLETED',
  'CANCELLED',
]);

export const createCareLogSchema = z.object({
  type: careTypeSchema,
  performedAt: z.coerce.date(),
  notes: z
    .string()
    .trim()
    .min(1, 'Notes cannot be empty')
    .max(MAX_NOTES_LENGTH)
    .nullable()
    .optional(),
});

export const listCareLogsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(DEFAULT_PAGE),
  limit: z.coerce.number().int().min(1).max(MAX_LIMIT).default(DEFAULT_LIMIT),
});

export const createCareScheduleSchema = z
  .object({
    type: careTypeSchema,
    scheduledAt: z.coerce.date(),
    recurrenceType: recurrenceTypeSchema.default('NONE'),
    recurrenceIntervalDays: z
      .number()
      .int()
      .min(1)
      .max(MAX_CUSTOM_INTERVAL_DAYS)
      .nullable()
      .optional(),
    notes: z
      .string()
      .trim()
      .min(1, 'Notes cannot be empty')
      .max(MAX_NOTES_LENGTH)
      .nullable()
      .optional(),
  })
  .refine(
    (data) =>
      data.recurrenceType !== 'CUSTOM_DAYS' ||
      (data.recurrenceIntervalDays !== undefined &&
        data.recurrenceIntervalDays !== null),
    {
      message:
        'recurrenceIntervalDays is required when recurrenceType is CUSTOM_DAYS',
      path: ['recurrenceIntervalDays'],
    },
  );

export const updateCareScheduleSchema = z
  .object({
    type: careTypeSchema.optional(),
    scheduledAt: z.coerce.date().optional(),
    recurrenceType: recurrenceTypeSchema.optional(),
    recurrenceIntervalDays: z
      .number()
      .int()
      .min(1)
      .max(MAX_CUSTOM_INTERVAL_DAYS)
      .nullable()
      .optional(),
    notes: z
      .string()
      .trim()
      .min(1, 'Notes cannot be empty')
      .max(MAX_NOTES_LENGTH)
      .nullable()
      .optional(),
  })
  .refine(
    (data) =>
      data.type !== undefined ||
      data.scheduledAt !== undefined ||
      data.recurrenceType !== undefined ||
      data.recurrenceIntervalDays !== undefined ||
      data.notes !== undefined,
    {
      message: 'At least one schedule field must be provided',
    },
  );

export const listCareSchedulesQuerySchema = z.object({
  status: careScheduleStatusSchema.optional(),
});

export const todayCareQuerySchema = z.object({
  tzOffsetMinutes: z.coerce
    .number()
    .int()
    .min(MIN_TZ_OFFSET_MINUTES)
    .max(MAX_TZ_OFFSET_MINUTES)
    .default(0),
});

export type CreateCareLogInput = z.infer<typeof createCareLogSchema>;
export type ListCareLogsQuery = z.infer<typeof listCareLogsQuerySchema>;
export type CreateCareScheduleInput = z.infer<typeof createCareScheduleSchema>;
export type UpdateCareScheduleInput = z.infer<typeof updateCareScheduleSchema>;
export type ListCareSchedulesQuery = z.infer<
  typeof listCareSchedulesQuerySchema
>;
export type TodayCareQuery = z.infer<typeof todayCareQuerySchema>;
