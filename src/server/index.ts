import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { createFileStore } from './store.js';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const port = Number(process.env.PORT ?? 3001);
const dataFile = path.resolve(process.env.DATA_FILE ?? path.join(rootDir, 'data', 'board.json'));
const isProduction = process.env.NODE_ENV === 'production';

const app = createApp(createFileStore(dataFile), {
  staticDir: isProduction ? path.join(rootDir, 'dist', 'client') : undefined,
});

app.listen(port, () => {
  console.log(`Mazban API listening on http://localhost:${port} (data: ${dataFile})`);
});
