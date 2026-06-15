// In-memory demo: no native module, runs on any Node version.
process.env.DB_DRIVER = 'memory';
process.env.SEED_ON_START = 'true';
await import('../dist/index.js');
