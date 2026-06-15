import 'dotenv/config';
import knexFactory, { Knex } from 'knex';
import { newDb } from 'pg-mem';

let _db: Knex | null = null;

/** Inject a Knex instance (used by tests / verification harnesses). */
export function setDb(instance: Knex): void {
  _db = instance;
}

export function db(): Knex {
  if (_db) return _db;
  const driver = (process.env.DB_DRIVER || '').trim();
  const url = process.env.DATABASE_URL?.trim();

  if (driver === 'memory') {
    // Pure-JS in-memory PostgreSQL — no native build, runs on any Node version.
    // Ideal for demos; data is re-seeded on each start (see SEED_ON_START).
    const mem = newDb();
    _db = (mem.adapters as { createKnex(latency?: number): Knex }).createKnex(0);
  } else if (url) {
    // Production: PostgreSQL (per spec)
    _db = knexFactory({ client: 'pg', connection: url, pool: { min: 0, max: 10 } });
  } else {
    // Dev default: zero-config SQLite file (needs the better-sqlite3 binary)
    const filename = process.env.SQLITE_FILE || './data/uew.sqlite';
    _db = knexFactory({ client: 'better-sqlite3', connection: { filename }, useNullAsDefault: true });
  }
  return _db;
}

export function dbKind(): 'pg' | 'sqlite' | 'memory' {
  if ((process.env.DB_DRIVER || '').trim() === 'memory') return 'memory';
  return process.env.DATABASE_URL?.trim() ? 'pg' : 'sqlite';
}
