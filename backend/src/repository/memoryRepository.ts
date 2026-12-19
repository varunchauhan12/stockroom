import { randomUUID } from 'node:crypto';
import type { CreateProduct, UpdateProduct } from '@stockroom/shared';
import type { ProductRepository, StoredProduct } from './types.ts';

export interface MemoryRepositoryOptions {
  /** Called after every successful mutation with the full product list. */
  onChange?: (products: StoredProduct[]) => Promise<void>;
  /** Injectable clock, used by tests for deterministic timestamps. */
  now?: () => Date;
}

/**
 * Keeps products in memory. Used directly by tests and wrapped by the
 * JSON file repository for persistence.
 */
export class MemoryProductRepository implements ProductRepository {
  private products: StoredProduct[];
  private readonly onChange?: MemoryRepositoryOptions['onChange'];
  private readonly now: () => Date;

  constructor(initial: StoredProduct[] = [], options: MemoryRepositoryOptions = {}) {
    this.products = initial.map((product) => ({ ...product }));
    this.onChange = options.onChange;
    this.now = options.now ?? (() => new Date());
  }

  async list(): Promise<StoredProduct[]> {
    return this.products.map((product) => ({ ...product }));
  }

  async findById(id: string): Promise<StoredProduct | undefined> {
    const product = this.products.find((candidate) => candidate.id === id);
    return product ? { ...product } : undefined;
  }

  async findBySku(sku: string): Promise<StoredProduct | undefined> {
    const normalized = sku.toUpperCase();
    const product = this.products.find((candidate) => candidate.sku === normalized);
    return product ? { ...product } : undefined;
  }

  async create(input: CreateProduct): Promise<StoredProduct> {
    const timestamp = this.now().toISOString();
    const product: StoredProduct = {
      id: `prd_${randomUUID().replaceAll('-', '').slice(0, 12)}`,
      ...input,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    this.products.push(product);
    await this.onChange?.(this.products);
    return { ...product };
  }

  async update(id: string, changes: UpdateProduct): Promise<StoredProduct | undefined> {
    const index = this.products.findIndex((candidate) => candidate.id === id);
    const existing = this.products[index];
    if (!existing) return undefined;

    const definedChanges = Object.fromEntries(
      Object.entries(changes).filter(([, value]) => value !== undefined),
    ) as UpdateProduct;

    const updated: StoredProduct = {
      ...existing,
      ...definedChanges,
      updatedAt: this.now().toISOString(),
    };
    this.products[index] = updated;
    await this.onChange?.(this.products);
    return { ...updated };
  }
}
