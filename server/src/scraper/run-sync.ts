import { initDb } from '../db/init.js';
import { syncAll } from './sync.js';
import { db } from '../db/knex.js';

const limit = process.argv[2] ? Number(process.argv[2]) : undefined;

initDb()
  .then(() => syncAll({ limitGroups: limit, onProgress: (m) => console.log(m) }))
  .then(() => db().destroy())
  .catch((e) => { console.error(e); process.exit(1); });
