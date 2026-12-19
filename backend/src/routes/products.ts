import { Router } from 'express';
import {
  AdjustStockSchema,
  CreateProductSchema,
  ProductQuerySchema,
  UpdateProductSchema,
  type CategoriesResponse,
  type ProductListResponse,
  type ProductResponse,
} from '@stockroom/shared';
import type { ProductService } from '../services/productService.ts';
import { parseOrThrow } from '../validation.ts';

export function productsRouter(service: ProductService): Router {
  const router = Router();

  router.get('/products', async (req, res) => {
    const query = parseOrThrow(ProductQuerySchema, req.query);
    const data = await service.list(query);
    const body: ProductListResponse = { data, meta: { total: data.length } };
    res.json(body);
  });

  router.post('/products', async (req, res) => {
    const input = parseOrThrow(CreateProductSchema, req.body);
    const body: ProductResponse = { data: await service.create(input) };
    res.status(201).location(`/api/products/${body.data.id}`).json(body);
  });

  router.get('/products/:id', async (req, res) => {
    const body: ProductResponse = { data: await service.get(req.params.id) };
    res.json(body);
  });

  router.patch('/products/:id', async (req, res) => {
    const changes = parseOrThrow(UpdateProductSchema, req.body);
    const body: ProductResponse = { data: await service.update(req.params.id, changes) };
    res.json(body);
  });

  router.post('/products/:id/adjust-stock', async (req, res) => {
    const { delta } = parseOrThrow(AdjustStockSchema, req.body);
    const body: ProductResponse = { data: await service.adjustStock(req.params.id, delta) };
    res.json(body);
  });

  router.get('/categories', async (_req, res) => {
    const body: CategoriesResponse = { data: await service.categories() };
    res.json(body);
  });

  return router;
}
