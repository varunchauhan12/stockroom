import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StockBadge } from '../../frontend/src/components/StockBadge.tsx';

describe('StockBadge', () => {
  it.each([
    ['in_stock', 'In stock'],
    ['low_stock', 'Low stock'],
    ['out_of_stock', 'Out of stock'],
  ] as const)('renders %s as "%s"', (status, label) => {
    render(<StockBadge status={status} />);
    const badge = screen.getByTestId('stock-badge');
    expect(badge).toHaveTextContent(label);
    expect(badge).toHaveAttribute('data-status', status);
  });
});
