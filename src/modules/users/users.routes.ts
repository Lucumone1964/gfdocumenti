import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { validate } from '../../middlewares/validate';
import { requireAuth, requireRole } from '../../middlewares/auth';
import {
  adminUpdateUserSchema,
  idParamSchema,
  listQuerySchema,
  updateProfileSchema,
} from './users.schemas';
import { usersController } from './users.controller';

const router = Router();

router.use(requireAuth);

/**
 * @openapi
 * /api/users:
 *   get:
 *     summary: List users (ADMIN only)
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: pageSize
 *         schema: { type: integer, default: 20 }
 *       - in: query
 *         name: q
 *         schema: { type: string }
 *     responses:
 *       200: { description: Paginated list of users }
 */
router.get(
  '/',
  requireRole('ADMIN'),
  validate(listQuerySchema, 'query'),
  asyncHandler(usersController.list),
);

/**
 * @openapi
 * /api/users/me:
 *   patch:
 *     summary: Update the current user's profile
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               firstName: { type: string }
 *               lastName: { type: string }
 *               phone: { type: string }
 *               company: { type: string }
 *               avatarUrl: { type: string }
 *               bio: { type: string }
 *     responses:
 *       200: { description: Updated user }
 */
router.patch('/me', validate(updateProfileSchema), asyncHandler(usersController.updateMe));

/**
 * @openapi
 * /api/users/{id}:
 *   get:
 *     summary: Get user by id (own record, or any record for ADMIN)
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200: { description: User }
 *       403: { description: Forbidden }
 *       404: { description: Not found }
 */
router.get('/:id', validate(idParamSchema, 'params'), asyncHandler(usersController.get));

/**
 * @openapi
 * /api/users/{id}:
 *   patch:
 *     summary: Admin update of any user (role, email, password, profile)
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200: { description: Updated user }
 */
router.patch(
  '/:id',
  requireRole('ADMIN'),
  validate(idParamSchema, 'params'),
  validate(adminUpdateUserSchema),
  asyncHandler(usersController.adminUpdate),
);

/**
 * @openapi
 * /api/users/{id}:
 *   delete:
 *     summary: Delete user (ADMIN only)
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       204: { description: Deleted }
 */
router.delete(
  '/:id',
  requireRole('ADMIN'),
  validate(idParamSchema, 'params'),
  asyncHandler(usersController.remove),
);

export default router;
