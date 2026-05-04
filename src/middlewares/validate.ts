import { RequestHandler } from 'express';
import { ZodSchema } from 'zod';

type Source = 'body' | 'query' | 'params';

export const validate =
  (schema: ZodSchema, source: Source = 'body'): RequestHandler =>
  (req, _res, next) => {
    const data = source === 'body' ? req.body : source === 'query' ? req.query : req.params;
    const parsed = schema.parse(data);
    if (source === 'body') req.body = parsed;
    else if (source === 'query') (req as any).query = parsed;
    else (req as any).params = parsed;
    next();
  };
