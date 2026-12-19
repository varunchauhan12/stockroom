import { describe, expect, it } from 'vitest';
import { getStockStatus, roundToCents } from '@stockroom/shared';

describe('getStockStatus', () => {
  it.each([
    [0, 10, 'out_of_stock'],
    [0, 0, 'out_of_stock'],
    [1, 10, 'low_stock'],
    [9, 10, 'low_stock'],
    [10, 10, 'low_stock'], // At the reorder level counts as low.
    [11, 10, 'in_stock'],
    [1, 0, 'in_stock'], // A reorder level of 0 disables low-stock alerts.
    [500, 10, 'in_stock'],
  ] as const)('quantity %i with reorder level %i is %s', (quantity, reorderLevel, expected) => {
    expect(getStockStatus(quantity, reorderLevel)).toBe(expected);
  });
});

describe('roundToCents', () => {
  it.each([
    [0.1 + 0.2, 0.3],
    [1.005, 1.01],
    [24.99 * 3, 74.97],
    [19.999, 20],
    [0, 0],
  ])('rounds %d to %d', (input, expected) => {
    expect(roundToCents(input)).toBe(expected);
  });
});
