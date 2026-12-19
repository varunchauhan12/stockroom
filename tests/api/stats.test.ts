import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { StatsResponseSchema } from '@stockroom/shared';
import { createTestApp, VALID_NEW_PRODUCT } from '../helpers/fixtures.ts';

describe('GET /api/stats', () => {
  it('summarizes the seed inventory', async () => {
    const { app } = createTestApp();
    const response = await request(app).get('/api/stats').expect(200);
    const { data } = StatsResponseSchema.parse(response.body);

    expect(data).toMatchObject({
      totalProducts: 18,
      totalUnits: 2041,
      inventoryValue: 27793.15,
      inStockCount: 12,
      lowStockCount: 4,
      outOfStockCount: 2,
    });
    expect(data.inStockCount + data.lowStockCount + data.outOfStockCount).toBe(data.totalProducts);
  });

  it('breaks value down by category, highest value first', async () => {
    const { app } = createTestApp();
    const { data } = StatsResponseSchema.parse((await request(app).get('/api/stats')).body);

    expect(data.categories.map((category) => category.category)).toEqual([
      'Electronics',
      'Furniture',
      'Office Supplies',
      'Kitchen',
      'Shipping',
    ]);
    expect(data.categories[0]).toEqual({
      category: 'Electronics',
      productCount: 5,
      totalUnits: 203,
      inventoryValue: 11974.44,
    });
    const categoryTotal = data.categories.reduce((sum, category) => sum + category.inventoryValue, 0);
    expect(categoryTotal).toBeCloseTo(data.inventoryValue, 2);
  });

  it('reflects creates, updates and stock adjustments', async () => {
    const { app } = createTestApp();
    await request(app).post('/api/products').send({ ...VALID_NEW_PRODUCT, quantity: 2, reorderLevel: 5 }).expect(201);
    await request(app).post('/api/products/prd_elec1005/adjust-stock').send({ delta: 20 }).expect(200);

    const { data } = StatsResponseSchema.parse((await request(app).get('/api/stats')).body);
    expect(data.totalProducts).toBe(19);
    expect(data.outOfStockCount).toBe(1);
    expect(data.lowStockCount).toBe(5);
    expect(data.totalUnits).toBe(2041 + 2 + 20);
    expect(data.inventoryValue).toBe(32033.13);
  });
});
