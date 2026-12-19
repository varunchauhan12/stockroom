import path from 'node:path';
import { fileURLToPath } from 'node:url';

const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function readPort(value: string | undefined, fallback: number): number {
  if (value === undefined || value === '') return fallback;
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65_535) {
    throw new Error(`Invalid PORT "${value}". Expected an integer between 1 and 65535.`);
  }
  return port;
}

export const config = {
  port: readPort(process.env.PORT, 4000),
  /** Seed data committed to the repository. Never written to at runtime. */
  seedFile: path.join(backendRoot, 'data', 'products.seed.json'),
  /** Working copy the API reads and writes. Created from the seed on first start. */
  dataFile: process.env.STOCKROOM_DATA_FILE ?? path.join(backendRoot, 'data', 'products.json'),
};
