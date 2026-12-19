import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from '../../frontend/src/App.tsx';
import { createInMemoryClient } from './inMemoryClient.ts';

async function renderApp() {
  const user = userEvent.setup();
  render(<App client={createInMemoryClient()} />);
  await waitFor(() => expect(screen.getAllByTestId('product-row')).toHaveLength(18));
  return user;
}

function rowFor(name: string): HTMLElement {
  const row = screen.getAllByTestId('product-row').find((candidate) => within(candidate).queryByText(name));
  if (!row) throw new Error(`No row for ${name}`);
  return row;
}

describe('Stockroom dashboard', () => {
  it('shows summary statistics', async () => {
    await renderApp();
    expect(await screen.findByTestId('stat-Products')).toHaveTextContent('18');
    expect(screen.getByTestId('stat-Inventory value')).toHaveTextContent('$27,793.15');
    expect(screen.getByTestId('stat-Low stock')).toHaveTextContent('4');
    expect(screen.getByTestId('stat-Out of stock')).toHaveTextContent('2');
  });

  it('lists low-stock and out-of-stock products in the attention panel', async () => {
    await renderApp();
    const list = await screen.findByTestId('attention-list');
    expect(within(list).getAllByRole('listitem')).toHaveLength(6);
    expect(within(list).getByText('Noise-Cancelling Headphones')).toBeInTheDocument();
  });

  it('filters products by search term', async () => {
    const user = await renderApp();
    await user.type(screen.getByRole('searchbox', { name: 'Search products' }), 'coffee');
    await waitFor(() => expect(screen.getAllByTestId('product-row')).toHaveLength(2));
    expect(screen.getByTestId('product-count')).toHaveTextContent('2 products');
  });

  it('filters products by stock status', async () => {
    const user = await renderApp();
    await user.selectOptions(screen.getByRole('combobox', { name: 'Stock status' }), 'out_of_stock');
    await waitFor(() => expect(screen.getAllByTestId('product-row')).toHaveLength(2));
  });

  it('shows an empty state when nothing matches', async () => {
    const user = await renderApp();
    await user.type(screen.getByRole('searchbox', { name: 'Search products' }), 'zzzz');
    expect(await screen.findByText('No products match your filters')).toBeInTheDocument();
  });

  it('adjusts stock with the +/- buttons and updates the status badge', async () => {
    const user = await renderApp();
    const row = rowFor('Standing Desk Frame');
    expect(within(row).getByTestId('stock-badge')).toHaveAttribute('data-status', 'low_stock');

    await user.click(within(row).getByRole('button', { name: 'Add one unit of Standing Desk Frame' }));

    await waitFor(() => expect(within(rowFor('Standing Desk Frame')).getByTestId('quantity')).toHaveTextContent('4'));
    expect(within(rowFor('Standing Desk Frame')).getByTestId('stock-badge')).toHaveAttribute('data-status', 'in_stock');
    await waitFor(() => expect(screen.getByTestId('stat-Low stock')).toHaveTextContent('3'));
  });

  it('adds a new product', async () => {
    const user = await renderApp();
    await user.click(screen.getByRole('button', { name: 'Add product' }));
    const dialog = screen.getByRole('dialog');

    await user.type(within(dialog).getByLabelText('Name'), 'Desk Lamp');
    await user.type(within(dialog).getByLabelText('SKU'), 'FURN-3004');
    await user.type(within(dialog).getByLabelText('Category'), 'Furniture');
    await user.type(within(dialog).getByLabelText('Price (USD)'), '49');
    await user.clear(within(dialog).getByLabelText('Quantity on hand'));
    await user.type(within(dialog).getByLabelText('Quantity on hand'), '20');
    await user.click(within(dialog).getByRole('button', { name: 'Add product' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(() => expect(screen.getAllByTestId('product-row')).toHaveLength(19));
    expect(screen.getByRole('status')).toHaveTextContent('Added Desk Lamp');
    expect(screen.getByTestId('stat-Products')).toHaveTextContent('19');
  });

  it('edits an existing product', async () => {
    const user = await renderApp();
    await user.click(screen.getByRole('button', { name: 'Edit Wireless Mouse' }));
    const dialog = screen.getByRole('dialog');
    const price = within(dialog).getByLabelText('Price (USD)');

    await user.clear(price);
    await user.type(price, '19.99');
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(within(rowFor('Wireless Mouse')).getByText('$19.99')).toBeInTheDocument());
  });

  it('shows a duplicate-SKU error from the server without closing the dialog', async () => {
    const user = await renderApp();
    await user.click(screen.getByRole('button', { name: 'Edit Wireless Mouse' }));
    const dialog = screen.getByRole('dialog');
    const sku = within(dialog).getByLabelText('SKU');

    await user.clear(sku);
    await user.type(sku, 'ELEC-1002');
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));

    expect(await within(dialog).findByText('This SKU is already used by another product')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
