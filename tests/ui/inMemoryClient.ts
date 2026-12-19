import {
  AdjustStockSchema,
  CreateProductSchema,
  ProductQuerySchema,
  UpdateProductSchema,
} from '@stockroom/shared';
import { ApiClientError, type StockroomApi } from '../../frontend/src/api/client.ts';
import { ApiError } from '../../backend/src/errors.ts';
import { MemoryProductRepository } from '../../backend/src/repository/memoryRepository.ts';
import { ProductService } from '../../backend/src/services/productService.ts';
import { computeInventoryStats } from '../../backend/src/services/statsService.ts';
import { loadSeed } from '../helpers/fixtures.ts';

/**
 * A StockroomApi implementation that calls the real backend service layer
 * in-process, so UI tests exercise real business rules without HTTP.
 */
export function createInMemoryClient(): StockroomApi {
  const service = new ProductService(new MemoryProductRepository(loadSeed()));
  return {
    listProducts: (query = {}) => call(() => service.list(ProductQuerySchema.parse(query))),
    getProduct: (id) => call(() => service.get(id)),
    createProduct: (input) => call(() => service.create(CreateProductSchema.parse(input))),
    updateProduct: (id, changes) => call(() => service.update(id, UpdateProductSchema.parse(changes))),
    adjustStock: (id, input) => call(() => service.adjustStock(id, AdjustStockSchema.parse(input).delta)),
    getStats: () => call(async () => computeInventoryStats(await service.listAll())),
    listCategories: () => call(() => service.categories()),
  };
}

/** Translates backend errors into the error type the real HTTP client throws. */
async function call<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    if (error instanceof ApiError) {
      throw new ApiClientError(error.status, error.code, error.message, error.details);
    }
    throw error;
  }
}
