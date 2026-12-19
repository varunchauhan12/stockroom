import type { InventoryStats } from '@stockroom/shared';
import { AlertTriangle, Boxes, CircleDollarSign, PackageX } from 'lucide-react';
import type { ReactNode } from 'react';
import { formatCurrencyCompact, formatNumber } from '../lib/format.ts';

interface StatCardProps {
  label: string;
  value: string;
  hint: string;
  icon: ReactNode;
  tone: 'indigo' | 'emerald' | 'amber' | 'rose';
}

const TONES: Record<StatCardProps['tone'], string> = {
  indigo: 'bg-indigo-50 text-indigo-600',
  emerald: 'bg-emerald-50 text-emerald-600',
  amber: 'bg-amber-50 text-amber-600',
  rose: 'bg-rose-50 text-rose-600',
};

function StatCard({ label, value, hint, icon, tone }: StatCardProps) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span className={`grid size-9 place-items-center rounded-xl ${TONES[tone]}`}>{icon}</span>
      </div>
      <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900" data-testid={`stat-${label}`}>
        {value}
      </p>
      <p className="mt-1 text-xs text-slate-500">{hint}</p>
    </div>
  );
}

function SkeletonCard() {
  return (
    <div className="h-[132px] animate-pulse rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="h-4 w-24 rounded bg-slate-100" />
      <div className="mt-4 h-8 w-20 rounded bg-slate-100" />
      <div className="mt-3 h-3 w-32 rounded bg-slate-100" />
    </div>
  );
}

export function StatsGrid({ stats }: { stats: InventoryStats | null }) {
  if (!stats) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <SkeletonCard key={index} />
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard
        label="Products"
        value={formatNumber(stats.totalProducts)}
        hint={`${stats.categories.length} categories`}
        icon={<Boxes className="size-5" />}
        tone="indigo"
      />
      <StatCard
        label="Inventory value"
        value={formatCurrencyCompact(stats.inventoryValue)}
        hint={`${formatNumber(stats.totalUnits)} units on hand`}
        icon={<CircleDollarSign className="size-5" />}
        tone="emerald"
      />
      <StatCard
        label="Low stock"
        value={formatNumber(stats.lowStockCount)}
        hint="At or below reorder level"
        icon={<AlertTriangle className="size-5" />}
        tone="amber"
      />
      <StatCard
        label="Out of stock"
        value={formatNumber(stats.outOfStockCount)}
        hint="No units on hand"
        icon={<PackageX className="size-5" />}
        tone="rose"
      />
    </div>
  );
}
