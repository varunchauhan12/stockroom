/**
 * Typed client for the Stockroom API. Request and response types come from
 * @stockroom/shared, the same contracts the backend validates against.
 */
import type {
  AdjustStockInput,
  CategoriesResponse,
  CreateProductInput,
  ErrorResponse,
  FieldError,
  InventoryStats,
  Product,
  ProductListResponse,
  ProductQueryInput,
  ProductResponse,
  StatsResponse,
  UpdateProductInput,
} from '@stockroom/shared';

export const API_BASE = '/api';

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: FieldError[];

  constructor(status: number, code: string, message: string, details: FieldError[] = []) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: { Accept: 'application/json', ...(init.body ? { 'Content-Type': 'application/json' } : {}), ...init.headers },
    });
  } catch {
    throw new ApiClientError(0, 'NETWORK_ERROR', 'Could not reach the Stockroom API. Is the backend running?');
  }

  const body: unknown = await response.json().catch(() => undefined);
  if (!response.ok) {
    const error = (body as Partial<ErrorResponse> | undefined)?.error;
    throw new ApiClientError(
      response.status,
      error?.code ?? 'HTTP_ERROR',
      error?.message ?? `Request failed with status ${response.status}`,
      error?.details,
    );
  }
  return body as T;
}

export function buildProductQueryString(query: ProductQueryInput): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== '') params.set(key, String(value));
  }
  const text = params.toString();
  return text ? `?${text}` : '';
}

export const api = {
  async listProducts(query: ProductQueryInput = {}): Promise<Product[]> {
    const body = await request<ProductListResponse>(`/products${buildProductQueryString(query)}`);
    return body.data;
  },

  async getProduct(id: string): Promise<Product> {
    return (await request<ProductResponse>(`/products/${encodeURIComponent(id)}`)).data;
  },

  async createProduct(input: CreateProductInput): Promise<Product> {
    const body = await request<ProductResponse>('/products', { method: 'POST', body: JSON.stringify(input) });
    return body.data;
  },

  async updateProduct(id: string, changes: UpdateProductInput): Promise<Product> {
    const body = await request<ProductResponse>(`/products/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(changes),
    });
    return body.data;
  },

  async adjustStock(id: string, input: AdjustStockInput): Promise<Product> {
    const body = await request<ProductResponse>(`/products/${encodeURIComponent(id)}/adjust-stock`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return body.data;
  },

  async getStats(): Promise<InventoryStats> {
    return (await request<StatsResponse>('/stats')).data;
  },

  async listCategories(): Promise<string[]> {
    return (await request<CategoriesResponse>('/categories')).data;
  },
};

export type StockroomApi = typeof api;
