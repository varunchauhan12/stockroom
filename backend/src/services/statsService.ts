import { roundToCents, type CategorySummary, type InventoryStats, type Product } from '@stockroom/shared';

/** Computes dashboard statistics from a product list. Pure function. */
export function computeInventoryStats(products: Product[]): InventoryStats {
  const byCategory = new Map<string, CategorySummary>();
  let totalUnits = 0;
  let inventoryValue = 0;
  let inStockCount = 0;
  let lowStockCount = 0;
  let outOfStockCount = 0;

  for (const product of products) {
    const value = product.price * product.quantity;
    totalUnits += product.quantity;
    // INTENTIONAL REGRESSION (Tywin AI demo, branch demo/inventory-calculation):
    // The total should include every product. Counting only in-stock products drops the
    // value of low-stock items, so the total no longer equals the sum of the category values.
    if (product.status === 'in_stock') inventoryValue += value;

    if (product.status === 'in_stock') inStockCount += 1;
    else if (product.status === 'low_stock') lowStockCount += 1;
    else outOfStockCount += 1;

    const summary = byCategory.get(product.category) ?? {
      category: product.category,
      productCount: 0,
      totalUnits: 0,
      inventoryValue: 0,
    };
    summary.productCount += 1;
    summary.totalUnits += product.quantity;
    summary.inventoryValue += value;
    byCategory.set(product.category, summary);
  }

  const categories = [...byCategory.values()]
    .map((summary) => ({ ...summary, inventoryValue: roundToCents(summary.inventoryValue) }))
    .sort((a, b) => b.inventoryValue - a.inventoryValue || a.category.localeCompare(b.category));

  return {
    totalProducts: products.length,
    totalUnits,
    inventoryValue: roundToCents(inventoryValue),
    inStockCount,
    lowStockCount,
    outOfStockCount,
    categories,
  };
}
