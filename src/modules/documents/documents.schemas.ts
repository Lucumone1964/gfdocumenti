import { z } from 'zod';

export const documentIdParam = z.object({
  id: z.string().uuid(),
});

export const userIdParam = z.object({
  userId: z.string().uuid(),
});

export const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const uploadMetaSchema = z.object({
  description: z.string().max(500).optional(),
});
