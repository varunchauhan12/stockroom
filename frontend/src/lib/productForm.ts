import { CreateProductSchema, type CreateProduct, type Product } from '@stockroom/shared';

/** Form state keeps every field as a string so inputs stay controlled. */
export interface ProductFormValues {
  sku: string;
  name: string;
  category: string;
  price: string;
  quantity: string;
  reorderLevel: string;
  supplier: string;
}

export type ProductFormErrors = Partial<Record<keyof ProductFormValues, string>>;

export const EMPTY_PRODUCT_FORM: ProductFormValues = {
  sku: '',
  name: '',
  category: '',
  price: '',
  quantity: '0',
  reorderLevel: '10',
  supplier: '',
};

export function productToFormValues(product: Product): ProductFormValues {
  return {
    sku: product.sku,
    name: product.name,
    category: product.category,
    price: String(product.price),
    quantity: String(product.quantity),
    reorderLevel: String(product.reorderLevel),
    supplier: product.supplier,
  };
}

function toNumber(value: string): number {
  return value.trim() === '' ? Number.NaN : Number(value);
}

/**
 * Validates form values with the shared CreateProductSchema, so the client
 * enforces the same rules as the API.
 */
export function validateProductForm(
  values: ProductFormValues,
): { ok: true; data: CreateProduct } | { ok: false; errors: ProductFormErrors } {
  const result = CreateProductSchema.safeParse({
    sku: values.sku,
    name: values.name,
    category: values.category,
    price: toNumber(values.price),
    quantity: toNumber(values.quantity),
    reorderLevel: toNumber(values.reorderLevel),
    supplier: values.supplier,
  });
  if (result.success) return { ok: true, data: result.data };

  const errors: ProductFormErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0] as keyof ProductFormValues | undefined;
    if (field && !errors[field]) errors[field] = issue.message;
  }
  return { ok: false, errors };
}

/** Returns only the fields that differ from the original product, for PATCH requests. */
export function diffProduct(original: Product, next: CreateProduct): Partial<CreateProduct> {
  const changes: Partial<CreateProduct> = {};
  for (const key of Object.keys(next) as (keyof CreateProduct)[]) {
    if (next[key] !== original[key]) {
      (changes as Record<string, unknown>)[key] = next[key];
    }
  }
  return changes;
}
