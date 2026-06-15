import { Router } from 'express';
import { db } from '../db/knex.js';
import { getMeta } from '../db/repo.js';
import { buildIcs } from '../util/ics.js';

export const api = Router();

function lessonsQuery() {
  return db()('lessons as le')
    .leftJoin('subjects as s', 's.id', 'le.subject_id')
    .leftJoin('lecturers as lc', 'lc.id', 'le.lecturer_id')
    .leftJoin('rooms as r', 'r.id', 'le.room_id')
    .leftJoin('groups as g', 'g.id', 'le.group_id')
    .select(
      'le.id', 'le.lesson_type', 'le.start_datetime', 'le.end_datetime', 'le.week_type',
      's.name as subject', 's.short_name as subject_short',
      'lc.full_name as lecturer',
      'r.building as building', 'r.room_number as room',
      'g.id as group_id', 'g.name as group_name',
    );
}

function applyRange(q: any, from?: string, to?: string) {
  if (from) q = q.where('le.start_datetime', '>=', `${from}T00:00:00`);
  if (to) q = q.where('le.start_datetime', '<=', `${to}T23:59:59`);
  return q;
}

api.get('/health', (_req, res) => res.json({ ok: true }));

api.get('/meta', async (_req, res) => {
  res.json({
    lastSynced: await getMeta('last_synced'),
    source: await getMeta('source'),
  });
});

api.get('/faculties', async (_req, res) => {
  const rows = await db()('groups').distinct('faculty').whereNot('faculty', '').orderBy('faculty');
  res.json(rows.map((r) => r.faculty));
});

api.get('/programs', async (req, res) => {
  let q = db()('groups').distinct('specialization').whereNot('specialization', '');
  if (req.query.faculty) q = q.where('faculty', String(req.query.faculty));
  const rows = await q.orderBy('specialization');
  res.json(rows.map((r) => r.specialization));
});

api.get('/years', async (req, res) => {
  let q = db()('groups').distinct('year');
  if (req.query.faculty) q = q.where('faculty', String(req.query.faculty));
  if (req.query.specialization) q = q.where('specialization', String(req.query.specialization));
  const rows = await q.orderBy('year');
  res.json(rows.map((r) => r.year));
});

api.get('/groups', async (req, res) => {
  let q = db()('groups').select('*');
  const { faculty, specialization, year, mode, q: search } = req.query;
  if (faculty) q = q.where('faculty', String(faculty));
  if (specialization) q = q.where('specialization', String(specialization));
  if (year) q = q.where('year', Number(year));
  if (mode) q = q.where('mode', String(mode));
  if (search) q = q.whereILike('name', `%${String(search)}%`);
  res.json(await q.orderBy('name').limit(500));
});

api.get('/groups/:id', async (req, res) => {
  const row = await db()('groups').where({ id: Number(req.params.id) }).first();
  if (!row) return res.status(404).json({ error: 'not found' });
  res.json(row);
});

api.get('/groups/:id/lessons', async (req, res) => {
  const { from, to, type, day } = req.query;
  let q = applyRange(lessonsQuery().where('le.group_id', Number(req.params.id)), from as string, to as string);
  if (type) q = q.where('le.lesson_type', String(type));
  let rows = await q.orderBy('le.start_datetime');
  if (day) rows = rows.filter((r: any) => (((new Date(r.start_datetime).getDay() + 6) % 7) + 1) === Number(day));
  res.json(rows);
});

api.get('/groups/:id/ics', async (req, res) => {
  const { from, to } = req.query;
  const group = await db()('groups').where({ id: Number(req.params.id) }).first();
  if (!group) return res.status(404).json({ error: 'not found' });
  const rows = await applyRange(lessonsQuery().where('le.group_id', Number(req.params.id)), from as string, to as string)
    .orderBy('le.start_datetime');
  const ics = buildIcs(rows, `UEW ${group.name}`);
  res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="uew-${group.name}.ics"`);
  res.send(ics);
});

api.get('/lecturers', async (req, res) => {
  let q = db()('lecturers').select('*');
  if (req.query.q) q = q.whereILike('full_name', `%${String(req.query.q)}%`);
  res.json(await q.orderBy('full_name').limit(200));
});

api.get('/lecturers/:id/lessons', async (req, res) => {
  const { from, to } = req.query;
  const rows = await applyRange(lessonsQuery().where('le.lecturer_id', Number(req.params.id)), from as string, to as string)
    .orderBy('le.start_datetime');
  res.json(rows);
});

api.get('/rooms', async (req, res) => {
  let q = db()('rooms').select('*');
  if (req.query.q) q = q.whereILike('room_number', `%${String(req.query.q)}%`).orWhereILike('building', `%${String(req.query.q)}%`);
  res.json(await q.orderBy(['building', 'room_number']).limit(200));
});

api.get('/subjects', async (req, res) => {
  let q = db()('subjects').select('*');
  if (req.query.q) q = q.whereILike('name', `%${String(req.query.q)}%`);
  res.json(await q.orderBy('name').limit(200));
});
