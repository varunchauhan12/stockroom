import type { CreateProduct, Product } from '@stockroom/shared';
import { getStockStatus } from '@stockroom/shared';
import { Loader2, X } from 'lucide-react';
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ApiClientError } from '../api/client.ts';
import {
  EMPTY_PRODUCT_FORM,
  productToFormValues,
  validateProductForm,
  type ProductFormErrors,
  type ProductFormValues,
} from '../lib/productForm.ts';
import { StockBadge } from './StockBadge.tsx';

interface ProductFormModalProps {
  /** The product being edited, or `null` to create a new one. */
  product: Product | null;
  categories: string[];
  onClose: () => void;
  onSubmit: (values: CreateProduct) => Promise<void>;
}

const inputClass =
  'mt-1 block h-10 w-full rounded-lg border bg-white px-3 text-sm shadow-sm placeholder:text-slate-400 focus:ring-2 focus:outline-none';

function Field({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  children: (props: { id: string; className: string; 'aria-invalid': boolean; 'aria-describedby'?: string }) => ReactNode;
}) {
  const id = useId();
  const messageId = `${id}-message`;
  const className = `${inputClass} ${
    error
      ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/20'
      : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20'
  }`;
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-slate-700">
        {label}
      </label>
      {children({ id, className, 'aria-invalid': Boolean(error), 'aria-describedby': error || hint ? messageId : undefined })}
      {error ? (
        <p id={messageId} className="mt-1 text-xs text-rose-600" role="alert">
          {error}
        </p>
      ) : (
        hint && (
          <p id={messageId} className="mt-1 text-xs text-slate-500">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

export function ProductFormModal({ product, categories, onClose, onSubmit }: ProductFormModalProps) {
  const isEdit = product !== null;
  const [values, setValues] = useState<ProductFormValues>(() =>
    product ? productToFormValues(product) : EMPTY_PRODUCT_FORM,
  );
  const [errors, setErrors] = useState<ProductFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const categoryListId = useId();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    dialogRef.current?.querySelector<HTMLInputElement>('input')?.focus();
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose, submitting]);

  const set = (field: keyof ProductFormValues) => (event: { target: { value: string } }) => {
    setValues((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const quantity = Number(values.quantity);
  const reorderLevel = Number(values.reorderLevel);
  const previewStatus =
    Number.isFinite(quantity) && Number.isFinite(reorderLevel) && values.quantity !== '' && values.reorderLevel !== ''
      ? getStockStatus(quantity, reorderLevel)
      : null;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);
    const result = validateProductForm(values);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(result.data);
    } catch (error) {
      if (error instanceof ApiClientError && error.details.length > 0) {
        const fieldErrors: ProductFormErrors = {};
        for (const detail of error.details) {
          if (detail.field in values) fieldErrors[detail.field as keyof ProductFormValues] = detail.message;
        }
        setErrors(fieldErrors);
      }
      setFormError(error instanceof Error ? error.message : 'Something went wrong');
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-slate-900/40 p-4 backdrop-blur-sm sm:items-center">
      <div className="absolute inset-0" onClick={() => !submitting && onClose()} aria-hidden="true" />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative w-full max-w-lg rounded-2xl bg-white shadow-xl ring-1 ring-slate-900/5"
      >
        <header className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 id={titleId} className="text-base font-semibold text-slate-900">
              {isEdit ? 'Edit product' : 'Add product'}
            </h2>
            <p className="text-sm text-slate-500">
              {isEdit ? `Update details for ${product.name}.` : 'Add a new product to your inventory.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close"
          >
            <X className="size-5" />
          </button>
        </header>

        <form onSubmit={handleSubmit} noValidate>
          <div className="grid gap-4 px-6 py-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field label="Name" error={errors.name}>
                {(props) => <input {...props} value={values.name} onChange={set('name')} placeholder="Wireless Mouse" />}
              </Field>
            </div>
            <Field label="SKU" error={errors.sku}>
              {(props) => (
                <input
                  {...props}
                  className={`${props.className} font-mono uppercase`}
                  value={values.sku}
                  onChange={set('sku')}
                  placeholder="ELEC-1001"
                />
              )}
            </Field>
            <Field label="Category" error={errors.category}>
              {(props) => (
                <>
                  <input
                    {...props}
                    list={categoryListId}
                    value={values.category}
                    onChange={set('category')}
                    placeholder="Electronics"
                  />
                  <datalist id={categoryListId}>
                    {categories.map((category) => (
                      <option key={category} value={category} />
                    ))}
                  </datalist>
                </>
              )}
            </Field>
            <Field label="Price (USD)" error={errors.price}>
              {(props) => (
                <input
                  {...props}
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  value={values.price}
                  onChange={set('price')}
                  placeholder="0.00"
                />
              )}
            </Field>
            <Field label="Supplier" error={errors.supplier}>
              {(props) => <input {...props} value={values.supplier} onChange={set('supplier')} placeholder="Optional" />}
            </Field>
            <Field label="Quantity on hand" error={errors.quantity}>
              {(props) => (
                <input {...props} type="number" inputMode="numeric" min="0" step="1" value={values.quantity} onChange={set('quantity')} />
              )}
            </Field>
            <Field label="Reorder level" error={errors.reorderLevel} hint="Low-stock alert at or below this quantity">
              {(props) => (
                <input
                  {...props}
                  type="number"
                  inputMode="numeric"
                  min="0"
                  step="1"
                  value={values.reorderLevel}
                  onChange={set('reorderLevel')}
                />
              )}
            </Field>
          </div>

          {formError && (
            <p className="mx-6 mb-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700" role="alert">
              {formError}
            </p>
          )}

          <footer className="flex items-center justify-between gap-3 rounded-b-2xl border-t border-slate-100 bg-slate-50 px-6 py-4">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              {previewStatus && (
                <>
                  Status after saving: <StockBadge status={previewStatus} />
                </>
              )}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="h-9 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-500 disabled:opacity-70"
              >
                {submitting && <Loader2 className="size-4 animate-spin" />}
                {isEdit ? 'Save changes' : 'Add product'}
              </button>
            </div>
          </footer>
        </form>
      </div>
    </div>
  );
}
