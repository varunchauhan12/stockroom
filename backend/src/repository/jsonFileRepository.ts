import { copyFile, mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { MemoryProductRepository } from './memoryRepository.ts';
import type { StoredProduct } from './types.ts';

const StoredProductSchema = z.object({
  id: z.string().min(1),
  sku: z.string().min(1),
  name: z.string().min(1),
  category: z.string().min(1),
  price: z.number().min(0),
  quantity: z.number().int().min(0),
  reorderLevel: z.number().int().min(0),
  supplier: z.string(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export const StoredProductListSchema = z.array(StoredProductSchema);

export async function readProductFile(file: string): Promise<StoredProduct[]> {
  const raw = await readFile(file, 'utf8');
  const parsed = StoredProductListSchema.safeParse(JSON.parse(raw));
  if (!parsed.success) {
    throw new Error(`Invalid product data in ${file}: ${parsed.error.message}`);
  }
  return parsed.data;
}

async function exists(file: string): Promise<boolean> {
  try {
    await readFile(file);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false;
    throw error;
  }
}

/**
 * Creates a repository backed by a local JSON file.
 *
 * If `dataFile` does not exist it is created from `seedFile`. Writes go to a
 * temporary file that is then renamed over the data file, so a crash
 * mid-write cannot leave truncated JSON behind. Writes are serialized.
 */
export async function createJsonFileRepository(options: {
  dataFile: string;
  seedFile: string;
}): Promise<MemoryProductRepository> {
  const { dataFile, seedFile } = options;
  await mkdir(path.dirname(dataFile), { recursive: true });
  if (!(await exists(dataFile))) {
    await copyFile(seedFile, dataFile);
  }

  const initial = await readProductFile(dataFile);
  let pending: Promise<void> = Promise.resolve();

  const persist = (products: StoredProduct[]): Promise<void> => {
    const snapshot = JSON.stringify(products, null, 2) + '\n';
    pending = pending.then(async () => {
      const tempFile = `${dataFile}.${process.pid}.tmp`;
      await writeFile(tempFile, snapshot, 'utf8');
      await rename(tempFile, dataFile);
    });
    return pending;
  };

  return new MemoryProductRepository(initial, { onChange: persist });
}
