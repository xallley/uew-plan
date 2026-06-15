import type { Group } from './types';

const KEYS = {
  primary: 'uew.primaryGroup',
  groups: 'uew.favGroups',
  lecturers: 'uew.favLecturers',
  prefs: 'uew.prefs',
};

function read<T>(key: string, fallback: T): T {
  try { const v = localStorage.getItem(key); return v ? (JSON.parse(v) as T) : fallback; } catch { return fallback; }
}
function write(key: string, value: unknown) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ } }

export interface Prefs { view: 'week' | 'day'; remindersOn: boolean; lastGroupId?: number; }

export const store = {
  getPrimary: () => read<Group | null>(KEYS.primary, null),
  setPrimary: (g: Group | null) => write(KEYS.primary, g),

  getGroups: () => read<Group[]>(KEYS.groups, []),
  toggleGroup: (g: Group) => {
    const list = read<Group[]>(KEYS.groups, []);
    const exists = list.some((x) => x.id === g.id);
    const next = exists ? list.filter((x) => x.id !== g.id) : [...list, g];
    write(KEYS.groups, next);
    return next;
  },
  isFavGroup: (id: number) => read<Group[]>(KEYS.groups, []).some((x) => x.id === id),

  getLecturers: () => read<{ id: number; full_name: string }[]>(KEYS.lecturers, []),
  toggleLecturer: (l: { id: number; full_name: string }) => {
    const list = read<{ id: number; full_name: string }[]>(KEYS.lecturers, []);
    const exists = list.some((x) => x.id === l.id);
    const next = exists ? list.filter((x) => x.id !== l.id) : [...list, l];
    write(KEYS.lecturers, next);
    return next;
  },

  getPrefs: () => read<Prefs>(KEYS.prefs, { view: 'week', remindersOn: false }),
  setPrefs: (p: Partial<Prefs>) => { const cur = read<Prefs>(KEYS.prefs, { view: 'week', remindersOn: false }); write(KEYS.prefs, { ...cur, ...p }); },
};
