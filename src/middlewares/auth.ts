import { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';

export type JwtUser = { sub: string; email: string; role: 'ADMIN' | 'USER' };

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: JwtUser;
    }
  }
}

export const requireAuth: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    throw new AppError('Missing or invalid Authorization header', 401, 'Unauthorized');
  }
  const token = header.slice('Bearer '.length);
  try {
    const payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as JwtUser;
    req.user = payload;
    next();
  } catch {
    throw new AppError('Invalid or expired token', 401, 'Unauthorized');
  }
};

export const requireRole =
  (...roles: Array<'ADMIN' | 'USER'>): RequestHandler =>
  (req, _res, next) => {
    if (!req.user) throw new AppError('Unauthenticated', 401, 'Unauthorized');
    if (!roles.includes(req.user.role)) {
      throw new AppError('Insufficient role', 403, 'Forbidden');
    }
    next();
  };
