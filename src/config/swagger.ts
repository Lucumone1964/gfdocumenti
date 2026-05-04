import swaggerJsdoc from 'swagger-jsdoc';
import path from 'path';
import { env } from './env';

export const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'Client Portal API',
      version: '1.0.0',
      description:
        'Production-ready Node.js + Express + Prisma backend for a client portal. ' +
        'Implements JWT auth (access + refresh), role-based access, user profiles, ' +
        'and document upload/download with local or S3-compatible storage.',
    },
    servers: [{ url: env.APP_URL, description: 'Current server' }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
  },
  apis: [
    path.join(__dirname, '../modules/**/*.routes.ts'),
    path.join(__dirname, '../modules/**/*.routes.js'),
  ],
});
