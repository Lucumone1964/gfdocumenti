import { RequestHandler } from 'express';
import { AppError } from '../../utils/AppError';
import { documentsService } from './documents.service';

export const documentsController = {
  upload: (async (req, res) => {
    const file = req.file;
    if (!file) throw new AppError('File is required (field name: "file")', 400, 'NoFile');
    const targetUserId = req.params.userId || req.user!.sub;
    if (req.user!.role !== 'ADMIN' && targetUserId !== req.user!.sub) {
      throw new AppError('Forbidden', 403, 'Forbidden');
    }
    const doc = await documentsService.create({
      userId: targetUserId,
      file,
      description: (req.body && req.body.description) || undefined,
    });
    res.status(201).json(doc);
  }) as RequestHandler,

  listMine: (async (req, res) => {
    const page = parseInt((req.query.page as string) || '1', 10);
    const pageSize = parseInt((req.query.pageSize as string) || '20', 10);
    const result = await documentsService.listForUser(req.user!.sub, page, pageSize);
    res.json(result);
  }) as RequestHandler,

  listForUser: (async (req, res) => {
    const targetUserId = req.params.userId;
    if (req.user!.role !== 'ADMIN' && targetUserId !== req.user!.sub) {
      throw new AppError('Forbidden', 403, 'Forbidden');
    }
    const page = parseInt((req.query.page as string) || '1', 10);
    const pageSize = parseInt((req.query.pageSize as string) || '20', 10);
    const result = await documentsService.listForUser(targetUserId, page, pageSize);
    res.json(result);
  }) as RequestHandler,

  download: (async (req, res) => {
    const doc = await documentsService.getOwned(req.params.id, req.user!);

    // Try signed URL first (S3-compatible drivers); otherwise stream
    const signed = await documentsService.signedUrl(doc);
    if (signed) {
      return res.redirect(302, signed);
    }
    const stream = await documentsService.stream(doc);
    res.setHeader('Content-Type', doc.mimeType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${encodeURIComponent(doc.filename)}"`,
    );
    if (doc.sizeBytes) res.setHeader('Content-Length', String(doc.sizeBytes));
    (stream as NodeJS.ReadableStream).pipe(res);
  }) as RequestHandler,

  remove: (async (req, res) => {
    const doc = await documentsService.getOwned(req.params.id, req.user!);
    await documentsService.remove(doc);
    res.status(204).send();
  }) as RequestHandler,
};
