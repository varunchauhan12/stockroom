import type { CreateProduct, Product } from '@stockroom/shared';
import { AlertCircle, Plus, RefreshCw } from 'lucide-react';
import { useCallback, useState } from 'react';
import { api as defaultApi, type StockroomApi } from './api/client.ts';
import { CategoryBreakdown } from './components/CategoryBreakdown.tsx';
import { LowStockPanel } from './components/LowStockPanel.tsx';
import { ProductFilters } from './components/ProductFilters.tsx';
import { ProductFormModal } from './components/ProductFormModal.tsx';
import { ProductTable } from './components/ProductTable.tsx';
import { StatsGrid } from './components/StatsGrid.tsx';
import { Toast, type ToastMessage } from './components/Toast.tsx';
import { useInventory } from './hooks/useInventory.ts';
import { diffProduct } from './lib/productForm.ts';

type ModalState = { mode: 'closed' } | { mode: 'create' } | { mode: 'edit'; product: Product };

function Logo() {
  return (
    <svg viewBox="0 0 32 32" className="size-8" aria-hidden="true">
      <rect width="32" height="32" rx="8" className="fill-indigo-600" />
      <path d="M8 12.5 16 8l8 4.5v9L16 26l-8-4.5z" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
      <path d="M8 12.5 16 17l8-4.5M16 17v9" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

export default function App({ client = defaultApi }: { client?: StockroomApi }) {
  const inventory = useInventory(client);
  const [modal, setModal] = useState<ModalState>({ mode: 'closed' });
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [pendingIds, setPendingIds] = useState<ReadonlySet<string>>(new Set());

  const notify = useCallback((tone: ToastMessage['tone'], text: string) => {
    setToast({ id: Date.now(), tone, text });
  }, []);
  const dismissToast = useCallback(() => setToast(null), []);
  const closeModal = useCallback(() => setModal({ mode: 'closed' }), []);

  async function handleSubmit(values: CreateProduct) {
    if (modal.mode === 'edit') {
      const changes = diffProduct(modal.product, values);
      if (Object.keys(changes).length > 0) {
        await inventory.updateProduct(modal.product.id, changes);
        notify('success', `Saved ${values.name}`);
      }
    } else {
      await inventory.createProduct(values);
      notify('success', `Added ${values.name}`);
    }
    closeModal();
  }

  async function handleAdjust(product: Product, delta: number) {
    setPendingIds((current) => new Set(current).add(product.id));
    try {
      await inventory.adjustStock(product.id, delta);
    } catch (error) {
      notify('error', error instanceof Error ? error.message : 'Could not update stock');
    } finally {
      setPendingIds((current) => {
        const next = new Set(current);
        next.delete(product.id);
        return next;
      });
    }
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Logo />
            <div>
              <h1 className="text-base leading-tight font-semibold text-slate-900">Stockroom</h1>
              <p className="text-xs text-slate-500">Inventory management</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={inventory.refresh}
              className="grid size-9 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
              aria-label="Refresh"
              title="Refresh"
            >
              <RefreshCw className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => setModal({ mode: 'create' })}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              <Plus className="size-4" />
              Add product
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        {inventory.error && (
          <div className="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">
            <AlertCircle className="size-5 shrink-0" />
            <span className="flex-1">{inventory.error}</span>
            <button type="button" onClick={inventory.refresh} className="font-medium underline-offset-2 hover:underline">
              Retry
            </button>
          </div>
        )}

        <StatsGrid stats={inventory.stats} />

        <div className="grid gap-6 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <LowStockPanel products={inventory.attention} onSelect={(product) => setModal({ mode: 'edit', product })} />
          </div>
          <div className="lg:col-span-2">
            <CategoryBreakdown stats={inventory.stats} />
          </div>
        </div>

        <section aria-labelledby="products-heading" className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="space-y-4 border-b border-slate-100 px-5 py-4">
            <div className="flex items-baseline justify-between">
              <h2 id="products-heading" className="text-sm font-semibold text-slate-900">
                Products
              </h2>
              <p className="text-xs text-slate-500" data-testid="product-count">
                {inventory.products.length} {inventory.products.length === 1 ? 'product' : 'products'}
              </p>
            </div>
            <ProductFilters
              filters={inventory.filters}
              categories={inventory.categories}
              onChange={inventory.updateFilters}
              onReset={inventory.resetFilters}
            />
          </div>
          <ProductTable
            products={inventory.products}
            loading={inventory.loadingProducts}
            onEdit={(product) => setModal({ mode: 'edit', product })}
            onAdjust={handleAdjust}
            pendingIds={pendingIds}
            onClearFilters={inventory.resetFilters}
          />
        </section>
      </main>

      {modal.mode !== 'closed' && (
        <ProductFormModal
          key={modal.mode === 'edit' ? modal.product.id : 'create'}
          product={modal.mode === 'edit' ? modal.product : null}
          categories={inventory.categories}
          onClose={closeModal}
          onSubmit={handleSubmit}
        />
      )}

      <Toast key={toast?.id} toast={toast} onDismiss={dismissToast} />
    </div>
  );
}
