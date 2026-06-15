import { initDb } from '../db/init.js';
import { db } from '../db/knex.js';
import { upsertGroup, replaceGroupLessons, setMeta } from '../db/repo.js';
import { templatesToDatedLessons } from '../scraper/sync.js';
import type { LessonTemplate } from '../types.js';

/**
 * Realistic seed for Wrocław University of Economics and Business (UEW).
 * Lets the whole app run end-to-end without a live scrape. The live ATS4
 * scraper (npm run sync) replaces this with real plan.ue.wroc.pl data.
 */

const SLOTS = [
  ['08:00', '09:30'], ['09:45', '11:15'], ['11:30', '13:00'],
  ['13:15', '14:45'], ['15:00', '16:30'], ['16:45', '18:15'], ['18:30', '20:00'],
];

const LECTURERS = [
  'prof. dr hab. Anna Nowak', 'dr hab. Marek Kowalski, prof. UEW', 'dr Jan Wiśniewski',
  'dr Katarzyna Wójcik', 'mgr Piotr Lewandowski', 'dr inż. Tomasz Kamiński',
  'dr Agnieszka Zielińska', 'mgr Ewa Szymańska', 'dr Paweł Dąbrowski', 'dr Magdalena Mazur',
];
const BUILDINGS = ['A', 'Z', 'CKU', 'H', 'E', 'D'];

type T = [subject: string, type: LessonTemplate['lessonType'], day: number, slot: number, lec: number, week: LessonTemplate['weekType']];

function tpl([subject, type, day, slot, lec, week]: T): LessonTemplate {
  const [startTime, endTime] = SLOTS[slot];
  return {
    subject,
    lessonType: type,
    dayOfWeek: day,
    startTime,
    endTime,
    weekType: week,
    lecturer: LECTURERS[lec % LECTURERS.length],
    building: BUILDINGS[(slot + day) % BUILDINGS.length],
    room: String(100 + ((day * 7 + slot * 3) % 40)),
  };
}

interface SeedGroup {
  name: string; faculty: string; specialization: string; year: number; mode: string;
  templates: T[];
}

const GROUPS: SeedGroup[] = [
  {
    name: 'IB-1', faculty: 'Wydział Zarządzania, Informatyki i Finansów',
    specialization: 'Informatyka w biznesie', year: 1, mode: 'stacjonarne',
    templates: [
      ['Wstęp do programowania', 'laboratorium', 1, 0, 5, 'every'],
      ['Matematyka', 'wykład', 1, 2, 0, 'every'],
      ['Matematyka', 'ćwiczenia', 2, 1, 2, 'every'],
      ['Mikroekonomia', 'wykład', 2, 3, 1, 'every'],
      ['Podstawy zarządzania', 'wykład', 3, 0, 3, 'every'],
      ['Bazy danych', 'laboratorium', 3, 2, 5, 'every'],
      ['Język angielski', 'lektorat', 4, 1, 7, 'every'],
      ['Filozofia', 'wykład', 4, 3, 8, 'odd'],
      ['Wychowanie fizyczne', 'WF', 5, 0, 9, 'every'],
      ['Algorytmy i struktury danych', 'wykład', 5, 2, 4, 'every'],
    ],
  },
  {
    name: 'IB-2', faculty: 'Wydział Zarządzania, Informatyki i Finansów',
    specialization: 'Informatyka w biznesie', year: 1, mode: 'stacjonarne',
    templates: [
      ['Wstęp do programowania', 'laboratorium', 1, 1, 5, 'every'],
      ['Matematyka', 'wykład', 1, 2, 0, 'every'],
      ['Matematyka', 'ćwiczenia', 2, 2, 2, 'every'],
      ['Mikroekonomia', 'wykład', 2, 3, 1, 'every'],
      ['Bazy danych', 'laboratorium', 3, 3, 5, 'every'],
      ['Język angielski', 'lektorat', 4, 0, 7, 'every'],
      ['Algorytmy i struktury danych', 'wykład', 5, 2, 4, 'every'],
    ],
  },
  {
    name: 'FiR-1', faculty: 'Wydział Zarządzania, Informatyki i Finansów',
    specialization: 'Finanse i Rachunkowość', year: 2, mode: 'stacjonarne',
    templates: [
      ['Rachunkowość finansowa', 'wykład', 1, 1, 1, 'every'],
      ['Rachunkowość finansowa', 'ćwiczenia', 1, 3, 3, 'every'],
      ['Finanse przedsiębiorstw', 'wykład', 2, 0, 0, 'every'],
      ['Statystyka', 'ćwiczenia', 2, 2, 2, 'every'],
      ['Rynki finansowe', 'wykład', 3, 1, 4, 'every'],
      ['Analiza finansowa', 'konwersatorium', 4, 2, 9, 'every'],
      ['Prawo gospodarcze', 'wykład', 5, 0, 6, 'even'],
      ['Język angielski', 'lektorat', 5, 1, 7, 'every'],
    ],
  },
  {
    name: 'EK-1', faculty: 'Wydział Ekonomii i Finansów',
    specialization: 'Ekonomia', year: 1, mode: 'stacjonarne',
    templates: [
      ['Mikroekonomia', 'wykład', 1, 0, 1, 'every'],
      ['Mikroekonomia', 'ćwiczenia', 1, 2, 3, 'every'],
      ['Matematyka', 'wykład', 2, 1, 0, 'every'],
      ['Statystyka', 'wykład', 3, 0, 2, 'every'],
      ['Podstawy marketingu', 'wykład', 3, 2, 8, 'every'],
      ['Język angielski', 'lektorat', 4, 1, 7, 'every'],
      ['Wychowanie fizyczne', 'WF', 5, 1, 9, 'every'],
    ],
  },
  {
    name: 'ZZ-1', faculty: 'Wydział Zarządzania, Informatyki i Finansów',
    specialization: 'Zarządzanie', year: 1, mode: 'niestacjonarne',
    templates: [
      ['Podstawy zarządzania', 'wykład', 6, 0, 3, 'every'],
      ['Mikroekonomia', 'wykład', 6, 1, 1, 'every'],
      ['Matematyka', 'ćwiczenia', 6, 2, 2, 'every'],
      ['Marketing', 'wykład', 7, 0, 8, 'every'],
      ['Rachunkowość finansowa', 'wykład', 7, 1, 1, 'every'],
    ],
  },
  {
    name: 'LOG-1', faculty: 'Wydział Inżynieryjno-Ekonomiczny',
    specialization: 'Logistyka', year: 2, mode: 'stacjonarne',
    templates: [
      ['Zarządzanie łańcuchem dostaw', 'wykład', 1, 1, 0, 'every'],
      ['Ekonometria', 'laboratorium', 2, 2, 4, 'every'],
      ['Logistyka produkcji', 'wykład', 3, 0, 6, 'every'],
      ['Badania operacyjne', 'ćwiczenia', 3, 2, 2, 'every'],
      ['Systemy informatyczne w logistyce', 'laboratorium', 4, 3, 5, 'every'],
      ['Język angielski', 'lektorat', 5, 1, 7, 'every'],
    ],
  },
];

export async function seedDemo() {
  // Generate demo lessons in a window around *today* so the current week is
  // always populated, whenever this is run (the live sync uses the real semester).
  const today = new Date();
  const off = (n: number): string => {
    const x = new Date(today);
    x.setDate(x.getDate() + n);
    const p = (v: number) => String(v).padStart(2, '0');
    return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}`;
  };
  const demoStart = off(-21), demoEnd = off(49);
  let total = 0;
  for (const g of GROUPS) {
    const groupId = await upsertGroup({
      name: g.name, faculty: g.faculty, specialization: g.specialization,
      year: g.year, mode: g.mode, ats_type: 2, ats_id: 9000 + GROUPS.indexOf(g),
    });
    const templates = g.templates.map(tpl);
    const dated = await templatesToDatedLessons(groupId, templates, demoStart, demoEnd);
    const n = await replaceGroupLessons(groupId, dated);
    total += n;
    console.log(`  ${g.name}: ${templates.length} weekly slots -> ${n} dated lessons`);
  }
  await setMeta('last_synced', new Date().toISOString());
  await setMeta('source', 'seed:demo');
  console.log(`Seed complete: ${GROUPS.length} groups, ${total} lessons.`);
}

// CLI: `node dist/seed/seed.js` seeds a fresh DB and exits.
if (import.meta.url === `file://${process.argv[1]}`) {
  initDb().then(seedDemo).then(() => db().destroy()).catch((e) => { console.error(e); process.exit(1); });
}
