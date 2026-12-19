import { describe, expect, it } from 'vitest';
import {
  CreateProductSchema,
  hasAtMostTwoDecimals,
  ProductQuerySchema,
  ProductSchema,
  UpdateProductSchema,
} from '@stockroom/shared';
import { StoredProductListSchema } from '../../backend/src/repository/jsonFileRepository.ts';
import { toProduct } from '../../backend/src/services/productService.ts';
import { buildProductQueryString } from '../../frontend/src/api/client.ts';
import { loadSeed, VALID_NEW_PRODUCT } from '../helpers/fixtures.ts';

describe('seed data', () => {
  const seed = loadSeed();

  it('is valid stored product data', () => {
    expect(() => StoredProductListSchema.parse(seed)).not.toThrow();
  });

  it('would pass create validation for every product', () => {
    for (const { id: _id, createdAt: _c, updatedAt: _u, ...fields } of seed) {
      expect(CreateProductSchema.safeParse(fields).success, fields.sku).toBe(true);
    }
  });

  it('has unique ids and SKUs', () => {
    expect(new Set(seed.map((product) => product.id)).size).toBe(seed.length);
    expect(new Set(seed.map((product) => product.sku)).size).toBe(seed.length);
  });

  it('includes low-stock and out-of-stock items for the demo', () => {
    const statuses = seed.map((product) => toProduct(product).status);
    expect(statuses).toContain('low_stock');
    expect(statuses).toContain('out_of_stock');
  });

  it('maps to API products that match ProductSchema', () => {
    for (const product of seed) expect(() => ProductSchema.parse(toProduct(product))).not.toThrow();
  });
});

describe('hasAtMostTwoDecimals', () => {
  it.each([
    [0, true],
    [10, true],
    [0.1, true],
    [24.99, true],
    [1.005, false],
    [0.001, false],
  ])('%d -> %s', (value, expected) => {
    expect(hasAtMostTwoDecimals(value)).toBe(expected);
  });
});

describe('CreateProductSchema', () => {
  it('accepts a valid product', () => {
    expect(CreateProductSchema.parse(VALID_NEW_PRODUCT)).toEqual(VALID_NEW_PRODUCT);
  });

  it('accepts price 0 and quantity 0', () => {
    expect(CreateProductSchema.safeParse({ ...VALID_NEW_PRODUCT, price: 0, quantity: 0 }).success).toBe(true);
  });

  it('rejects NaN and Infinity', () => {
    expect(CreateProductSchema.safeParse({ ...VALID_NEW_PRODUCT, price: Number.NaN }).success).toBe(false);
    expect(CreateProductSchema.safeParse({ ...VALID_NEW_PRODUCT, quantity: Infinity }).success).toBe(false);
  });
});

describe('UpdateProductSchema', () => {
  it('accepts a single field', () => {
    expect(UpdateProductSchema.parse({ quantity: 3 })).toEqual({ quantity: 3 });
  });

  it('rejects an empty object and an object of undefined values', () => {
    expect(UpdateProductSchema.safeParse({}).success).toBe(false);
    expect(UpdateProductSchema.safeParse({ name: undefined }).success).toBe(false);
  });
});

describe('ProductQuerySchema', () => {
  it('defaults to name ascending', () => {
    expect(ProductQuerySchema.parse({})).toEqual({ sort: 'name', order: 'asc' });
  });
});

describe('buildProductQueryString (frontend)', () => {
  it('omits empty and undefined values', () => {
    expect(buildProductQueryString({})).toBe('');
    expect(buildProductQueryString({ search: '', category: undefined })).toBe('');
  });

  it('encodes parameters the API understands', () => {
    const text = buildProductQueryString({ search: 'mug & cup', status: 'low_stock', sort: 'price', order: 'desc' });
    expect(Object.fromEntries(new URLSearchParams(text.slice(1)))).toEqual({
      search: 'mug & cup',
      status: 'low_stock',
      sort: 'price',
      order: 'desc',
    });
    expect(ProductQuerySchema.safeParse(Object.fromEntries(new URLSearchParams(text.slice(1)))).success).toBe(true);
  });
});
