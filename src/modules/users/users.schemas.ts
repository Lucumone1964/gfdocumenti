import { z } from 'zod';

export const updateProfileSchema = z.object({
  firstName: z.string().min(1).max(80).optional(),
  lastName: z.string().min(1).max(80).optional(),
  phone: z.string().max(40).optional(),
  company: z.string().max(120).optional(),
  avatarUrl: z.string().url().optional(),
  bio: z.string().max(2000).optional(),
});

export const adminUpdateUserSchema = z.object({
  email: z.string().email().optional(),
  role: z.enum(['ADMIN', 'USER']).optional(),
  password: z.string().min(8).max(72).optional(),
  profile: updateProfileSchema.optional(),
});

export const idParamSchema = z.object({
  id: z.string().uuid(),
});

export const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  q: z.string().trim().max(120).optional(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type AdminUpdateUserInput = z.infer<typeof adminUpdateUserSchema>;
