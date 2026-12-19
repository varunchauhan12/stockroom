/**
 * Inventory domain rules shared by the frontend and backend.
 */
import type { StockStatus } from './contracts.ts';

/**
 * Derives a product's stock status.
 *
 * - `out_of_stock` when no units are on hand.
 * - `low_stock` when units are on hand but at or below the reorder level.
 * - `in_stock` otherwise.
 */
export function getStockStatus(quantity: number, reorderLevel: number): StockStatus {
  if (quantity <= 0) return 'out_of_stock';
  if (quantity <= reorderLevel) return 'low_stock';
  return 'in_stock';
}

/** Rounds a dollar amount to whole cents, avoiding floating-point drift. */
export function roundToCents(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

export const STOCK_STATUS_LABELS: Record<StockStatus, string> = {
  in_stock: 'In stock',
  low_stock: 'Low stock',
  out_of_stock: 'Out of stock',
};
