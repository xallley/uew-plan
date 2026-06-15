import crypto from 'node:crypto';
import { db } from './knex.js';

export async function getOrCreateSubject(name: string, shortName?: string): Promise<number> {
  const k = db();
  const existing = await k('subjects').where({ name }).first();
  if (existing) return existing.id;
  await k('subjects').insert({ name, short_name: shortName ?? null }).onConflict('name').ignore();
  const row = await k('subjects').where({ name }).first();
  return row.id;
}

export async function getOrCreateLecturer(fullName: string, atsId?: number): Promise<number> {
  const k = db();
  const existing = await k('lecturers').where({ full_name: fullName }).first();
  if (existing) return existing.id;
  await k('lecturers').insert({ full_name: fullName, ats_id: atsId ?? null }).onConflict('full_name').ignore();
  const row = await k('lecturers').where({ full_name: fullName }).first();
  return row.id;
}

export async function getOrCreateRoom(building: string, roomNumber: string): Promise<number> {
  const k = db();
  const where = { building: building || '', room_number: roomNumber || '' };
  const existing = await k('rooms').where(where).first();
  if (existing) return existing.id;
  await k('rooms').insert(where).onConflict(['building', 'room_number']).ignore();
  const row = await k('rooms').where(where).first();
  return row.id;
}

export interface UpsertGroupInput {
  name: string;
  faculty?: string;
  specialization?: string;
  year?: number;
  mode?: string;
  ats_type?: number | null;
  ats_id?: number | null;
}

function definedOnly<T extends Record<string, unknown>>(o: T): Partial<T> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Partial<T>;
}

export async function upsertGroup(g: UpsertGroupInput): Promise<number> {
  const k = db();
  const existing =
    g.ats_type != null && g.ats_id != null
      ? await k('groups').where({ ats_type: g.ats_type, ats_id: g.ats_id }).first()
      : await k('groups').where({ name: g.name }).first();

  if (existing) {
    // Only update fields that were explicitly provided so we never clobber
    // existing metadata (faculty/specialization/year) with empty defaults.
    const patch = definedOnly({
      name: g.name,
      faculty: g.faculty,
      specialization: g.specialization,
      year: g.year,
      mode: g.mode,
    });
    if (Object.keys(patch).length) await k('groups').where({ id: existing.id }).update(patch);
    return existing.id;
  }

  const inserted = await k('groups')
    .insert({
      name: g.name,
      faculty: g.faculty ?? '',
      specialization: g.specialization ?? '',
      year: g.year ?? 1,
      mode: g.mode ?? 'stacjonarne',
      ats_type: g.ats_type ?? null,
      ats_id: g.ats_id ?? null,
    })
    .returning('id');
  const first = inserted[0] as unknown;
  return typeof first === 'object' && first !== null ? (first as { id: number }).id : (first as number);
}

export interface DatedLessonInput {
  subject_id: number;
  group_id: number;
  lecturer_id: number | null;
  room_id: number | null;
  lesson_type: string;
  start_datetime: string;
  end_datetime: string;
  week_type: string;
}

export function lessonHash(l: DatedLessonInput): string {
  return crypto
    .createHash('sha1')
    .update([l.group_id, l.subject_id, l.lesson_type, l.start_datetime, l.end_datetime, l.room_id, l.lecturer_id].join('|'))
    .digest('hex');
}

export async function replaceGroupLessons(groupId: number, lessons: DatedLessonInput[]): Promise<number> {
  const k = db();
  return await k.transaction(async (trx) => {
    await trx('lessons').where({ group_id: groupId }).del();
    let n = 0;
    const rows = lessons.map((l) => ({ ...l, dedupe_hash: lessonHash(l) }));
    for (let i = 0; i < rows.length; i += 200) {
      const chunk = rows.slice(i, i + 200);
      await trx('lessons').insert(chunk).onConflict('dedupe_hash').ignore();
      n += chunk.length;
    }
    return n;
  });
}

export async function setMeta(key: string, value: string): Promise<void> {
  const k = db();
  await k('sync_meta').insert({ key, value }).onConflict('key').merge();
}

export async function getMeta(key: string): Promise<string | null> {
  const row = await db()('sync_meta').where({ key }).first();
  return row ? row.value : null;
}
