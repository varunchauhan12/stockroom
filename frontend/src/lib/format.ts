const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const compactCurrency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  minimumFractionDigits: 0,
  maximumFractionDigits: 1,
});
const integer = new Intl.NumberFormat('en-US');

export function formatCurrency(amount: number): string {
  return currency.format(amount);
}

/** Uses compact notation ($12.3K) for large amounts and full precision otherwise. */
export function formatCurrencyCompact(amount: number): string {
  return Math.abs(amount) >= 100_000 ? compactCurrency.format(amount) : currency.format(amount);
}

export function formatNumber(value: number): string {
  return integer.format(value);
}

export function formatRelativeDate(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  const diffDays = Math.floor((now.getTime() - date.getTime()) / 86_400_000);
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 30) return `${diffDays} days ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
