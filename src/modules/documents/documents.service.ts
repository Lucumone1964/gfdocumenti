import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { storage } from './storage';

export const documentsService = {
  async create(input: {
    userId: string;
    file: Express.Multer.File;
    description?: string;
  }) {
    const { userId, file, description } = input;
    const { storageKey } = await storage.put({
      buffer: file.buffer,
      mimeType: file.mimetype,
      originalName: file.originalname,
      userId,
    });

    return prisma.document.create({
      data: {
        userId,
        filename: file.originalname,
        mimeType: file.mimetype,
        sizeBytes: file.size,
        storageKey,
        storageDriver: storage.name,
        description,
      },
    });
  },

  async listForUser(userId: string, page = 1, pageSize = 20) {
    const [items, total] = await Promise.all([
      prisma.document.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.document.count({ where: { userId } }),
    ]);
    return {
      items,
      page,
      pageSize,
      total,
      totalPages: Math.ceil(total / pageSize),
    };
  },

  async getOwned(documentId: string, requester: { sub: string; role: 'ADMIN' | 'USER' }) {
    const doc = await prisma.document.findUnique({ where: { id: documentId } });
    if (!doc) throw new AppError('Document not found', 404, 'NotFound');
    if (requester.role !== 'ADMIN' && doc.userId !== requester.sub) {
      throw new AppError('Forbidden', 403, 'Forbidden');
    }
    return doc;
  },

  async signedUrl(doc: { storageKey: string; filename: string }) {
    if (!storage.getSignedDownloadUrl) return null;
    return storage.getSignedDownloadUrl(doc.storageKey, doc.filename);
  },

  async stream(doc: { storageKey: string }) {
    return storage.getStream(doc.storageKey);
  },

  async remove(doc: { id: string; storageKey: string }) {
    await storage.delete(doc.storageKey);
    await prisma.document.delete({ where: { id: doc.id } });
  },
};
