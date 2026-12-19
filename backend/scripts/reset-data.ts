import { copyFile } from 'node:fs/promises';
import { config } from '../src/config.ts';

await copyFile(config.seedFile, config.dataFile);
console.log(`[stockroom] Reset ${config.dataFile} from ${config.seedFile}`);
