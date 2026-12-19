import type { Product } from '@stockroom/shared';
import { CheckCircle2 } from 'lucide-react';
import { formatNumber } from '../lib/format.ts';
import { StockBadge } from './StockBadge.tsx';

interface LowStockPanelProps {
  products: Product[];
  onSelect: (product: Product) => void;
}

export function LowStockPanel({ products, onSelect }: LowStockPanelProps) {
  return (
    <section
      aria-labelledby="attention-heading"
      className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white shadow-sm"
    >
      <header className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <div>
          <h2 id="attention-heading" className="text-sm font-semibold text-slate-900">
            Needs attention
          </h2>
          <p className="text-xs text-slate-500">Products at or below their reorder level</p>
        </div>
        {products.length > 0 && (
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
            {products.length}
          </span>
        )}
      </header>

      {products.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 px-5 py-10 text-center">
          <CheckCircle2 className="size-8 text-emerald-500" />
          <p className="text-sm font-medium text-slate-700">All products are well stocked</p>
        </div>
      ) : (
        <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto" data-testid="attention-list">
          {products.map((product) => (
            <li key={product.id}>
              <button
                type="button"
                onClick={() => onSelect(product)}
                className="flex w-full items-center justify-between gap-3 px-5 py-3 text-left transition hover:bg-slate-50 focus-visible:bg-slate-50 focus-visible:outline-none"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">{product.name}</p>
                  <p className="text-xs text-slate-500">
                    {formatNumber(product.quantity)} on hand · reorder at {formatNumber(product.reorderLevel)}
                  </p>
                </div>
                <StockBadge status={product.status} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
