import { STOCK_STATUS_LABELS, type StockStatus } from '@stockroom/shared';

const STYLES: Record<StockStatus, { badge: string; dot: string }> = {
  in_stock: { badge: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20', dot: 'bg-emerald-500' },
  low_stock: { badge: 'bg-amber-50 text-amber-800 ring-amber-600/25', dot: 'bg-amber-500' },
  out_of_stock: { badge: 'bg-rose-50 text-rose-700 ring-rose-600/20', dot: 'bg-rose-500' },
};

export function StockBadge({ status }: { status: StockStatus }) {
  const style = STYLES[status];
  return (
    <span
      data-testid="stock-badge"
      data-status={status}
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset ${style.badge}`}
    >
      <span className={`size-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
      {STOCK_STATUS_LABELS[status]}
    </span>
  );
}
