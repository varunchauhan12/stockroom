import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import App from '../../frontend/src/App.tsx';
import { ProductTable } from '../../frontend/src/components/ProductTable.tsx';
import { createInMemoryClient } from './inMemoryClient.ts';

describe('empty state', () => {
  it('offers a Clear filters button only when a handler is provided', async () => {
    const user = userEvent.setup();
    const onClearFilters = vi.fn();
    const props = { products: [], loading: false, onEdit: vi.fn(), onAdjust: vi.fn(), pendingIds: new Set<string>() };

    const { rerender } = render(<ProductTable {...props} />);
    expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();

    rerender(<ProductTable {...props} onClearFilters={onClearFilters} />);
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(onClearFilters).toHaveBeenCalledTimes(1);
  });

  it('restores the full product list from the dashboard empty state', async () => {
    const user = userEvent.setup();
    render(<App client={createInMemoryClient()} />);
    await waitFor(() => expect(screen.getAllByTestId('product-row')).toHaveLength(18));

    await user.selectOptions(screen.getByRole('combobox', { name: 'Stock status' }), 'out_of_stock');
    await user.type(screen.getByRole('searchbox', { name: 'Search products' }), 'zzzz');
    await user.click(await screen.findByRole('button', { name: 'Clear filters' }));

    await waitFor(() => expect(screen.getAllByTestId('product-row')).toHaveLength(18));
    expect(screen.getByRole('searchbox', { name: 'Search products' })).toHaveValue('');
    expect(screen.getByRole('combobox', { name: 'Stock status' })).toHaveValue('');
  });
});
