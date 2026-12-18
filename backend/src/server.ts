import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createApp } from './app.ts';
import { openDatabase } from './db.ts';
import { seedProductionBase } from './seed.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));
try {
  process.loadEnvFile(resolve(__dirname, '../../.env'));
} catch {
  // .env file optional
}
const dbPath = process.env.DATABASE_PATH ?? resolve(__dirname, '../data/youth.sqlite');
const db = openDatabase(dbPath);
seedProductionBase(db);

const app = createApp(db);

// In production or single-server mode, serve built frontend if available
const distDir = resolve(__dirname, '../../frontend/dist');
if (existsSync(distDir)) {
  app.use(express.static(distDir));
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api/')) {
      next();
      return;
    }
    res.sendFile(resolve(distDir, 'index.html'));
  });
}

const port = Number(process.env.PORT || 8000);
app.listen(port, () => {
  console.log(`Youth Leadership of the Centre API listening on http://localhost:${port}`);
});
