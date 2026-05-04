import { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/AppError';
import { logger } from '../utils/logger';

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: 'ValidationError',
      message: 'Invalid request payload',
      details: err.flatten(),
    });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: err.code || 'AppError',
      message: err.message,
      details: err.details,
    });
  }

  // Multer errors
  if (err && typeof err === 'object' && 'code' in err && (err as any).name === 'MulterError') {
    return res.status(400).json({
      error: 'UploadError',
      message: (err as Error).message,
      code: (err as any).code,
    });
  }

  logger.error({ err }, 'Unhandled error');
  return res.status(500).json({
    error: 'InternalServerError',
    message: 'Something went wrong',
  });
};

export const notFoundHandler = (_req: any, res: any) =>
  res.status(404).json({ error: 'NotFound', message: 'Route not found' });
