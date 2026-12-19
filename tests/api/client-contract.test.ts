/**
 * Frontend/backend contract test.
 *
 * Runs the real frontend API client against the real Express app over HTTP,
 * and validates every response against the shared Zod response schemas.
 * If the client and server disagree on a path, method, or payload shape,
 * this test fails.
 */
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  CategoriesResponseSchema,
  InventoryStatsSchema,
  ProductListResponseSchema,
  ProductSchema,
} from '@stockroom/shared';
import { api, ApiClientError, API_BASE } from '../../frontend/src/api/client.ts';
import { createTestApp, VALID_NEW_PRODUCT } from '../helpers/fixtures.ts';

let server: Server;
const realFetch = globalThis.fetch;

beforeAll(async () => {
  const { app } = createTestApp();
  server = await new Promise<Server>((resolve) => {
    const listening = app.listen(0, '127.0.0.1', () => resolve(listening));
  });
  const { port } = server.address() as AddressInfo;
  // The browser client uses relative URLs; point them at the test server.
  vi.stubGlobal('fetch', (input: string, init?: RequestInit) => realFetch(`http://127.0.0.1:${port}${input}`, init));
});

afterAll(async () => {
  vi.unstubAllGlobals();
  await new Promise((resolve) => server.close(resolve));
});

describe('frontend API client against the backend', () => {
  it('uses the /api base path', () => {
    expect(API_BASE).toBe('/api');
  });

  it('lists products with filters', async () => {
    const products = await api.listProducts({ category: 'Kitchen', sort: 'price', order: 'desc' });
    ProductListResponseSchema.shape.data.parse(products);
    expect(products.map((product) => product.sku)).toEqual(['KTCH-4003', 'KTCH-4002', 'KTCH-4001']);
  });

  it('fetches a single product', async () => {
    const product = ProductSchema.parse(await api.getProduct('prd_ship5001'));
    expect(product.name).toBe('Corrugated Box (Medium)');
  });

  it('creates, updates and adjusts a product', async () => {
    const created = ProductSchema.parse(await api.createProduct({ ...VALID_NEW_PRODUCT, sku: 'CTR-0001' }));
    const updated = ProductSchema.parse(await api.updateProduct(created.id, { name: 'Label Printer Pro' }));
    expect(updated.name).toBe('Label Printer Pro');
    const adjusted = ProductSchema.parse(await api.adjustStock(created.id, { delta: -2 }));
    expect(adjusted.quantity).toBe(VALID_NEW_PRODUCT.quantity - 2);
  });

  it('fetches stats and categories', async () => {
    InventoryStatsSchema.parse(await api.getStats());
    CategoriesResponseSchema.shape.data.parse(await api.listCategories());
  });

  it('surfaces API errors as ApiClientError with field details', async () => {
    const error = await api.createProduct({ ...VALID_NEW_PRODUCT, price: -1 }).catch((reason: unknown) => reason);
    expect(error).toBeInstanceOf(ApiClientError);
    expect(error).toMatchObject({ status: 400, code: 'VALIDATION_ERROR' });
    expect((error as ApiClientError).details.map((detail) => detail.field)).toEqual(['price']);
  });

  it('surfaces 404s', async () => {
    await expect(api.getProduct('prd_missing')).rejects.toMatchObject({ status: 404, code: 'NOT_FOUND' });
  });
});
