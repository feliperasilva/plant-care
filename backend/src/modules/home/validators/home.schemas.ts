import { z } from 'zod';

const DEFAULT_TZ_OFFSET_MINUTES = -180;
const MIN_TZ_OFFSET = -720;
const MAX_TZ_OFFSET = 840;
const DEFAULT_FLORISTS_LIMIT = 5;
const MAX_FLORISTS_LIMIT = 10;

export const homeQuerySchema = z.object({
  tzOffsetMinutes: z.coerce
    .number()
    .int()
    .min(MIN_TZ_OFFSET)
    .max(MAX_TZ_OFFSET)
    .default(DEFAULT_TZ_OFFSET_MINUTES),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lon: z.coerce.number().min(-180).max(180).optional(),
  city: z.string().trim().min(1).max(120).optional(),
  floristsLimit: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_FLORISTS_LIMIT)
    .default(DEFAULT_FLORISTS_LIMIT),
});

export type HomeQuery = z.infer<typeof homeQuerySchema>;
