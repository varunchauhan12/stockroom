import express, { type Express } from 'express';
import type { HealthResponse } from '@stockroom/shared';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.ts';
import type { ProductRepository } from './repository/types.ts';
import { productsRouter } from './routes/products.ts';
import { statsRouter } from './routes/stats.ts';
import { ProductService } from './services/productService.ts';

/**
 * Builds the Express application. The repository is injected so tests can
 * run against an in-memory store without touching the filesystem.
 */
export function createApp(repository: ProductRepository): Express {
  const app = express();
  const service = new ProductService(repository);
  const startedAt = Date.now();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    const body: HealthResponse = { status: 'ok', uptimeSeconds: Math.round((Date.now() - startedAt) / 1000) };
    res.json(body);
  });

  app.use('/api', productsRouter(service));
  app.use('/api', statsRouter(service));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
