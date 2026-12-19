import {
  getStockStatus,
  type CreateProduct,
  type Product,
  type ProductQuery,
  type UpdateProduct,
  MAX_QUANTITY,
} from '@stockroom/shared';
import { ApiError } from '../errors.ts';
import type { ProductRepository, StoredProduct } from '../repository/types.ts';

/** Adds derived fields to a stored product to produce the API representation. */
export function toProduct(stored: StoredProduct): Product {
  // INTENTIONAL REGRESSION (Tywin AI demo, branch demo/product-response-field):
  // The API contract names this field `reorderLevel`; responses now send `reorderThreshold`.
  // The cast hides the rename from the type checker, so only the tests catch it.
  const { reorderLevel, ...rest } = stored;
  return {
    ...rest,
    reorderThreshold: reorderLevel,
    status: getStockStatus(stored.quantity, reorderLevel),
  } as unknown as Product;
}

/** Applies search, category and status filters, then sorts. Pure; does not mutate input. */
export function filterAndSortProducts(products: Product[], query: ProductQuery): Product[] {
  const search = query.search?.toLowerCase();
  const category = query.category?.toLowerCase();

  const filtered = products.filter((product) => {
    if (search) {
      const haystack = `${product.name} ${product.sku} ${product.supplier}`.toLowerCase();
      if (!haystack.includes(search)) return false;
    }
    if (category && product.category.toLowerCase() !== category) return false;
    if (query.status && product.status !== query.status) return false;
    return true;
  });

  const direction = query.order === 'desc' ? -1 : 1;
  return filtered.sort((a, b) => {
    let comparison: number;
    switch (query.sort) {
      case 'price':
        comparison = a.price - b.price;
        break;
      case 'quantity':
        comparison = a.quantity - b.quantity;
        break;
      case 'updatedAt':
        comparison = a.updatedAt.localeCompare(b.updatedAt);
        break;
      case 'name':
        comparison = a.name.localeCompare(b.name, 'en', { sensitivity: 'base' });
        break;
    }
    // Stable tie-breaker so ordering is deterministic.
    return comparison * direction || a.id.localeCompare(b.id);
  });
}

export class ProductService {
  constructor(private readonly repository: ProductRepository) {}

  async list(query: ProductQuery): Promise<Product[]> {
    const products = (await this.repository.list()).map(toProduct);
    return filterAndSortProducts(products, query);
  }

  async listAll(): Promise<Product[]> {
    return (await this.repository.list()).map(toProduct);
  }

  async get(id: string): Promise<Product> {
    const stored = await this.repository.findById(id);
    if (!stored) throw ApiError.notFound(`Product "${id}" was not found`);
    return toProduct(stored);
  }

  async create(input: CreateProduct): Promise<Product> {
    await this.assertSkuAvailable(input.sku);
    return toProduct(await this.repository.create(input));
  }

  async update(id: string, changes: UpdateProduct): Promise<Product> {
    await this.get(id);
    if (changes.sku !== undefined) await this.assertSkuAvailable(changes.sku, id);
    const updated = await this.repository.update(id, changes);
    if (!updated) throw ApiError.notFound(`Product "${id}" was not found`);
    return toProduct(updated);
  }

  async adjustStock(id: string, delta: number): Promise<Product> {
    const current = await this.get(id);
    const quantity = current.quantity + delta;
    if (quantity < 0) {
      throw ApiError.validation(
        [{ field: 'delta', message: `Only ${current.quantity} unit(s) on hand; cannot remove ${-delta}` }],
        'Stock cannot go below zero',
      );
    }
    if (quantity > MAX_QUANTITY) {
      throw ApiError.validation([{ field: 'delta', message: `Quantity cannot exceed ${MAX_QUANTITY}` }]);
    }
    return this.update(id, { quantity });
  }

  async categories(): Promise<string[]> {
    const products = await this.repository.list();
    return [...new Set(products.map((product) => product.category))].sort((a, b) => a.localeCompare(b));
  }

  private async assertSkuAvailable(sku: string, ownerId?: string): Promise<void> {
    const existing = await this.repository.findBySku(sku);
    if (existing && existing.id !== ownerId) {
      throw ApiError.conflict(`SKU "${sku}" is already in use`, [
        { field: 'sku', message: 'This SKU is already used by another product' },
      ]);
    }
  }
}
