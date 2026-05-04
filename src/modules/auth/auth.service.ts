import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import crypto from 'crypto';
import { prisma } from '../../config/prisma';
import { env } from '../../config/env';
import { AppError } from '../../utils/AppError';
import type { LoginInput, RegisterInput } from './auth.schemas';

function signAccessToken(user: { id: string; email: string; role: 'ADMIN' | 'USER' }) {
  return jwt.sign({ sub: user.id, email: user.email, role: user.role }, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as SignOptions['expiresIn'],
  });
}

function signRefreshToken(userId: string) {
  return jwt.sign({ sub: userId, type: 'refresh' }, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN as SignOptions['expiresIn'],
  });
}

function hashToken(token: string) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function expiresInToDate(expr: string): Date {
  // very small parser: supports `<n>(s|m|h|d)`
  const m = /^(\d+)([smhd])$/.exec(expr);
  const now = Date.now();
  if (!m) return new Date(now + 7 * 24 * 60 * 60 * 1000);
  const n = parseInt(m[1], 10);
  const unit = m[2];
  const mult = unit === 's' ? 1000 : unit === 'm' ? 60_000 : unit === 'h' ? 3_600_000 : 86_400_000;
  return new Date(now + n * mult);
}

export const authService = {
  async register(input: RegisterInput) {
    const existing = await prisma.user.findUnique({ where: { email: input.email } });
    if (existing) throw new AppError('Email already registered', 409, 'EmailTaken');

    const passwordHash = await bcrypt.hash(input.password, 10);
    const user = await prisma.user.create({
      data: {
        email: input.email,
        passwordHash,
        profile: {
          create: {
            firstName: input.firstName,
            lastName: input.lastName,
            company: input.company,
          },
        },
      },
      include: { profile: true },
    });

    const tokens = await this.issueTokens({ id: user.id, email: user.email, role: user.role as 'ADMIN' | 'USER' });
    return { user: sanitizeUser(user), ...tokens };
  },

  async login(input: LoginInput) {
    const user = await prisma.user.findUnique({
      where: { email: input.email },
      include: { profile: true },
    });
    if (!user) throw new AppError('Invalid credentials', 401, 'InvalidCredentials');

    const ok = await bcrypt.compare(input.password, user.passwordHash);
    if (!ok) throw new AppError('Invalid credentials', 401, 'InvalidCredentials');

    const tokens = await this.issueTokens({ id: user.id, email: user.email, role: user.role as 'ADMIN' | 'USER' });
    return { user: sanitizeUser(user), ...tokens };
  },

  async issueTokens(user: { id: string; email: string; role: 'ADMIN' | 'USER' }) {
    const accessToken = signAccessToken(user);
    const refreshToken = signRefreshToken(user.id);

    await prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(refreshToken),
        expiresAt: expiresInToDate(env.JWT_REFRESH_EXPIRES_IN),
      },
    });
    return { accessToken, refreshToken };
  },

  async refresh(refreshToken: string) {
    let payload: { sub: string; type: string };
    try {
      payload = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as any;
    } catch {
      throw new AppError('Invalid refresh token', 401, 'InvalidRefreshToken');
    }
    if (payload.type !== 'refresh') {
      throw new AppError('Invalid refresh token', 401, 'InvalidRefreshToken');
    }

    const tokenHash = hashToken(refreshToken);
    const stored = await prisma.refreshToken.findUnique({ where: { tokenHash } });
    if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
      throw new AppError('Refresh token revoked or expired', 401, 'InvalidRefreshToken');
    }

    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user) throw new AppError('User not found', 401, 'InvalidRefreshToken');

    // rotate
    await prisma.refreshToken.update({
      where: { tokenHash },
      data: { revokedAt: new Date() },
    });

    return this.issueTokens({ id: user.id, email: user.email, role: user.role as 'ADMIN' | 'USER' });
  },

  async logout(refreshToken: string) {
    const tokenHash = hashToken(refreshToken);
    await prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  },

  async me(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true },
    });
    if (!user) throw new AppError('User not found', 404, 'NotFound');
    return sanitizeUser(user);
  },
};

export function sanitizeUser(u: any) {
  const { passwordHash: _ph, ...rest } = u;
  return rest;
}
