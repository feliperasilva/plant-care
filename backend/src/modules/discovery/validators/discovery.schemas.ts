import { z } from 'zod';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;
const MAX_SEARCH_LENGTH = 150;

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(DEFAULT_PAGE),
  limit: z.coerce.number().int().min(1).max(MAX_LIMIT).default(DEFAULT_LIMIT),
});

export const listFloristsQuerySchema = paginationQuerySchema.extend({
  search: z
    .string()
    .trim()
    .max(
      MAX_SEARCH_LENGTH,
      `Search term must be at most ${MAX_SEARCH_LENGTH} characters`,
    )
    .optional(),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;
export type ListFloristsQuery = z.infer<typeof listFloristsQuerySchema>;
