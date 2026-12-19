import { describe, expect, it } from 'vitest';
import { ProductQuerySchema, type ProductQueryInput } from '@stockroom/shared';
import { filterAndSortProducts } from '../../backend/src/services/productService.ts';
import { makeProduct } from '../helpers/fixtures.ts';

const products = [
  makeProduct({ id: 'a', name: 'apple Crate', sku: 'FRT-001', category: 'Produce', price: 30, quantity: 4, reorderLevel: 5 }),
  makeProduct({ id: 'b', name: 'Banana Box', sku: 'FRT-002', category: 'Produce', price: 12.5, quantity: 0 }),
  makeProduct({ id: 'c', name: 'Cutting Board', sku: 'KIT-001', category: 'Kitchen', price: 12.5, quantity: 40, supplier: 'Acme' }),
  makeProduct({ id: 'd', name: 'Dish Rack', sku: 'KIT-002', category: 'Kitchen', price: 45, quantity: 15, updatedAt: '2025-06-01T00:00:00.000Z' }),
];

function run(query: ProductQueryInput) {
  return filterAndSortProducts(products, ProductQuerySchema.parse(query)).map((product) => product.id);
}

describe('filterAndSortProducts', () => {
  it('sorts names case-insensitively', () => {
    expect(run({})).toEqual(['a', 'b', 'c', 'd']);
    expect(run({ order: 'desc' })).toEqual(['d', 'c', 'b', 'a']);
  });

  it('matches search terms in name, SKU and supplier', () => {
    expect(run({ search: 'box' })).toEqual(['b']);
    expect(run({ search: 'kit-' })).toEqual(['c', 'd']);
    expect(run({ search: 'ACME' })).toEqual(['c']);
    expect(run({ search: 'nothing-matches' })).toEqual([]);
  });

  it('does not match on category text when searching', () => {
    expect(run({ search: 'produce' })).toEqual([]);
  });

  it('requires an exact (case-insensitive) category match', () => {
    expect(run({ category: 'KITCHEN' })).toEqual(['c', 'd']);
    expect(run({ category: 'Kitch' })).toEqual([]);
  });

  it('filters by derived status', () => {
    expect(run({ status: 'low_stock' })).toEqual(['a']);
    expect(run({ status: 'out_of_stock' })).toEqual(['b']);
    expect(run({ status: 'in_stock' })).toEqual(['c', 'd']);
  });

  it('breaks ties by id so ordering is stable', () => {
    expect(run({ sort: 'price' })).toEqual(['b', 'c', 'a', 'd']);
    expect(run({ sort: 'price', order: 'desc' })).toEqual(['d', 'a', 'b', 'c']);
  });

  it('sorts by quantity and by updatedAt', () => {
    expect(run({ sort: 'quantity' })).toEqual(['b', 'a', 'd', 'c']);
    expect(run({ sort: 'updatedAt', order: 'desc' })[0]).toBe('d');
  });

  it('does not mutate the input array', () => {
    const snapshot = products.map((product) => product.id);
    run({ sort: 'price', order: 'desc' });
    expect(products.map((product) => product.id)).toEqual(snapshot);
  });
});
