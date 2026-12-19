import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { ErrorResponseSchema, ProductListResponseSchema, ProductResponseSchema } from '@stockroom/shared';
import { createTestApp } from '../helpers/fixtures.ts';

async function list(query: Record<string, string> = {}) {
  const { app } = createTestApp();
  const response = await request(app).get('/api/products').query(query).expect(200);
  return ProductListResponseSchema.parse(response.body);
}

describe('GET /api/products', () => {
  it('returns every seed product with derived status, matching the contract', async () => {
    const body = await list();
    expect(body.data).toHaveLength(18);
    expect(body.meta.total).toBe(18);
    for (const product of body.data) {
      expect(['in_stock', 'low_stock', 'out_of_stock']).toContain(product.status);
    }
  });

  it('sorts by name ascending by default', async () => {
    const names = (await list()).data.map((product) => product.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' })));
  });

  it('searches name, SKU and supplier case-insensitively', async () => {
    expect((await list({ search: 'MOUSE' })).data.map((p) => p.sku)).toEqual(['ELEC-1001']);
    expect((await list({ search: 'furn-300' })).data).toHaveLength(3);
    expect((await list({ search: 'litware' })).data).toHaveLength(3);
  });

  it('treats an empty search as no filter', async () => {
    expect((await list({ search: '' })).data).toHaveLength(18);
  });

  it('filters by category case-insensitively', async () => {
    const body = await list({ category: 'kitchen' });
    expect(body.data.map((p) => p.sku).sort()).toEqual(['KTCH-4001', 'KTCH-4002', 'KTCH-4003']);
  });

  it('filters by stock status', async () => {
    expect((await list({ status: 'out_of_stock' })).data.map((p) => p.sku).sort()).toEqual(['ELEC-1005', 'OFFC-2004']);
    expect((await list({ status: 'low_stock' })).data.map((p) => p.sku).sort()).toEqual([
      'ELEC-1003',
      'FURN-3002',
      'KTCH-4003',
      'SHIP-5003',
    ]);
    expect((await list({ status: 'in_stock' })).data).toHaveLength(12);
  });

  it('combines filters', async () => {
    const body = await list({ category: 'Electronics', status: 'low_stock' });
    expect(body.data.map((p) => p.sku)).toEqual(['ELEC-1003']);
  });

  it('sorts by price descending', async () => {
    const prices = (await list({ sort: 'price', order: 'desc' })).data.map((p) => p.price);
    expect(prices[0]).toBe(399);
    expect(prices).toEqual([...prices].sort((a, b) => b - a));
  });

  it('sorts by quantity ascending', async () => {
    const quantities = (await list({ sort: 'quantity' })).data.map((p) => p.quantity);
    expect(quantities).toEqual([...quantities].sort((a, b) => a - b));
  });

  it.each([
    [{ status: 'discontinued' }, 'status'],
    [{ sort: 'colour' }, 'sort'],
    [{ order: 'sideways' }, 'order'],
  ])('rejects invalid query %o', async (query, field) => {
    const { app } = createTestApp();
    const response = await request(app).get('/api/products').query(query).expect(400);
    const body = ErrorResponseSchema.parse(response.body);
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(body.error.details?.map((detail) => detail.field)).toContain(field);
  });
});

describe('GET /api/products/:id', () => {
  it('returns a single product', async () => {
    const { app } = createTestApp();
    const response = await request(app).get('/api/products/prd_elec1001').expect(200);
    const { data } = ProductResponseSchema.parse(response.body);
    expect(data).toMatchObject({ sku: 'ELEC-1001', name: 'Wireless Mouse', price: 24.99, status: 'in_stock' });
  });

  it('returns 404 for an unknown id', async () => {
    const { app } = createTestApp();
    const response = await request(app).get('/api/products/prd_missing').expect(404);
    expect(ErrorResponseSchema.parse(response.body).error.code).toBe('NOT_FOUND');
  });
});

describe('GET /api/categories', () => {
  it('returns distinct categories in alphabetical order', async () => {
    const { app } = createTestApp();
    const response = await request(app).get('/api/categories').expect(200);
    expect(response.body).toEqual({
      data: ['Electronics', 'Furniture', 'Kitchen', 'Office Supplies', 'Shipping'],
    });
  });
});
