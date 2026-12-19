import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../backend/src/app.ts';
import { createJsonFileRepository } from '../../backend/src/repository/jsonFileRepository.ts';
import { SEED_FILE, VALID_NEW_PRODUCT } from '../helpers/fixtures.ts';

describe('JSON file persistence', () => {
  let dir: string;
  let dataFile: string;

  beforeEach(async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'stockroom-'));
    dataFile = path.join(dir, 'products.json');
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it('creates the data file from the seed on first start', async () => {
    await createJsonFileRepository({ dataFile, seedFile: SEED_FILE });
    expect(await readFile(dataFile, 'utf8')).toBe(await readFile(SEED_FILE, 'utf8'));
  });

  it('persists changes across restarts without modifying the seed', async () => {
    const seedBefore = await readFile(SEED_FILE, 'utf8');
    const first = createApp(await createJsonFileRepository({ dataFile, seedFile: SEED_FILE }));
    const created = await request(first).post('/api/products').send(VALID_NEW_PRODUCT).expect(201);
    await request(first).patch('/api/products/prd_elec1001').send({ quantity: 7 }).expect(200);

    const second = createApp(await createJsonFileRepository({ dataFile, seedFile: SEED_FILE }));
    await request(second).get(`/api/products/${created.body.data.id}`).expect(200);
    const mouse = await request(second).get('/api/products/prd_elec1001').expect(200);
    expect(mouse.body.data.quantity).toBe(7);

    expect(await readFile(SEED_FILE, 'utf8')).toBe(seedBefore);
  });

  it('does not persist the derived status field', async () => {
    const app = createApp(await createJsonFileRepository({ dataFile, seedFile: SEED_FILE }));
    await request(app).post('/api/products').send(VALID_NEW_PRODUCT).expect(201);
    const stored = JSON.parse(await readFile(dataFile, 'utf8')) as Record<string, unknown>[];
    expect(stored.every((product) => !('status' in product))).toBe(true);
  });

  it('refuses to start with an invalid data file', async () => {
    await writeFile(dataFile, JSON.stringify([{ id: 'x' }]));
    await expect(createJsonFileRepository({ dataFile, seedFile: SEED_FILE })).rejects.toThrow(/Invalid product data/);
  });
});
