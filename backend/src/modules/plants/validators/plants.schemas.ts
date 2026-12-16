import { z } from 'zod';

const MAX_PLANT_NAME_LENGTH = 120;
const MAX_SPECIES_LENGTH = 150;
const MAX_PHOTO_URL_LENGTH = 500;
const MAX_LOCATION_LENGTH = 120;
const MAX_NOTES_LENGTH = 2000;
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;

const optionalPhotoUrlSchema = z
  .string()
  .trim()
  .max(
    MAX_PHOTO_URL_LENGTH,
    `Photo URL must be at most ${MAX_PHOTO_URL_LENGTH} characters`,
  )
  .refine(
    (value) => value.startsWith('http://') || value.startsWith('https://'),
    {
      message: 'Photo URL must use http or https protocol',
    },
  );

export const plantEnvironmentSchema = z.enum(['INDOOR', 'OUTDOOR', 'BOTH']);

export const createPlantSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Plant name is required')
    .max(
      MAX_PLANT_NAME_LENGTH,
      `Plant name must be at most ${MAX_PLANT_NAME_LENGTH} characters`,
    ),
  species: z
    .string()
    .trim()
    .min(1, 'Species cannot be empty')
    .max(MAX_SPECIES_LENGTH)
    .nullable()
    .optional(),
  photoUrl: optionalPhotoUrlSchema.nullable().optional(),
  location: z
    .string()
    .trim()
    .min(1, 'Location cannot be empty')
    .max(MAX_LOCATION_LENGTH)
    .nullable()
    .optional(),
  environment: plantEnvironmentSchema,
  notes: z
    .string()
    .trim()
    .min(1, 'Notes cannot be empty')
    .max(MAX_NOTES_LENGTH)
    .nullable()
    .optional(),
});

export const updatePlantSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Plant name cannot be empty')
      .max(MAX_PLANT_NAME_LENGTH)
      .optional(),
    species: z
      .string()
      .trim()
      .min(1, 'Species cannot be empty')
      .max(MAX_SPECIES_LENGTH)
      .nullable()
      .optional(),
    photoUrl: optionalPhotoUrlSchema.nullable().optional(),
    location: z
      .string()
      .trim()
      .min(1, 'Location cannot be empty')
      .max(MAX_LOCATION_LENGTH)
      .nullable()
      .optional(),
    environment: plantEnvironmentSchema.optional(),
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
      data.name !== undefined ||
      data.species !== undefined ||
      data.photoUrl !== undefined ||
      data.location !== undefined ||
      data.environment !== undefined ||
      data.notes !== undefined,
    {
      message: 'At least one plant field must be provided',
    },
  );

export const listPlantsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(DEFAULT_PAGE),
  limit: z.coerce.number().int().min(1).max(MAX_LIMIT).default(DEFAULT_LIMIT),
  search: z.string().trim().optional(),
  health: z.enum(['ALL', 'NEEDS_CARE', 'HEALTHY']).default('ALL'),
});

export const plantOrganSchema = z.enum([
  'auto',
  'leaf',
  'flower',
  'fruit',
  'bark',
]);

export const identifyPlantSchema = z.object({
  organ: plantOrganSchema.default('auto'),
  lang: z.string().trim().min(2).max(10).optional(),
});

export const careRecommendationQuerySchema = z
  .object({
    species: z.string().trim().min(1).max(150).optional(),
    popularName: z.string().trim().min(1).max(150).optional(),
    genus: z.string().trim().min(1).max(120).optional(),
    family: z.string().trim().min(1).max(120).optional(),
    lang: z.string().trim().min(2).max(10).optional(),
  })
  .refine(
    (data) =>
      Boolean(data.species || data.popularName || data.genus || data.family),
    {
      message:
        'At least one of species, popularName, genus, or family must be provided',
    },
  );

export type CreatePlantInput = z.infer<typeof createPlantSchema>;
export type UpdatePlantInput = z.infer<typeof updatePlantSchema>;
export type ListPlantsQuery = z.infer<typeof listPlantsQuerySchema>;
export type IdentifyPlantInput = z.infer<typeof identifyPlantSchema>;
export type CareRecommendationQuery = z.infer<
  typeof careRecommendationQuerySchema
>;
