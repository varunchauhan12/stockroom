import { createApp } from './app.ts';
import { config } from './config.ts';
import { createJsonFileRepository } from './repository/jsonFileRepository.ts';

const repository = await createJsonFileRepository({ dataFile: config.dataFile, seedFile: config.seedFile });
const app = createApp(repository);

const server = app.listen(config.port, () => {
  console.log(`[stockroom] API listening on http://localhost:${config.port}/api`);
  console.log(`[stockroom] Data file: ${config.dataFile}`);
});

server.on('error', (error: NodeJS.ErrnoException) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`[stockroom] Port ${config.port} is already in use. Set PORT to use another port.`);
  } else {
    console.error('[stockroom] Server error:', error);
  }
  process.exit(1);
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
