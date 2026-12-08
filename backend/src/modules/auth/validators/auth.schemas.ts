import { z } from 'zod';
import { isValidCnpj, normalizeCnpj } from './cnpj.validator';

const MIN_PASSWORD_LENGTH = 8;
const PHONE_REGEX = /^\d{10,11}$/;
const ZIP_CODE_REGEX = /^\d{8}$/;
const CNPJ_FORMAT_REGEX = /^(\d{14}|\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2})$/;

function normalizeDigits(value: string): string {
  return value.replace(/\D/g, '');
}

export const emailSchema = z
  .string()
  .trim()
  .email('Invalid email format')
  .transform((value) => value.toLowerCase());

export const passwordPolicySchema = z
  .string()
  .min(
    MIN_PASSWORD_LENGTH,
    `Password must be at least ${MIN_PASSWORD_LENGTH} characters long`,
  )
  .regex(/[A-Za-z]/, 'Password must contain at least one letter')
  .regex(/\d/, 'Password must contain at least one number');

const phoneSchema = z
  .string()
  .trim()
  .transform(normalizeDigits)
  .refine((digits) => PHONE_REGEX.test(digits), {
    message: 'Phone number must include DDD and have 10 or 11 digits',
  });

const zipCodeSchema = z
  .string()
  .trim()
  .transform(normalizeDigits)
  .refine((digits) => ZIP_CODE_REGEX.test(digits), {
    message: 'ZIP code (CEP) must have 8 digits',
  });

const cnpjSchema = z
  .string()
  .trim()
  .refine((value) => CNPJ_FORMAT_REGEX.test(value), {
    message: 'CNPJ must match 00.000.000/0000-00 or 14 digits',
  })
  .transform(normalizeCnpj)
  .refine((digits) => isValidCnpj(digits), {
    message: 'Invalid CNPJ check digits',
  });

export const registerClientSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Name must be at least 2 characters')
      .max(120),
    email: emailSchema,
    password: passwordPolicySchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Password confirmation does not match',
    path: ['confirmPassword'],
  });

export const floristStep1Schema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Florist name must be at least 2 characters')
    .max(150),
  cnpj: cnpjSchema,
  commercialPhone: phoneSchema,
  commercialEmail: emailSchema,
  zipCode: zipCodeSchema,
  state: z.string().trim().min(2, 'State is required').max(60),
  city: z.string().trim().min(2, 'City is required').max(120),
  neighborhood: z.string().trim().min(2, 'Neighborhood is required').max(120),
  street: z.string().trim().min(2, 'Street is required').max(180),
  number: z.string().trim().min(1, 'Number is required').max(30),
  complement: z.string().trim().max(120).optional(),
});

export const floristStep2Schema = z
  .object({
    ownerFullName: z
      .string()
      .trim()
      .min(2, 'Responsible full name must be at least 2 characters')
      .max(150),
    ownerPhone: phoneSchema,
    email: emailSchema,
    password: passwordPolicySchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Password confirmation does not match',
    path: ['confirmPassword'],
  });

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().trim().min(1, 'Refresh token is required'),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: passwordPolicySchema,
    confirmNewPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    message: 'Password confirmation does not match',
    path: ['confirmNewPassword'],
  });

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z
  .object({
    token: z.string().trim().min(1, 'Reset token is required'),
    newPassword: passwordPolicySchema,
    confirmNewPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    message: 'Password confirmation does not match',
    path: ['confirmNewPassword'],
  });

export const verifyEmailSchema = z.object({
  token: z.string().trim().min(1, 'Verification token is required'),
});

export const resendVerificationSchema = z.object({
  email: emailSchema,
});

export const googleLoginSchema = z.object({
  idToken: z.string().trim().min(1, 'Google ID token is required'),
});

export type RegisterClientInput = z.infer<typeof registerClientSchema>;
export type FloristStep1Input = z.infer<typeof floristStep1Schema>;
export type FloristStep2Input = z.infer<typeof floristStep2Schema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;
export type ResendVerificationInput = z.infer<typeof resendVerificationSchema>;
export type GoogleLoginInput = z.infer<typeof googleLoginSchema>;
