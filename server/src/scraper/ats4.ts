import axios from 'axios';
import * as cheerio from 'cheerio';
import iconv from 'iconv-lite';
import type { LessonTemplate } from '../types.js';

export const ATS4_BASE = process.env.ATS4_BASE || 'https://plan.ue.wroc.pl';

// ATS4 resource types (observed across ATS4 installations)
export const ATS_TYPE = { GROUP: 2, TEACHER: 10, ROOM: 20 } as const;

const PL_DAYS: Record<string, number> = {
  'poniedziałek': 1, 'poniedzialek': 1, 'pon': 1, 'monday': 1,
  'wtorek': 2, 'wt': 2, 'tuesday': 2,
  'środa': 3, 'sroda': 3, 'śr': 3, 'sr': 3, 'wednesday': 3,
  'czwartek': 4, 'czw': 4, 'thursday': 4,
  'piątek': 5, 'piatek': 5, 'pt': 5, 'friday': 5,
  'sobota': 6, 'sob': 6, 'saturday': 6,
  'niedziela': 7, 'niedz': 7, 'sunday': 7,
};

// Map free-text lesson markers to canonical types
const LESSON_TYPES: { re: RegExp; name: string }[] = [
  { re: /wyk[łl]ad|\bW\b|lecture/i, name: 'wykład' },
  { re: /laborator|\bLab\b|\bL\b/i, name: 'laboratorium' },
  { re: /[ćc]wiczen|\bCw\b|\bĆ\b|exercise/i, name: 'ćwiczenia' },
  { re: /seminar/i, name: 'seminarium' },
  { re: /konwersator/i, name: 'konwersatorium' },
  { re: /lektorat|j[ęe]zyk|language/i, name: 'lektorat' },
  { re: /projekt|project/i, name: 'projekt' },
  { re: /warsztat|workshop/i, name: 'warsztaty' },
  { re: /wf|wychowanie fizyczne|physical/i, name: 'WF' },
];

const TITLE_RE = /\b(prof\.|dr\s*hab\.|dr|mgr|in[żz]\.|lic\.)/i;

export async function fetchHtml(url: string): Promise<string> {
  const res = await axios.get(url, {
    responseType: 'arraybuffer',
    timeout: 20000,
    headers: { 'User-Agent': 'UEW-plan/1.0 (+student schedule app)' },
    validateStatus: (s) => s >= 200 && s < 400,
  });
  const buf = Buffer.from(res.data);
  const ctype = String(res.headers['content-type'] || '').toLowerCase();
  const head = buf.slice(0, 1024).toString('latin1').toLowerCase();
  let charset = 'utf-8';
  const m = ctype.match(/charset=([\w-]+)/) || head.match(/charset=["']?([\w-]+)/);
  if (m) charset = m[1];
  else if (/windows-1250|iso-8859-2/.test(head)) charset = 'windows-1250';
  // ATS4 pages are commonly windows-1250 / iso-8859-2
  if (!/utf-?8/.test(charset) && !iconv.encodingExists(charset)) charset = 'windows-1250';
  return iconv.decode(buf, charset);
}

/**
 * Discover resources (groups/teachers/rooms) by scanning ATS4 listing pages
 * for anchors of the form plan.php?type=<type>&id=<id>.
 */
export async function listResources(
  type: number,
  base = ATS4_BASE,
): Promise<{ atsId: number; name: string }[]> {
  const candidates = [
    `${base}/lista.php?type=${type}`,
    `${base}/menu.php?type=${type}`,
    `${base}/left_menu.php?type=${type}`,
    `${base}/index.php`,
  ];
  const found = new Map<number, string>();
  for (const url of candidates) {
    try {
      const html = await fetchHtml(url);
      const $ = cheerio.load(html);
      $('a').each((_, a) => {
        const href = $(a).attr('href') || '';
        const mm = href.match(new RegExp(`plan\\.php\\?type=${type}&(?:amp;)?id=(\\d+)`));
        if (mm) {
          const id = Number(mm[1]);
          const name = $(a).text().trim();
          if (name && !found.has(id)) found.set(id, name);
        }
      });
      if (found.size) break; // first listing page that yields links wins
    } catch {
      /* try next candidate */
    }
  }
  return [...found.entries()].map(([atsId, name]) => ({ atsId, name }));
}

export function planUrl(type: number, id: number, base = ATS4_BASE): string {
  return `${base}/plan.php?type=${type}&id=${id}`;
}

function parseTimeRange(text: string): { start: string; end: string } | null {
  const m = text.replace(/\s/g, '').match(/(\d{1,2})[:.](\d{2})-(\d{1,2})[:.](\d{2})/);
  if (!m) return null;
  const pad = (h: string, mm: string) => `${h.padStart(2, '0')}:${mm}`;
  return { start: pad(m[1], m[2]), end: pad(m[3], m[4]) };
}

function classifyType(text: string): string {
  for (const { re, name } of LESSON_TYPES) if (re.test(text)) return name;
  return 'inne';
}

function detectWeekType(text: string): 'every' | 'odd' | 'even' {
  if (/nieparzyst|\bTN\b|tyg(\.|odzie[ńn])?\s*nieparz|odd/i.test(text)) return 'odd';
  if (/parzyst|\bTP\b|tyg(\.|odzie[ńn])?\s*parz|even/i.test(text)) return 'even';
  return 'every';
}

/**
 * Parse one ATS4 plan.php page (a weekly grid table) into lesson templates.
 *
 * ATS4 renders a table whose header row carries day names and whose body rows
 * start with a time range, followed by one cell per day. A populated day cell
 * contains lines (separated by <br>) describing subject / type / lecturer / room.
 * This parser is intentionally tolerant of layout variations.
 */
export function parseAts4Plan(html: string): LessonTemplate[] {
  const $ = cheerio.load(html);
  const out: LessonTemplate[] = [];

  // Pick the table most likely to be the timetable: the one whose text mentions day names.
  let table: any = null;
  $('table').each((_, el) => {
    if (table) return;
    const txt = $(el).text().toLowerCase();
    if (/poniedzia|wtorek|środa|sroda|czwartek|pi[ąa]tek/.test(txt)) table = $(el);
  });
  if (!table) return out;

  const rows = table.find('tr').toArray();
  if (!rows.length) return out;

  // Build day-column index from the header row
  const header = $(rows[0]).find('th,td').toArray();
  const colToDay = new Map<number, number>();
  header.forEach((cell, idx) => {
    const key = $(cell).text().trim().toLowerCase().split(/\s+/)[0];
    if (PL_DAYS[key]) colToDay.set(idx, PL_DAYS[key]);
  });
  // If header didn't resolve, assume cols 1..N map to Monday.. (common ATS4 layout)
  if (colToDay.size === 0) {
    const ncols = $(rows[0]).find('th,td').length;
    for (let c = 1; c < ncols; c++) colToDay.set(c, c); // col1->Mon(1)...
  }

  for (let r = 1; r < rows.length; r++) {
    const cells = $(rows[r]).find('td,th').toArray();
    if (!cells.length) continue;
    const time = parseTimeRange($(cells[0]).text());
    if (!time) continue;

    cells.forEach((cell, idx) => {
      const day = colToDay.get(idx);
      if (!day) return;
      const $cell = $(cell);
      const raw = $cell.text().replace(/ /g, ' ').trim();
      if (!raw || /^[-–—\s]*$/.test(raw)) return;

      // Split a cell into individual lesson blocks. Prefer nested blocks; fall back to <br> groups.
      const blocks: string[] = [];
      const nested = $cell.find('table, .lekcja, .zajecia, div').toArray();
      if (nested.length > 1) {
        nested.forEach((n) => {
          const t = $(n).text().replace(/\s+/g, ' ').trim();
          if (t) blocks.push(t);
        });
      } else {
        const lines = ($cell.html() || '')
          .split(/<br\s*\/?>(?:\s*<br\s*\/?>)?/i)
          .map((h) => cheerio.load(h).text().replace(/\s+/g, ' ').trim())
          .filter(Boolean);
        if (lines.length) blocks.push(lines.join(' | '));
      }
      if (!blocks.length) blocks.push(raw.replace(/\s+/g, ' '));

      for (const block of blocks) {
        const parts = block.split('|').map((p) => p.trim()).filter(Boolean);
        const flat = parts.join(' ');
        const lessonType = classifyType(flat);
        const weekType = detectWeekType(flat);

        // lecturer: a part containing an academic title
        let lecturer: string | undefined;
        const lecPart = parts.find((p) => TITLE_RE.test(p));
        if (lecPart) lecturer = lecPart.replace(/\(.*?\)/g, '').trim();

        // room: a part mentioning "sala"/"s." or a building-room code (e.g. Z-123, A 15, bud. ...)
        let room: string | undefined;
        let building: string | undefined;
        const roomPart =
          parts.find((p) => /\b(sala|sal\.|s\.)\b/i.test(p)) ||
          parts.find((p) => /\b[A-ZŻŹ]\s?-?\s?\d{1,4}\b/.test(p) && !TITLE_RE.test(p));
        if (roomPart) {
          const bud = roomPart.match(/bud(?:\.|ynek)?\s*([A-Za-zŻŹ0-9]+)/i);
          if (bud) building = bud[1];
          const rm = roomPart.match(/(?:sala|s\.)\s*([A-Za-z0-9\-/]+)/i) ||
                     roomPart.match(/\b([A-ZŻŹ]\s?-?\s?\d{1,4})\b/);
          if (rm) room = rm[1].replace(/\s+/g, '');
        }

        // subject: first part that is not the lecturer/room/type marker
        let subject =
          parts.find((p) => p !== lecPart && p !== roomPart && !LESSON_TYPES.some((t) => t.re.test(p) && p.length < 16)) ||
          parts[0] ||
          flat;
        subject = subject.replace(/\(.*?\)/g, '').replace(/\s{2,}/g, ' ').trim();

        if (!subject) continue;
        out.push({
          subject,
          lecturer,
          building,
          room,
          lessonType,
          dayOfWeek: day,
          startTime: time.start,
          endTime: time.end,
          weekType,
        });
      }
    });
  }
  return out;
}
