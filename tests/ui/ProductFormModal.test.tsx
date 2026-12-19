import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiClientError } from '../../frontend/src/api/client.ts';
import { ProductFormModal } from '../../frontend/src/components/ProductFormModal.tsx';
import { makeProduct } from '../helpers/fixtures.ts';

function renderModal(props: Partial<Parameters<typeof ProductFormModal>[0]> = {}) {
  const onSubmit = vi.fn().mockResolvedValue(undefined);
  const onClose = vi.fn();
  render(<ProductFormModal product={null} categories={['Kitchen']} onClose={onClose} onSubmit={onSubmit} {...props} />);
  return { onSubmit: props.onSubmit ?? onSubmit, onClose };
}

describe('ProductFormModal', () => {
  it('shows validation errors and does not submit invalid input', async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderModal();

    await user.click(screen.getByRole('button', { name: 'Add product' }));

    expect(screen.getByLabelText('Name')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Name is required')).toBeInTheDocument();
    expect(screen.getByText('Price must be a number')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits parsed values for a new product', async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderModal();

    await user.type(screen.getByLabelText('Name'), 'French Press');
    await user.type(screen.getByLabelText('SKU'), 'ktch-4010');
    await user.type(screen.getByLabelText('Category'), 'Kitchen');
    await user.type(screen.getByLabelText('Price (USD)'), '32.5');
    await user.clear(screen.getByLabelText('Quantity on hand'));
    await user.type(screen.getByLabelText('Quantity on hand'), '3');
    await user.click(screen.getByRole('button', { name: 'Add product' }));

    expect(onSubmit).toHaveBeenCalledWith({
      name: 'French Press',
      sku: 'KTCH-4010',
      category: 'Kitchen',
      price: 32.5,
      quantity: 3,
      reorderLevel: 10,
      supplier: '',
    });
  });

  it('previews the low-stock status before saving', async () => {
    const user = userEvent.setup();
    renderModal({ product: makeProduct({ quantity: 50, reorderLevel: 10 }) });

    expect(screen.getByTestId('stock-badge')).toHaveAttribute('data-status', 'in_stock');
    await user.clear(screen.getByLabelText('Quantity on hand'));
    await user.type(screen.getByLabelText('Quantity on hand'), '10');
    expect(screen.getByTestId('stock-badge')).toHaveAttribute('data-status', 'low_stock');
  });

  it('pre-fills fields when editing', () => {
    renderModal({ product: makeProduct({ name: 'Mug', price: 9.5 }) });
    expect(screen.getByRole('heading', { name: 'Edit product' })).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toHaveValue('Mug');
    expect(screen.getByLabelText('Price (USD)')).toHaveValue(9.5);
  });

  it('shows server-side field errors such as a duplicate SKU', async () => {
    const user = userEvent.setup();
    const onSubmit = vi
      .fn()
      .mockRejectedValue(
        new ApiClientError(409, 'CONFLICT', 'SKU "TEST-0001" is already in use', [
          { field: 'sku', message: 'This SKU is already used by another product' },
        ]),
      );
    renderModal({ product: makeProduct(), onSubmit });

    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('This SKU is already used by another product')).toBeInTheDocument();
    expect(screen.getByText(/is already in use/)).toBeInTheDocument();
  });

  it('closes on Escape', async () => {
    const user = userEvent.setup();
    const { onClose } = renderModal();
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });
});
