/**
 * Stockroom API contracts.
 *
 * This file is the single source of truth for the shapes exchanged between
 * the frontend and the backend. The backend validates every request body and
 * query string with these schemas, and the frontend uses the inferred types
 * for its API client. See docs/API.md for the HTTP-level description.
 */
import { z } from 'zod';

// ---------------------------------------------------------------------------
// Primitives
// ---------------------------------------------------------------------------

export const STOCK_STATUSES = ['in_stock', 'low_stock', 'out_of_stock'] as const;
export const StockStatusSchema = z.enum(STOCK_STATUSES);
export type StockStatus = z.infer<typeof StockStatusSchema>;

export const SORT_FIELDS = ['name', 'price', 'quantity', 'updatedAt'] as const;
export const SortFieldSchema = z.enum(SORT_FIELDS);
export type SortField = z.infer<typeof SortFieldSchema>;

export const SortOrderSchema = z.enum(['asc', 'desc']);
export type SortOrder = z.infer<typeof SortOrderSchema>;

export const MAX_PRICE = 1_000_000;
export const MAX_QUANTITY = 1_000_000;

/** True when the value has at most two decimal places (whole cents). */
export function hasAtMostTwoDecimals(value: number): boolean {
  return Math.abs(Math.round(value * 100) - value * 100) < 1e-6;
}

const nameField = z.string().trim().min(1, 'Name is required').max(120, 'Name must be 120 characters or fewer');

const skuField = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9][A-Z0-9-]{2,31}$/, 'SKU must be 3-32 characters: letters, digits and dashes');

const categoryField = z
  .string()
  .trim()
  .min(1, 'Category is required')
  .max(60, 'Category must be 60 characters or fewer');

const priceField = z
  .number({ error: 'Price must be a number' })
  .min(0, 'Price cannot be negative')
  .max(MAX_PRICE, `Price cannot exceed ${MAX_PRICE}`)
  .refine(hasAtMostTwoDecimals, 'Price can have at most two decimal places');

const quantityField = z
  .number({ error: 'Quantity must be a number' })
  .int('Quantity must be a whole number')
  .min(0, 'Quantity cannot be negative')
  .max(MAX_QUANTITY, `Quantity cannot exceed ${MAX_QUANTITY}`);

const reorderLevelField = z
  .number({ error: 'Reorder level must be a number' })
  .int('Reorder level must be a whole number')
  .min(0, 'Reorder level cannot be negative')
  .max(MAX_QUANTITY, `Reorder level cannot exceed ${MAX_QUANTITY}`);

const supplierField = z.string().trim().max(80, 'Supplier must be 80 characters or fewer');

// ---------------------------------------------------------------------------
// Product
// ---------------------------------------------------------------------------

export const ProductSchema = z.object({
  id: z.string().min(1),
  sku: z.string(),
  name: z.string(),
  category: z.string(),
  /** Unit price in US dollars, at most two decimal places. */
  price: z.number(),
  /** Units currently on hand. */
  quantity: z.number().int(),
  /** A product is low on stock when 0 < quantity <= reorderLevel. */
  reorderLevel: z.number().int(),
  supplier: z.string(),
  /** Derived by the server from quantity and reorderLevel. */
  status: StockStatusSchema,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type Product = z.infer<typeof ProductSchema>;

/** Body of POST /api/products. */
export const CreateProductSchema = z.strictObject({
  sku: skuField,
  name: nameField,
  category: categoryField,
  price: priceField,
  quantity: quantityField,
  reorderLevel: reorderLevelField,
  supplier: supplierField.default(''),
});
export type CreateProductInput = z.input<typeof CreateProductSchema>;
export type CreateProduct = z.output<typeof CreateProductSchema>;

/** Body of PATCH /api/products/:id. Every field is optional, but at least one is required. */
export const UpdateProductSchema = z
  .strictObject({
    sku: skuField.optional(),
    name: nameField.optional(),
    category: categoryField.optional(),
    price: priceField.optional(),
    quantity: quantityField.optional(),
    reorderLevel: reorderLevelField.optional(),
    supplier: supplierField.optional(),
  })
  .refine((value) => Object.values(value).some((field) => field !== undefined), {
    message: 'Provide at least one field to update',
  });
export type UpdateProductInput = z.input<typeof UpdateProductSchema>;
export type UpdateProduct = z.output<typeof UpdateProductSchema>;

/** Body of POST /api/products/:id/adjust-stock. */
export const AdjustStockSchema = z.strictObject({
  delta: z
    .number({ error: 'Delta must be a number' })
    .int('Delta must be a whole number')
    .refine((value) => value !== 0, 'Delta cannot be zero')
    .refine((value) => Math.abs(value) <= MAX_QUANTITY, `Delta cannot exceed ${MAX_QUANTITY}`),
});
export type AdjustStockInput = z.input<typeof AdjustStockSchema>;

/** Query string of GET /api/products. */
export const ProductQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  category: z.string().trim().max(60).optional(),
  status: StockStatusSchema.optional(),
  sort: SortFieldSchema.default('name'),
  order: SortOrderSchema.default('asc'),
});
export type ProductQueryInput = z.input<typeof ProductQuerySchema>;
export type ProductQuery = z.output<typeof ProductQuerySchema>;

// ---------------------------------------------------------------------------
// Inventory statistics
// ---------------------------------------------------------------------------

export const CategorySummarySchema = z.object({
  category: z.string(),
  productCount: z.number().int(),
  totalUnits: z.number().int(),
  inventoryValue: z.number(),
});
export type CategorySummary = z.infer<typeof CategorySummarySchema>;

export const InventoryStatsSchema = z.object({
  totalProducts: z.number().int(),
  totalUnits: z.number().int(),
  /** Sum of price * quantity over all products, rounded to cents. */
  inventoryValue: z.number(),
  inStockCount: z.number().int(),
  lowStockCount: z.number().int(),
  outOfStockCount: z.number().int(),
  categories: z.array(CategorySummarySchema),
});
export type InventoryStats = z.infer<typeof InventoryStatsSchema>;

// ---------------------------------------------------------------------------
// Response envelopes
// ---------------------------------------------------------------------------

export const ProductListResponseSchema = z.object({
  data: z.array(ProductSchema),
  meta: z.object({ total: z.number().int() }),
});
export type ProductListResponse = z.infer<typeof ProductListResponseSchema>;

export const ProductResponseSchema = z.object({ data: ProductSchema });
export type ProductResponse = z.infer<typeof ProductResponseSchema>;

export const StatsResponseSchema = z.object({ data: InventoryStatsSchema });
export type StatsResponse = z.infer<typeof StatsResponseSchema>;

export const CategoriesResponseSchema = z.object({ data: z.array(z.string()) });
export type CategoriesResponse = z.infer<typeof CategoriesResponseSchema>;

export const HealthResponseSchema = z.object({
  status: z.literal('ok'),
  uptimeSeconds: z.number(),
});
export type HealthResponse = z.infer<typeof HealthResponseSchema>;

export const ERROR_CODES = ['VALIDATION_ERROR', 'NOT_FOUND', 'CONFLICT', 'INTERNAL_ERROR'] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

export const FieldErrorSchema = z.object({ field: z.string(), message: z.string() });
export type FieldError = z.infer<typeof FieldErrorSchema>;

export const ErrorResponseSchema = z.object({
  error: z.object({
    code: z.enum(ERROR_CODES),
    message: z.string(),
    details: z.array(FieldErrorSchema).optional(),
  }),
});
export type ErrorResponse = z.infer<typeof ErrorResponseSchema>;
