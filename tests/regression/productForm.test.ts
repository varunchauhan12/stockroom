import { describe, expect, it } from 'vitest';
import {
  diffProduct,
  EMPTY_PRODUCT_FORM,
  productToFormValues,
  validateProductForm,
} from '../../frontend/src/lib/productForm.ts';
import { formatCurrency, formatCurrencyCompact, formatRelativeDate } from '../../frontend/src/lib/format.ts';
import { makeProduct } from '../helpers/fixtures.ts';

describe('validateProductForm', () => {
  it('converts string inputs into a typed product', () => {
    const result = validateProductForm({
      sku: 'new-1',
      name: 'Desk Lamp',
      category: 'Furniture',
      price: '34.50',
      quantity: '8',
      reorderLevel: '2',
      supplier: '',
    });
    expect(result).toEqual({
      ok: true,
      data: { sku: 'NEW-1', name: 'Desk Lamp', category: 'Furniture', price: 34.5, quantity: 8, reorderLevel: 2, supplier: '' },
    });
  });

  it('reports blank numeric fields as errors rather than treating them as zero', () => {
    const result = validateProductForm({ ...EMPTY_PRODUCT_FORM, quantity: '', reorderLevel: '' });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(Object.keys(result.errors).sort()).toEqual(['category', 'name', 'price', 'quantity', 'reorderLevel', 'sku']);
    }
  });

  it('round-trips an existing product without changes', () => {
    const product = makeProduct({ price: 24.99 });
    const result = validateProductForm(productToFormValues(product));
    expect(result.ok).toBe(true);
    if (result.ok) expect(diffProduct(product, result.data)).toEqual({});
  });
});

describe('diffProduct', () => {
  it('returns only changed fields', () => {
    const product = makeProduct({ price: 10, quantity: 5 });
    const { id: _id, status: _s, createdAt: _c, updatedAt: _u, ...fields } = product;
    expect(diffProduct(product, { ...fields, price: 12, quantity: 5 })).toEqual({ price: 12 });
  });
});

describe('formatting', () => {
  it('formats currency in USD', () => {
    expect(formatCurrency(1234.5)).toBe('$1,234.50');
    expect(formatCurrencyCompact(99_999.99)).toBe('$99,999.99');
    expect(formatCurrencyCompact(250_000)).toBe('$250K');
  });

  it('formats relative dates', () => {
    const now = new Date('2025-12-10T12:00:00.000Z');
    expect(formatRelativeDate('2025-12-10T08:00:00.000Z', now)).toBe('Today');
    expect(formatRelativeDate('2025-12-09T08:00:00.000Z', now)).toBe('Yesterday');
    expect(formatRelativeDate('2025-12-01T12:00:00.000Z', now)).toBe('9 days ago');
    expect(formatRelativeDate('2025-10-01T12:00:00.000Z', now)).toBe('Oct 1, 2025');
  });
});
