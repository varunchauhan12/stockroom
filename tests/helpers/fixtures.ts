import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Product } from '@stockroom/shared';
import { createApp } from '../../backend/src/app.ts';
import { MemoryProductRepository } from '../../backend/src/repository/memoryRepository.ts';
import type { StoredProduct } from '../../backend/src/repository/types.ts';
import { toProduct } from '../../backend/src/services/productService.ts';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const SEED_FILE = path.join(repoRoot, 'backend/data/products.seed.json');

/** The committed seed data, freshly parsed for each call so tests cannot share mutations. */
export function loadSeed(): StoredProduct[] {
  return JSON.parse(readFileSync(SEED_FILE, 'utf8')) as StoredProduct[];
}

export const FIXED_NOW = new Date('2025-12-01T12:00:00.000Z');

/** An Express app backed by an in-memory copy of the seed data and a fixed clock. */
export function createTestApp(initial: StoredProduct[] = loadSeed()) {
  const repository = new MemoryProductRepository(initial, { now: () => FIXED_NOW });
  return { app: createApp(repository), repository };
}

let counter = 0;

/** Builds a product with sensible defaults for unit tests. */
export function makeProduct(overrides: Partial<StoredProduct> = {}): Product {
  counter += 1;
  return toProduct({
    id: `prd_test${counter}`,
    sku: `TEST-${String(counter).padStart(4, '0')}`,
    name: `Test product ${counter}`,
    category: 'Testing',
    price: 10,
    quantity: 50,
    reorderLevel: 10,
    supplier: 'Test Supplier',
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
    ...overrides,
  });
}

export const VALID_NEW_PRODUCT = {
  sku: 'TEST-9001',
  name: 'Label Printer',
  category: 'Electronics',
  price: 129.99,
  quantity: 12,
  reorderLevel: 4,
  supplier: 'Contoso Components',
};
