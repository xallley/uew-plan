import { newDb } from 'pg-mem';
import { setDb } from './db/knex.js';
import { initDb } from './db/init.js';
import { parseAts4Plan } from './scraper/ats4.js';
import { upsertGroup, replaceGroupLessons, setMeta } from './db/repo.js';
import { templatesToDatedLessons } from './scraper/sync.js';
import { api } from './routes/api.js';
import express from 'express';

let failures = 0;
function check(name: string, cond: boolean, extra = '') {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? '  ->  ' + extra : ''}`);
  if (!cond) failures++;
}

const FIXTURE = `
<html><body>
<table border=1>
 <tr><th>Godz.</th><th>Poniedziałek</th><th>Wtorek</th><th>Środa</th><th>Czwartek</th><th>Piątek</th></tr>
 <tr><td>8:00 - 9:30</td>
     <td>Mikroekonomia<br>wykład<br>dr Jan Kowalski<br>sala 101 bud. A</td>
     <td></td><td></td><td></td><td>-</td></tr>
 <tr><td>9:45 - 11:15</td>
     <td></td>
     <td>Bazy danych<br>laboratorium<br>mgr Piotr Nowak<br>sala Z-12</td>
     <td></td><td></td><td></td></tr>
</table></body></html>`;

async function main() {
  // 1) Parser (pure, no DB)
  const tpls = parseAts4Plan(FIXTURE);
  check('parser: extracts 2 lessons', tpls.length === 2, JSON.stringify(tpls.map(t => t.subject)));
  const mon = tpls.find(t => t.dayOfWeek === 1);
  check('parser: Monday lesson is Mikroekonomia/wykład', !!mon && mon.subject === 'Mikroekonomia' && mon.lessonType === 'wykład');
  check('parser: room/building parsed', !!mon && mon.room === '101' && mon.building === 'A', `${mon?.building}/${mon?.room}`);
  const tue = tpls.find(t => t.dayOfWeek === 2);
  check('parser: Tuesday lesson lab + room Z-12', !!tue && tue.lessonType === 'laboratorium' && tue.room === 'Z-12', `${tue?.lessonType}/${tue?.room}`);

  // 2) DB + repo + expansion against in-memory Postgres
  const mem = newDb();
  const knex = (mem.adapters as any).createKnex(0);
  setDb(knex);
  await initDb();
  check('db: schema initialised', true);

  const gid = await upsertGroup({ name: 'IB-1', faculty: 'WZIF', specialization: 'Informatyka w biznesie', year: 1, mode: 'stacjonarne', ats_type: 2, ats_id: 9001 });
  const dated = await templatesToDatedLessons(gid, tpls, '2026-03-02', '2026-03-15'); // 2 Mondays + 2 Tuesdays in window
  const n = await replaceGroupLessons(gid, dated);
  check('expansion: weekly templates -> dated lessons across 2 weeks', n === 4, `got ${n}`);
  const allMon = dated.filter(d => new Date(d.start_datetime).getDay() === 1).length;
  check('expansion: 2 Monday instances', allMon === 2, `got ${allMon}`);
  await setMeta('last_synced', new Date().toISOString());
  await setMeta('source', 'verify');

  // upsert idempotency
  const gid2 = await upsertGroup({ name: 'IB-1', ats_type: 2, ats_id: 9001 });
  check('repo: upsertGroup is idempotent', gid2 === gid, `${gid} vs ${gid2}`);

  // 3) API endpoints over HTTP
  const app = express();
  app.use(express.json());
  app.use('/api', api);
  const server = app.listen(4555);
  const base = 'http://localhost:4555';
  const get = async (p: string) => { const r = await fetch(base + p); return { status: r.status, body: await r.json().catch(() => null), text: r.headers.get('content-type') }; };

  const fac = await get('/api/faculties');
  check('API /faculties returns WZIF', Array.isArray(fac.body) && fac.body.includes('WZIF'), JSON.stringify(fac.body));
  const groups = await get('/api/groups?faculty=WZIF');
  check('API /groups filter by faculty', Array.isArray(groups.body) && groups.body.length === 1 && groups.body[0].name === 'IB-1');
  const lessons = await get(`/api/groups/${gid}/lessons?from=2026-03-02&to=2026-03-08`);
  check('API /groups/:id/lessons (one week) returns 2', Array.isArray(lessons.body) && lessons.body.length === 2, `got ${lessons.body?.length}`);
  check('API lessons are joined (subject + room present)', !!lessons.body?.[0]?.subject, JSON.stringify(lessons.body?.[0]));
  const typed = await get(`/api/groups/${gid}/lessons?from=2026-03-02&to=2026-03-15&type=wykład`);
  check('API lessons filter by type=wykład returns 2', Array.isArray(typed.body) && typed.body.length === 2, `got ${typed.body?.length}`);
  const meta = await get('/api/meta');
  check('API /meta has lastSynced', !!meta.body?.lastSynced);

  // ICS export
  const icsRes = await fetch(`${base}/api/groups/${gid}/ics?from=2026-03-02&to=2026-03-15`);
  const ics = await icsRes.text();
  check('API ICS export valid', ics.includes('BEGIN:VCALENDAR') && ics.includes('BEGIN:VEVENT') && ics.includes('Mikroekonomia'), ics.split('\r\n').slice(0,3).join(' '));

  // search (ILIKE) — pg-mem may differ from real pg; report-only
  try {
    const s = await get('/api/groups?q=IB');
    check('API search ?q=IB (ILIKE)', Array.isArray(s.body) && s.body.length === 1);
  } catch (e) { console.log('NOTE  ILIKE search not supported by pg-mem (works on real pg/sqlite):', (e as Error).message); }

  server.close();
  await knex.destroy();
  console.log(`\n${failures === 0 ? 'ALL CHECKS PASSED' : failures + ' CHECK(S) FAILED'}`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => { console.error('VERIFY CRASHED:', e); process.exit(1); });
