import { z } from 'zod';
import { emailSchema } from '../../auth/validators/auth.schemas';

const avatarUrlSchema = z
  .string()
  .trim()
  .max(500, 'Avatar URL must be at most 500 characters')
  .refine(
    (value) => value.startsWith('http://') || value.startsWith('https://'),
    {
      message: 'Avatar URL must use http or https protocol',
    },
  );

export const updateProfileSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Name must be at least 2 characters')
      .max(120)
      .optional(),
    email: emailSchema.optional(),
    avatarUrl: avatarUrlSchema.nullable().optional(),
  })
  .refine(
    (data) =>
      data.name !== undefined ||
      data.email !== undefined ||
      data.avatarUrl !== undefined,
    {
      message: 'At least one profile field must be provided',
    },
  );

export const updatePreferencesSchema = z
  .object({
    notificationsEnabled: z.boolean().optional(),
    locationEnabled: z.boolean().optional(),
    temperatureUnit: z.enum(['CELSIUS', 'FAHRENHEIT']).optional(),
  })
  .refine(
    (data) =>
      data.notificationsEnabled !== undefined ||
      data.locationEnabled !== undefined ||
      data.temperatureUnit !== undefined,
    {
      message: 'At least one preference field must be provided',
    },
  );

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type UpdatePreferencesInput = z.infer<typeof updatePreferencesSchema>;
