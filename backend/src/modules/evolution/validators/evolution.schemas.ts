import { z } from 'zod';

const MAX_DESCRIPTION_LENGTH = 2000;
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;

export const createEvolutionEntrySchema = z.object({
  description: z
    .string()
    .trim()
    .min(1, 'Description is required')
    .max(
      MAX_DESCRIPTION_LENGTH,
      `Description must be at most ${MAX_DESCRIPTION_LENGTH} characters`,
    ),
  entryDate: z.coerce.date(),
});

export const updateEvolutionEntrySchema = z.object({
  description: z
    .string()
    .trim()
    .min(1, 'Description cannot be empty')
    .max(MAX_DESCRIPTION_LENGTH)
    .optional(),
  entryDate: z.coerce.date().optional(),
  removePhoto: z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .transform((value) => value === true || value === 'true')
    .optional(),
});

export const listEvolutionEntriesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(DEFAULT_PAGE),
  limit: z.coerce.number().int().min(1).max(MAX_LIMIT).default(DEFAULT_LIMIT),
  order: z.enum(['desc', 'asc']).default('desc'),
});

export const deleteEvolutionEntryQuerySchema = z.object({
  confirm: z.literal('true', {
    message: 'Deletion requires confirm=true query parameter',
  }),
});

export type CreateEvolutionEntryInput = z.infer<
  typeof createEvolutionEntrySchema
>;
export type UpdateEvolutionEntryInput = z.infer<
  typeof updateEvolutionEntrySchema
>;
export type ListEvolutionEntriesQuery = z.infer<
  typeof listEvolutionEntriesQuerySchema
>;
export type DeleteEvolutionEntryQuery = z.infer<
  typeof deleteEvolutionEntryQuerySchema
>;
