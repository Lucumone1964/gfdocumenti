import { RequestHandler } from 'express';
import { AppError } from '../../utils/AppError';
import { usersService } from './users.service';

export const usersController = {
  list: (async (req, res) => {
    const result = await usersService.list(req.query as any);
    res.json(result);
  }) as RequestHandler,

  get: (async (req, res) => {
    // Users can only fetch their own record unless admin
    if (req.user!.role !== 'ADMIN' && req.user!.sub !== req.params.id) {
      throw new AppError('Forbidden', 403, 'Forbidden');
    }
    const user = await usersService.getById(req.params.id);
    res.json(user);
  }) as RequestHandler,

  updateMe: (async (req, res) => {
    const user = await usersService.updateOwnProfile(req.user!.sub, req.body);
    res.json(user);
  }) as RequestHandler,

  adminUpdate: (async (req, res) => {
    const user = await usersService.adminUpdate(req.params.id, req.body);
    res.json(user);
  }) as RequestHandler,

  remove: (async (req, res) => {
    await usersService.delete(req.params.id);
    res.status(204).send();
  }) as RequestHandler,
};
