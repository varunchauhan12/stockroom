import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  CreateProductInput,
  InventoryStats,
  Product,
  SortField,
  SortOrder,
  StockStatus,
  UpdateProductInput,
} from '@stockroom/shared';
import { api as defaultApi, type StockroomApi } from '../api/client.ts';
import { useDebouncedValue } from './useDebouncedValue.ts';

export interface ProductFilters {
  search: string;
  category: string;
  status: StockStatus | '';
  sort: SortField;
  order: SortOrder;
}

export const DEFAULT_FILTERS: ProductFilters = {
  search: '',
  category: '',
  status: '',
  sort: 'name',
  order: 'asc',
};

const SEARCH_DEBOUNCE_MS = 250;

/**
 * Loads products (filtered on the server), dashboard stats and categories,
 * and exposes mutations that refresh all three afterwards.
 */
export function useInventory(client: StockroomApi = defaultApi) {
  const [filters, setFilters] = useState<ProductFilters>(DEFAULT_FILTERS);
  const [products, setProducts] = useState<Product[]>([]);
  const [stats, setStats] = useState<InventoryStats | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [attention, setAttention] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);

  const debouncedSearch = useDebouncedValue(filters.search, SEARCH_DEBOUNCE_MS);
  const latestRequest = useRef(0);

  useEffect(() => {
    const requestId = ++latestRequest.current;
    setLoadingProducts(true);
    client
      .listProducts({
        search: debouncedSearch.trim() || undefined,
        category: filters.category || undefined,
        status: filters.status || undefined,
        sort: filters.sort,
        order: filters.order,
      })
      .then((data) => {
        if (requestId !== latestRequest.current) return;
        setProducts(data);
        setError(null);
      })
      .catch((reason: unknown) => {
        if (requestId !== latestRequest.current) return;
        setError(reason instanceof Error ? reason.message : 'Failed to load products');
      })
      .finally(() => {
        if (requestId === latestRequest.current) setLoadingProducts(false);
      });
  }, [client, debouncedSearch, filters.category, filters.status, filters.sort, filters.order, revision]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([client.getStats(), client.listCategories(), client.listProducts({ sort: 'quantity', order: 'asc' })])
      .then(([nextStats, nextCategories, byQuantity]) => {
        if (cancelled) return;
        setStats(nextStats);
        setCategories(nextCategories);
        setAttention(byQuantity.filter((product) => product.status !== 'in_stock'));
      })
      .catch((reason: unknown) => {
        if (!cancelled) setError(reason instanceof Error ? reason.message : 'Failed to load statistics');
      });
    return () => {
      cancelled = true;
    };
  }, [client, revision]);

  const refresh = useCallback(() => setRevision((value) => value + 1), []);

  const updateFilters = useCallback((changes: Partial<ProductFilters>) => {
    setFilters((current) => ({ ...current, ...changes }));
  }, []);

  const resetFilters = useCallback(() => setFilters(DEFAULT_FILTERS), []);

  const createProduct = useCallback(
    async (input: CreateProductInput) => {
      const created = await client.createProduct(input);
      refresh();
      return created;
    },
    [client, refresh],
  );

  const updateProduct = useCallback(
    async (id: string, changes: UpdateProductInput) => {
      const updated = await client.updateProduct(id, changes);
      refresh();
      return updated;
    },
    [client, refresh],
  );

  const adjustStock = useCallback(
    async (id: string, delta: number) => {
      const updated = await client.adjustStock(id, { delta });
      refresh();
      return updated;
    },
    [client, refresh],
  );

  return {
    filters,
    updateFilters,
    resetFilters,
    products,
    stats,
    categories,
    /** Low-stock and out-of-stock products, independent of the active filters. */
    attention,
    loadingProducts,
    error,
    refresh,
    createProduct,
    updateProduct,
    adjustStock,
  };
}
