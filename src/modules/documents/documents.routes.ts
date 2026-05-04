import { Router } from 'express';
import multer from 'multer';
import { asyncHandler } from '../../utils/asyncHandler';
import { requireAuth, requireRole } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { env } from '../../config/env';
import { documentIdParam, userIdParam } from './documents.schemas';
import { documentsController } from './documents.controller';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.MAX_UPLOAD_MB * 1024 * 1024 },
});

const router = Router();
router.use(requireAuth);

/**
 * @openapi
 * /api/documents:
 *   get:
 *     summary: List the current user's documents
 *     tags: [Documents]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: pageSize
 *         schema: { type: integer, default: 20 }
 *     responses:
 *       200: { description: Paginated documents }
 *   post:
 *     summary: Upload a new document for the current user (multipart/form-data)
 *     tags: [Documents]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *               description:
 *                 type: string
 *     responses:
 *       201: { description: Created document }
 */
router.get('/', asyncHandler(documentsController.listMine));
router.post('/', upload.single('file'), asyncHandler(documentsController.upload));

/**
 * @openapi
 * /api/documents/users/{userId}:
 *   get:
 *     summary: List documents for a specific user (own or ADMIN)
 *     tags: [Documents]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200: { description: Paginated documents }
 *   post:
 *     summary: Upload a document on behalf of a user (own or ADMIN)
 *     tags: [Documents]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file: { type: string, format: binary }
 *               description: { type: string }
 *     responses:
 *       201: { description: Created document }
 */
router.get(
  '/users/:userId',
  validate(userIdParam, 'params'),
  asyncHandler(documentsController.listForUser),
);
router.post(
  '/users/:userId',
  validate(userIdParam, 'params'),
  upload.single('file'),
  asyncHandler(documentsController.upload),
);

/**
 * @openapi
 * /api/documents/{id}/download:
 *   get:
 *     summary: Download a document (streams or 302 to a signed URL)
 *     tags: [Documents]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200: { description: File stream }
 *       302: { description: Redirect to signed URL }
 *       404: { description: Not found }
 */
router.get(
  '/:id/download',
  validate(documentIdParam, 'params'),
  asyncHandler(documentsController.download),
);

/**
 * @openapi
 * /api/documents/{id}:
 *   delete:
 *     summary: Delete a document (own or ADMIN)
 *     tags: [Documents]
 *     security: [{ bearerAuth: [] }]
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
  validate(documentIdParam, 'params'),
  asyncHandler(documentsController.remove),
);

// Optional: ADMIN-only “list all” shortcut
router.get('/admin/all', requireRole('ADMIN'), asyncHandler(async (_req, res) => {
  const { prisma } = await import('../../config/prisma');
  const items = await prisma.document.findMany({
    orderBy: { createdAt: 'desc' },
    take: 200,
    include: { user: { select: { id: true, email: true, role: true } } },
  });
  res.json({ items });
}));

export default router;
