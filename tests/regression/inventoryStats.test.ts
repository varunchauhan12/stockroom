import { describe, expect, it } from 'vitest';
import { InventoryStatsSchema } from '@stockroom/shared';
import { computeInventoryStats } from '../../backend/src/services/statsService.ts';
import { makeProduct } from '../helpers/fixtures.ts';

describe('computeInventoryStats', () => {
  it('returns zeros for an empty inventory', () => {
    expect(computeInventoryStats([])).toEqual({
      totalProducts: 0,
      totalUnits: 0,
      inventoryValue: 0,
      inStockCount: 0,
      lowStockCount: 0,
      outOfStockCount: 0,
      categories: [],
    });
  });

  it('counts each stock status exactly once', () => {
    const stats = computeInventoryStats([
      makeProduct({ quantity: 0 }),
      makeProduct({ quantity: 5, reorderLevel: 5 }),
      makeProduct({ quantity: 6, reorderLevel: 5 }),
      makeProduct({ quantity: 100, reorderLevel: 5 }),
    ]);
    expect(stats).toMatchObject({ totalProducts: 4, inStockCount: 2, lowStockCount: 1, outOfStockCount: 1 });
  });

  it('multiplies price by quantity and rounds the total to cents', () => {
    const stats = computeInventoryStats([
      makeProduct({ price: 0.1, quantity: 3 }),
      makeProduct({ price: 0.2, quantity: 3 }),
      makeProduct({ price: 19.99, quantity: 7 }),
    ]);
    expect(stats.inventoryValue).toBe(140.83);
    expect(stats.totalUnits).toBe(13);
  });

  it('excludes out-of-stock products from value but still counts them', () => {
    const stats = computeInventoryStats([makeProduct({ price: 500, quantity: 0 }), makeProduct({ price: 2, quantity: 5 })]);
    expect(stats.inventoryValue).toBe(10);
    expect(stats.totalProducts).toBe(2);
  });

  it('groups by category and orders by value, then name', () => {
    const stats = computeInventoryStats([
      makeProduct({ category: 'B', price: 1, quantity: 10 }),
      makeProduct({ category: 'A', price: 1, quantity: 10 }),
      makeProduct({ category: 'C', price: 5, quantity: 10 }),
      makeProduct({ category: 'C', price: 1, quantity: 1 }),
    ]);
    expect(stats.categories).toEqual([
      { category: 'C', productCount: 2, totalUnits: 11, inventoryValue: 51 },
      { category: 'A', productCount: 1, totalUnits: 10, inventoryValue: 10 },
      { category: 'B', productCount: 1, totalUnits: 10, inventoryValue: 10 },
    ]);
  });

  it('produces output that satisfies the API contract', () => {
    expect(() => InventoryStatsSchema.parse(computeInventoryStats([makeProduct()]))).not.toThrow();
  });
});
