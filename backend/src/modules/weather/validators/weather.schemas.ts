import { z } from 'zod';

const DEFAULT_FORECAST_DAYS = 5;
const MIN_FORECAST_DAYS = 1;
const MAX_FORECAST_DAYS = 7;

export const getWeatherQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90).optional(),
  lon: z.coerce.number().min(-180).max(180).optional(),
  city: z.string().trim().min(1).max(120).optional(),
  days: z.coerce
    .number()
    .int()
    .min(MIN_FORECAST_DAYS)
    .max(MAX_FORECAST_DAYS)
    .default(DEFAULT_FORECAST_DAYS),
});

export type GetWeatherQuery = z.infer<typeof getWeatherQuerySchema>;
