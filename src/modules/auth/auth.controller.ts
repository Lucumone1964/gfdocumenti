import { RequestHandler } from 'express';
import { authService } from './auth.service';

export const authController = {
  register: (async (req, res) => {
    const result = await authService.register(req.body);
    res.status(201).json(result);
  }) as RequestHandler,

  login: (async (req, res) => {
    const result = await authService.login(req.body);
    res.json(result);
  }) as RequestHandler,

  refresh: (async (req, res) => {
    const result = await authService.refresh(req.body.refreshToken);
    res.json(result);
  }) as RequestHandler,

  logout: (async (req, res) => {
    await authService.logout(req.body.refreshToken);
    res.status(204).send();
  }) as RequestHandler,

  me: (async (req, res) => {
    const user = await authService.me(req.user!.sub);
    res.json(user);
  }) as RequestHandler,
};
