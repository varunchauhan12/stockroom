import { SORT_FIELDS, STOCK_STATUS_LABELS, STOCK_STATUSES, type SortField, type StockStatus } from '@stockroom/shared';
import { ArrowDownWideNarrow, ArrowUpNarrowWide, Search, X } from 'lucide-react';
import type { ProductFilters as Filters } from '../hooks/useInventory.ts';

const SORT_LABELS: Record<SortField, string> = {
  name: 'Name',
  price: 'Price',
  quantity: 'Quantity',
  updatedAt: 'Last updated',
};

interface ProductFiltersProps {
  filters: Filters;
  categories: string[];
  onChange: (changes: Partial<Filters>) => void;
  onReset: () => void;
}

const selectClass =
  'h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 shadow-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none';

export function ProductFilters({ filters, categories, onChange, onReset }: ProductFiltersProps) {
  const isFiltered = filters.search !== '' || filters.category !== '' || filters.status !== '';

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
      <label className="relative flex-1">
        <span className="sr-only">Search products</span>
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={filters.search}
          onChange={(event) => onChange({ search: event.target.value })}
          placeholder="Search by name, SKU or supplier"
          className="h-10 w-full rounded-lg border border-slate-200 bg-white pr-3 pl-9 text-sm shadow-sm placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
        />
      </label>

      <div className="flex flex-wrap items-center gap-2">
        <label>
          <span className="sr-only">Category</span>
          <select
            aria-label="Category"
            value={filters.category}
            onChange={(event) => onChange({ category: event.target.value })}
            className={selectClass}
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </label>

        <label>
          <span className="sr-only">Stock status</span>
          <select
            aria-label="Stock status"
            value={filters.status}
            onChange={(event) => onChange({ status: event.target.value as StockStatus | '' })}
            className={selectClass}
          >
            <option value="">All statuses</option>
            {STOCK_STATUSES.map((status) => (
              <option key={status} value={status}>
                {STOCK_STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </label>

        <label>
          <span className="sr-only">Sort by</span>
          <select
            aria-label="Sort by"
            value={filters.sort}
            onChange={(event) => onChange({ sort: event.target.value as SortField })}
            className={selectClass}
          >
            {SORT_FIELDS.map((field) => (
              <option key={field} value={field}>
                Sort: {SORT_LABELS[field]}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          onClick={() => onChange({ order: filters.order === 'asc' ? 'desc' : 'asc' })}
          className="grid size-10 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-50"
          aria-label={filters.order === 'asc' ? 'Sort descending' : 'Sort ascending'}
          title={filters.order === 'asc' ? 'Ascending' : 'Descending'}
        >
          {filters.order === 'asc' ? (
            <ArrowUpNarrowWide className="size-4" />
          ) : (
            <ArrowDownWideNarrow className="size-4" />
          )}
        </button>

        {isFiltered && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex h-10 items-center gap-1 rounded-lg px-3 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
          >
            <X className="size-4" />
            Clear
          </button>
        )}
      </div>
    </div>
  );
}
