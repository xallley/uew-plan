import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import cron from 'node-cron';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initDb } from './db/init.js';
import { db } from './db/knex.js';
import { api } from './routes/api.js';
import { syncAll } from './scraper/sync.js';

const PORT = Number(process.env.PORT || 4000);
const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function main() {
  await initDb();

  if (process.env.SEED_ON_START === 'true') {
    const count = await db()('groups').count<{ c: number }[]>({ c: '*' });
    if (Number((count[0] as any).c) === 0) {
      const { seedDemo } = await import('./seed/seed.js');
      await seedDemo();
      console.log('[demo] in-memory demo data loaded');
    }
  }

  const app = express();
  app.use(cors());
  app.use(express.json());
  app.use('/api', api);

  // Manual sync trigger (kept simple; protect behind auth in production)
  app.post('/api/sync', async (_req, res) => {
    res.json({ started: true });
    syncAll({ onProgress: (m) => console.log('[sync]', m) }).catch((e) => console.error('[sync]', e));
  });

  // Single-process hosting: if the frontend has been built, serve web/dist
  // from the same origin (no nginx / proxy needed — ideal for a small server).
  const distDir = path.resolve(__dirname, '../../web/dist');
  if (fs.existsSync(path.join(distDir, 'index.html'))) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => res.sendFile(path.join(distDir, 'index.html')));
    console.log('Serving web build from', distDir);
  }

  app.listen(PORT, () => console.log(`UEW plan on http://localhost:${PORT}`));

  // Automatic synchronization (spec: at least once / 24h)
  const cronExpr = process.env.SYNC_CRON || '0 4 * * *';
  if (cron.validate(cronExpr)) {
    cron.schedule(cronExpr, () => {
      console.log('[sync] scheduled run');
      syncAll({ onProgress: (m) => console.log('[sync]', m) }).catch((e) => console.error('[sync]', e));
    });
    console.log(`Auto-sync scheduled: ${cronExpr}`);
  }

  if (process.env.SYNC_ON_START === 'true') {
    const count = await db()('groups').count<{ c: number }[]>({ c: '*' });
    const empty = Number((count[0] as any).c) === 0;
    if (empty) {
      console.log('[sync] DB empty, running initial sync...');
      syncAll({ onProgress: (m) => console.log('[sync]', m) }).catch((e) => console.error('[sync]', e));
    }
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
