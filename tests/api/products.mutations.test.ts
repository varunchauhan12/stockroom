import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { ErrorResponseSchema, ProductResponseSchema } from '@stockroom/shared';
import { createTestApp, FIXED_NOW, VALID_NEW_PRODUCT } from '../helpers/fixtures.ts';

function errorFields(body: unknown): string[] {
  return ErrorResponseSchema.parse(body).error.details?.map((detail) => detail.field) ?? [];
}

describe('POST /api/products', () => {
  it('creates a product and returns 201 with a Location header', async () => {
    const { app } = createTestApp();
    const response = await request(app).post('/api/products').send(VALID_NEW_PRODUCT).expect(201);
    const { data } = ProductResponseSchema.parse(response.body);

    expect(data).toMatchObject({ ...VALID_NEW_PRODUCT, status: 'in_stock' });
    expect(data.id).toMatch(/^prd_[0-9a-f]{12}$/);
    expect(data.createdAt).toBe(FIXED_NOW.toISOString());
    expect(data.updatedAt).toBe(FIXED_NOW.toISOString());
    expect(response.headers.location).toBe(`/api/products/${data.id}`);

    await request(app).get(`/api/products/${data.id}`).expect(200);
    const list = await request(app).get('/api/products');
    expect(list.body.meta.total).toBe(19);
  });

  it('normalizes SKU to upper case and trims text fields', async () => {
    const { app } = createTestApp();
    const response = await request(app)
      .post('/api/products')
      .send({ ...VALID_NEW_PRODUCT, sku: '  test-9002 ', name: '  Label Printer  ' })
      .expect(201);
    expect(response.body.data.sku).toBe('TEST-9002');
    expect(response.body.data.name).toBe('Label Printer');
  });

  it('defaults supplier to an empty string', async () => {
    const { app } = createTestApp();
    const { supplier: _omit, ...withoutSupplier } = VALID_NEW_PRODUCT;
    const response = await request(app).post('/api/products').send(withoutSupplier).expect(201);
    expect(response.body.data.supplier).toBe('');
  });

  it('derives low_stock and out_of_stock status on create', async () => {
    const { app } = createTestApp();
    const low = await request(app)
      .post('/api/products')
      .send({ ...VALID_NEW_PRODUCT, sku: 'LOW-0001', quantity: 4, reorderLevel: 4 });
    expect(low.body.data.status).toBe('low_stock');
    const out = await request(app)
      .post('/api/products')
      .send({ ...VALID_NEW_PRODUCT, sku: 'OUT-0001', quantity: 0 });
    expect(out.body.data.status).toBe('out_of_stock');
  });

  it('reports every missing required field', async () => {
    const { app } = createTestApp();
    const response = await request(app).post('/api/products').send({}).expect(400);
    expect(errorFields(response.body).sort()).toEqual(['category', 'name', 'price', 'quantity', 'reorderLevel', 'sku']);
  });

  it.each([
    ['negative price', { price: -1 }, 'price'],
    ['more than two decimals', { price: 1.999 }, 'price'],
    ['price as a string', { price: '12.00' }, 'price'],
    ['fractional quantity', { quantity: 1.5 }, 'quantity'],
    ['negative quantity', { quantity: -3 }, 'quantity'],
    ['negative reorder level', { reorderLevel: -1 }, 'reorderLevel'],
    ['invalid SKU characters', { sku: 'BAD SKU!' }, 'sku'],
    ['too-short SKU', { sku: 'AB' }, 'sku'],
    ['blank name', { name: '   ' }, 'name'],
  ])('rejects %s', async (_label, override, field) => {
    const { app } = createTestApp();
    const response = await request(app)
      .post('/api/products')
      .send({ ...VALID_NEW_PRODUCT, ...override })
      .expect(400);
    expect(errorFields(response.body)).toContain(field);
  });

  it('rejects unknown fields so clients cannot set server-owned values', async () => {
    const { app } = createTestApp();
    const response = await request(app)
      .post('/api/products')
      .send({ ...VALID_NEW_PRODUCT, id: 'prd_hijack', status: 'in_stock' })
      .expect(400);
    const body = ErrorResponseSchema.parse(response.body);
    expect(body.error.details?.[0]?.message).toMatch(/Unknown field\(s\): id, status/);
  });

  it('returns 409 when the SKU already exists, regardless of case', async () => {
    const { app } = createTestApp();
    const response = await request(app)
      .post('/api/products')
      .send({ ...VALID_NEW_PRODUCT, sku: 'elec-1001' })
      .expect(409);
    const body = ErrorResponseSchema.parse(response.body);
    expect(body.error.code).toBe('CONFLICT');
    expect(errorFields(response.body)).toEqual(['sku']);
  });
});

describe('PATCH /api/products/:id', () => {
  it('updates only the provided fields and bumps updatedAt', async () => {
    const { app } = createTestApp();
    const before = (await request(app).get('/api/products/prd_elec1002')).body.data;
    const response = await request(app).patch('/api/products/prd_elec1002').send({ price: 79.99 }).expect(200);
    const { data } = ProductResponseSchema.parse(response.body);

    expect(data).toEqual({ ...before, price: 79.99, updatedAt: FIXED_NOW.toISOString() });
    expect(data.createdAt).toBe(before.createdAt);
  });

  it('recomputes status when quantity or reorder level changes', async () => {
    const { app } = createTestApp();
    const low = await request(app).patch('/api/products/prd_elec1001').send({ quantity: 25 }).expect(200);
    expect(low.body.data.status).toBe('low_stock');
    const restocked = await request(app).patch('/api/products/prd_elec1001').send({ reorderLevel: 5 }).expect(200);
    expect(restocked.body.data.status).toBe('in_stock');
  });

  it('allows a product to keep its own SKU', async () => {
    const { app } = createTestApp();
    await request(app).patch('/api/products/prd_elec1001').send({ sku: 'elec-1001', name: 'Mouse' }).expect(200);
  });

  it('returns 409 when changing to another product SKU', async () => {
    const { app } = createTestApp();
    const response = await request(app).patch('/api/products/prd_elec1001').send({ sku: 'ELEC-1002' }).expect(409);
    expect(ErrorResponseSchema.parse(response.body).error.code).toBe('CONFLICT');
  });

  it('rejects an empty body', async () => {
    const { app } = createTestApp();
    const response = await request(app).patch('/api/products/prd_elec1001').send({}).expect(400);
    expect(ErrorResponseSchema.parse(response.body).error.details?.[0]?.message).toBe(
      'Provide at least one field to update',
    );
  });

  it('validates fields the same way as create', async () => {
    const { app } = createTestApp();
    const response = await request(app).patch('/api/products/prd_elec1001').send({ price: -5 }).expect(400);
    expect(errorFields(response.body)).toEqual(['price']);
  });

  it('returns 404 for an unknown id', async () => {
    const { app } = createTestApp();
    await request(app).patch('/api/products/prd_missing').send({ price: 1 }).expect(404);
  });
});

describe('POST /api/products/:id/adjust-stock', () => {
  it('adds and removes units', async () => {
    const { app } = createTestApp();
    const added = await request(app).post('/api/products/prd_elec1003/adjust-stock').send({ delta: 10 }).expect(200);
    expect(added.body.data).toMatchObject({ quantity: 19, status: 'in_stock' });
    const removed = await request(app).post('/api/products/prd_elec1003/adjust-stock').send({ delta: -19 }).expect(200);
    expect(removed.body.data).toMatchObject({ quantity: 0, status: 'out_of_stock' });
  });

  it('refuses to take stock below zero and leaves quantity unchanged', async () => {
    const { app } = createTestApp();
    const response = await request(app).post('/api/products/prd_furn3002/adjust-stock').send({ delta: -4 }).expect(400);
    expect(ErrorResponseSchema.parse(response.body).error.message).toBe('Stock cannot go below zero');
    const after = await request(app).get('/api/products/prd_furn3002');
    expect(after.body.data.quantity).toBe(3);
  });

  it.each([{ delta: 0 }, { delta: 1.5 }, { delta: '2' }, {}])('rejects invalid body %o', async (body) => {
    const { app } = createTestApp();
    await request(app).post('/api/products/prd_elec1001/adjust-stock').send(body).expect(400);
  });

  it('returns 404 for an unknown id', async () => {
    const { app } = createTestApp();
    await request(app).post('/api/products/prd_missing/adjust-stock').send({ delta: 1 }).expect(404);
  });
});
