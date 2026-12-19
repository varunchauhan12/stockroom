import { Router } from 'express';
import type { StatsResponse } from '@stockroom/shared';
import type { ProductService } from '../services/productService.ts';
import { computeInventoryStats } from '../services/statsService.ts';

export function statsRouter(service: ProductService): Router {
  const router = Router();

  router.get('/stats', async (_req, res) => {
    const body: StatsResponse = { data: computeInventoryStats(await service.listAll()) };
    res.json(body);
  });

  return router;
}
