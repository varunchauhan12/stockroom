import type { InventoryStats } from '@stockroom/shared';
import { formatCurrency, formatNumber } from '../lib/format.ts';

export function CategoryBreakdown({ stats }: { stats: InventoryStats | null }) {
  const categories = stats?.categories ?? [];
  const maxValue = Math.max(1, ...categories.map((category) => category.inventoryValue));

  return (
    <section aria-labelledby="categories-heading" className="h-full rounded-2xl border border-slate-200 bg-white shadow-sm">
      <header className="border-b border-slate-100 px-5 py-4">
        <h2 id="categories-heading" className="text-sm font-semibold text-slate-900">
          Value by category
        </h2>
        <p className="text-xs text-slate-500">Price × quantity on hand</p>
      </header>
      <ul className="space-y-4 px-5 py-5">
        {categories.map((category) => (
          <li key={category.category}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="font-medium text-slate-700">{category.category}</span>
              <span className="font-semibold text-slate-900 tabular-nums">{formatCurrency(category.inventoryValue)}</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500"
                style={{ width: `${(category.inventoryValue / maxValue) * 100}%` }}
              />
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {category.productCount} products · {formatNumber(category.totalUnits)} units
            </p>
          </li>
        ))}
        {stats && categories.length === 0 && <li className="text-sm text-slate-500">No products yet.</li>}
      </ul>
    </section>
  );
}
