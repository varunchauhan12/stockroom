import type { Product } from '@stockroom/shared';
import { Minus, PackageSearch, Pencil, Plus, X } from 'lucide-react';
import { formatCurrency, formatNumber, formatRelativeDate } from '../lib/format.ts';
import { StockBadge } from './StockBadge.tsx';

interface ProductTableProps {
  products: Product[];
  loading: boolean;
  onEdit: (product: Product) => void;
  onAdjust: (product: Product, delta: number) => void;
  pendingIds: ReadonlySet<string>;
  /** When provided, the empty state offers a button that clears every filter. */
  onClearFilters?: () => void;
}

const BAR_COLORS: Record<Product['status'], string> = {
  in_stock: 'bg-emerald-500',
  low_stock: 'bg-amber-500',
  out_of_stock: 'bg-rose-500',
};

/** Fill relative to twice the reorder level, so "at reorder level" shows as half full. */
function stockFill(product: Product): number {
  const target = Math.max(product.reorderLevel * 2, 1);
  return Math.min(100, (product.quantity / target) * 100);
}

const iconButton =
  'grid size-7 place-items-center rounded-md border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40';

export function ProductTable({ products, loading, onEdit, onAdjust, pendingIds, onClearFilters }: ProductTableProps) {
  if (!loading && products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
        <PackageSearch className="size-10 text-slate-300" />
        <p className="text-sm font-medium text-slate-700">No products match your filters</p>
        <p className="text-xs text-slate-500">Try a different search term or clear the filters.</p>
        {onClearFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="mt-2 inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <X className="size-4" />
            Clear filters
          </button>
        )}
      </div>
    );
  }

  return (
    <div className={`overflow-x-auto transition-opacity ${loading ? 'opacity-60' : ''}`} aria-busy={loading}>
      <table className="min-w-full text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-left text-xs font-medium tracking-wide text-slate-500 uppercase">
            <th scope="col" className="py-3 pr-4 pl-5">Product</th>
            <th scope="col" className="px-4 py-3">Category</th>
            <th scope="col" className="px-4 py-3 text-right">Price</th>
            <th scope="col" className="px-4 py-3">Stock</th>
            <th scope="col" className="px-4 py-3">Status</th>
            <th scope="col" className="px-4 py-3">Updated</th>
            <th scope="col" className="py-3 pr-5 pl-4">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {products.map((product) => {
            const pending = pendingIds.has(product.id);
            return (
              <tr key={product.id} className="group hover:bg-slate-50/70" data-testid="product-row">
                <td className="py-3 pr-4 pl-5">
                  <p className="font-medium text-slate-900">{product.name}</p>
                  <p className="font-mono text-xs text-slate-500">
                    {product.sku}
                    {product.supplier && <span className="font-sans"> · {product.supplier}</span>}
                  </p>
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-slate-600">{product.category}</td>
                <td className="px-4 py-3 text-right font-medium whitespace-nowrap text-slate-900 tabular-nums">
                  {formatCurrency(product.price)}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className={iconButton}
                      onClick={() => onAdjust(product, -1)}
                      disabled={pending || product.quantity === 0}
                      aria-label={`Remove one unit of ${product.name}`}
                    >
                      <Minus className="size-3.5" />
                    </button>
                    <div className="w-16">
                      <p className="text-center font-semibold text-slate-900 tabular-nums" data-testid="quantity">
                        {formatNumber(product.quantity)}
                      </p>
                      <div className="mt-1 h-1 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${BAR_COLORS[product.status]}`}
                          style={{ width: `${stockFill(product)}%` }}
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      className={iconButton}
                      onClick={() => onAdjust(product, 1)}
                      disabled={pending}
                      aria-label={`Add one unit of ${product.name}`}
                    >
                      <Plus className="size-3.5" />
                    </button>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <StockBadge status={product.status} />
                </td>
                <td className="px-4 py-3 text-xs whitespace-nowrap text-slate-500">
                  {formatRelativeDate(product.updatedAt)}
                </td>
                <td className="py-3 pr-5 pl-4 text-right">
                  <button
                    type="button"
                    onClick={() => onEdit(product)}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-indigo-600 transition hover:bg-indigo-50"
                    aria-label={`Edit ${product.name}`}
                  >
                    <Pencil className="size-3.5" />
                    Edit
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
