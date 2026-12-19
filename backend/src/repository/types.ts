import type { CreateProduct, UpdateProduct } from '@stockroom/shared';

/** A product as persisted. `status` is derived and therefore not stored. */
export interface StoredProduct {
  id: string;
  sku: string;
  name: string;
  category: string;
  price: number;
  quantity: number;
  reorderLevel: number;
  supplier: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProductRepository {
  list(): Promise<StoredProduct[]>;
  findById(id: string): Promise<StoredProduct | undefined>;
  findBySku(sku: string): Promise<StoredProduct | undefined>;
  create(input: CreateProduct): Promise<StoredProduct>;
  update(id: string, changes: UpdateProduct): Promise<StoredProduct | undefined>;
}
