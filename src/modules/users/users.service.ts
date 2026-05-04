import bcrypt from 'bcryptjs';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { sanitizeUser } from '../auth/auth.service';
import type { AdminUpdateUserInput, UpdateProfileInput } from './users.schemas';

export const usersService = {
  async list(opts: { page: number; pageSize: number; q?: string }) {
    const { page, pageSize, q } = opts;
    // NOTE: `mode: 'insensitive'` is supported on Postgres. Omitted here so the same
    // codebase also works on SQLite (used in dev/demo).
    const where = q
      ? {
          OR: [
            { email: { contains: q } },
            { profile: { is: { firstName: { contains: q } } } },
            { profile: { is: { lastName: { contains: q } } } },
            { profile: { is: { company: { contains: q } } } },
          ],
        }
      : {};

    const [items, total] = await Promise.all([
      prisma.user.findMany({
        where,
        include: { profile: true },
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count({ where }),
    ]);

    return {
      items: items.map(sanitizeUser),
      page,
      pageSize,
      total,
      totalPages: Math.ceil(total / pageSize),
    };
  },

  async getById(id: string) {
    const user = await prisma.user.findUnique({
      where: { id },
      include: { profile: true },
    });
    if (!user) throw new AppError('User not found', 404, 'NotFound');
    return sanitizeUser(user);
  },

  async updateOwnProfile(userId: string, input: UpdateProfileInput) {
    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        profile: {
          upsert: {
            create: input,
            update: input,
          },
        },
      },
      include: { profile: true },
    });
    return sanitizeUser(user);
  },

  async adminUpdate(id: string, input: AdminUpdateUserInput) {
    const data: any = {};
    if (input.email) data.email = input.email;
    if (input.role) data.role = input.role;
    if (input.password) data.passwordHash = await bcrypt.hash(input.password, 10);
    if (input.profile) {
      data.profile = {
        upsert: { create: input.profile, update: input.profile },
      };
    }

    const user = await prisma.user.update({
      where: { id },
      data,
      include: { profile: true },
    });
    return sanitizeUser(user);
  },

  async delete(id: string) {
    await prisma.user.delete({ where: { id } });
  },
};
