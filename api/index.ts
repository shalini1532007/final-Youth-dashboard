import { createApp } from '../backend/src/app.ts';
import { openDatabase } from '../backend/src/db.ts';
import { seedProductionBase } from '../backend/src/seed.ts';

const dbPath =
  process.env.DATABASE_PATH ??
  (process.env.VERCEL ? '/tmp/youth.sqlite' : './backend/data/youth.sqlite');

const db = openDatabase(dbPath);
seedProductionBase(db);

const app = createApp(db);

export default app;
