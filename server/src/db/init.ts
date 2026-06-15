import { db } from './knex.js';

/**
 * Creates the schema described in the technical spec. Portable across
 * SQLite (dev) and PostgreSQL (prod) via Knex's schema builder.
 */
export async function initDb(): Promise<void> {
  const k = db();

  if (!(await k.schema.hasTable('groups'))) {
    await k.schema.createTable('groups', (t) => {
      t.increments('id').primary();
      t.string('name').notNullable();
      t.string('faculty').notNullable().defaultTo('');
      t.string('specialization').notNullable().defaultTo('');
      t.integer('year').notNullable().defaultTo(1);
      t.string('mode').notNullable().defaultTo('stacjonarne');
      t.integer('ats_type');
      t.integer('ats_id');
      t.unique(['ats_type', 'ats_id']);
      t.index(['faculty', 'specialization', 'year']);
    });
  }

  if (!(await k.schema.hasTable('subjects'))) {
    await k.schema.createTable('subjects', (t) => {
      t.increments('id').primary();
      t.string('name').notNullable();
      t.string('short_name');
      t.unique(['name']);
    });
  }

  if (!(await k.schema.hasTable('lecturers'))) {
    await k.schema.createTable('lecturers', (t) => {
      t.increments('id').primary();
      t.string('full_name').notNullable();
      t.integer('ats_id');
      t.unique(['full_name']);
    });
  }

  if (!(await k.schema.hasTable('rooms'))) {
    await k.schema.createTable('rooms', (t) => {
      t.increments('id').primary();
      t.string('building').notNullable().defaultTo('');
      t.string('room_number').notNullable().defaultTo('');
      t.unique(['building', 'room_number']);
    });
  }

  if (!(await k.schema.hasTable('lessons'))) {
    await k.schema.createTable('lessons', (t) => {
      t.increments('id').primary();
      t.integer('subject_id').references('id').inTable('subjects');
      t.integer('group_id').references('id').inTable('groups').onDelete('CASCADE');
      t.integer('lecturer_id').references('id').inTable('lecturers');
      t.integer('room_id').references('id').inTable('rooms');
      t.string('lesson_type').notNullable().defaultTo('');
      t.string('start_datetime').notNullable();
      t.string('end_datetime').notNullable();
      t.string('week_type').notNullable().defaultTo('every');
      t.string('dedupe_hash').notNullable();
      t.unique(['dedupe_hash']);
      t.index(['group_id', 'start_datetime']);
    });
  }

  if (!(await k.schema.hasTable('sync_meta'))) {
    await k.schema.createTable('sync_meta', (t) => {
      t.string('key').primary();
      t.string('value');
    });
  }
}

// Allow `npm run init-db`
if (import.meta.url === `file://${process.argv[1]}`) {
  initDb()
    .then(() => {
      console.log('Database schema ready.');
      return db().destroy();
    })
    .catch((e) => {
      console.error(e);
      process.exit(1);
    });
}
