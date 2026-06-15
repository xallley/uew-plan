import type { LessonTemplate } from '../types.js';
import {
  getOrCreateSubject, getOrCreateLecturer, getOrCreateRoom,
  upsertGroup, replaceGroupLessons, setMeta, type DatedLessonInput,
} from '../db/repo.js';
import { listResources, planUrl, fetchHtml, parseAts4Plan, ATS_TYPE } from './ats4.js';

const SEM_START = process.env.SEMESTER_START || '2026-02-23';
const SEM_END = process.env.SEMESTER_END || '2026-06-14';

/** Combine an ISO date (yyyy-mm-dd) and HH:MM into a local ISO datetime string. */
function isoAt(date: Date, hm: string): string {
  const [h, m] = hm.split(':').map(Number);
  const d = new Date(date);
  d.setHours(h, m, 0, 0);
  // Local time without timezone shift; store as 'yyyy-mm-ddTHH:MM:00'
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:00`;
}

function isoWeekNumber(d: Date): number {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - dayNum + 3);
  const firstThursday = new Date(Date.UTC(date.getUTCFullYear(), 0, 4));
  const fDayNum = (firstThursday.getUTCDay() + 6) % 7;
  firstThursday.setUTCDate(firstThursday.getUTCDate() - fDayNum + 3);
  return 1 + Math.round((date.getTime() - firstThursday.getTime()) / (7 * 24 * 3600 * 1000));
}

/** Expand recurring weekly templates into concrete dated lessons across the semester. */
export async function templatesToDatedLessons(
  groupId: number,
  templates: LessonTemplate[],
  semStart = SEM_START,
  semEnd = SEM_END,
): Promise<DatedLessonInput[]> {
  const out: DatedLessonInput[] = [];
  const start = new Date(semStart + 'T00:00:00');
  const end = new Date(semEnd + 'T23:59:59');

  // pre-resolve dimension ids
  for (const t of templates) {
    const subjectId = await getOrCreateSubject(t.subject, t.subjectShort);
    const lecturerId = t.lecturer ? await getOrCreateLecturer(t.lecturer) : null;
    const roomId = t.room || t.building ? await getOrCreateRoom(t.building || '', t.room || '') : null;

    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const dow = ((d.getDay() + 6) % 7) + 1; // 1=Mon..7=Sun
      if (dow !== t.dayOfWeek) continue;
      if (t.weekType !== 'every') {
        const odd = isoWeekNumber(d) % 2 === 1;
        if (t.weekType === 'odd' && !odd) continue;
        if (t.weekType === 'even' && odd) continue;
      }
      out.push({
        subject_id: subjectId,
        group_id: groupId,
        lecturer_id: lecturerId,
        room_id: roomId,
        lesson_type: t.lessonType,
        start_datetime: isoAt(d, t.startTime),
        end_datetime: isoAt(d, t.endTime),
        week_type: t.weekType,
      });
    }
  }
  return out;
}

export interface SyncOptions { limitGroups?: number; onProgress?: (msg: string) => void; }

/** Full sync: discover groups, fetch & parse each plan, expand and persist. */
export async function syncAll(opts: SyncOptions = {}): Promise<{ groups: number; lessons: number }> {
  const log = opts.onProgress || (() => {});
  log('Discovering groups from ATS4 ...');
  let groups = await listResources(ATS_TYPE.GROUP);
  if (opts.limitGroups) groups = groups.slice(0, opts.limitGroups);
  log(`Found ${groups.length} groups.`);

  let totalLessons = 0;
  let done = 0;
  for (const g of groups) {
    try {
      const groupId = await upsertGroup({ name: g.name, ats_type: ATS_TYPE.GROUP, ats_id: g.atsId });
      const html = await fetchHtml(planUrl(ATS_TYPE.GROUP, g.atsId));
      const templates = parseAts4Plan(html);
      const dated = await templatesToDatedLessons(groupId, templates);
      const n = await replaceGroupLessons(groupId, dated);
      totalLessons += n;
      done++;
      if (done % 10 === 0) log(`  ...${done}/${groups.length} groups parsed`);
    } catch (e) {
      log(`  ! failed group ${g.name} (#${g.atsId}): ${(e as Error).message}`);
    }
  }
  await setMeta('last_synced', new Date().toISOString());
  await setMeta('source', 'ats4:' + (process.env.ATS4_BASE || ''));
  log(`Sync complete: ${groups.length} groups, ${totalLessons} lessons.`);
  return { groups: groups.length, lessons: totalLessons };
}
