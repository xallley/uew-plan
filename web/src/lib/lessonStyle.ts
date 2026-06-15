const MAP: Record<string, { bar: string; badge: string; label: string }> = {
  'wykład': { bar: 'bg-sky-500', badge: 'bg-sky-100 text-sky-700 border-sky-200', label: 'Wykład' },
  'ćwiczenia': { bar: 'bg-emerald-500', badge: 'bg-emerald-100 text-emerald-700 border-emerald-200', label: 'Ćwiczenia' },
  'laboratorium': { bar: 'bg-violet-500', badge: 'bg-violet-100 text-violet-700 border-violet-200', label: 'Laboratorium' },
  'seminarium': { bar: 'bg-amber-500', badge: 'bg-amber-100 text-amber-700 border-amber-200', label: 'Seminarium' },
  'konwersatorium': { bar: 'bg-rose-500', badge: 'bg-rose-100 text-rose-700 border-rose-200', label: 'Konwersatorium' },
  'lektorat': { bar: 'bg-teal-500', badge: 'bg-teal-100 text-teal-700 border-teal-200', label: 'Lektorat' },
  'projekt': { bar: 'bg-indigo-500', badge: 'bg-indigo-100 text-indigo-700 border-indigo-200', label: 'Projekt' },
  'warsztaty': { bar: 'bg-fuchsia-500', badge: 'bg-fuchsia-100 text-fuchsia-700 border-fuchsia-200', label: 'Warsztaty' },
  'WF': { bar: 'bg-lime-500', badge: 'bg-lime-100 text-lime-700 border-lime-200', label: 'WF' },
};
const DEFAULT = { bar: 'bg-slate-400', badge: 'bg-slate-100 text-slate-600 border-slate-200', label: '' };
export function lessonStyle(type: string) {
  const s = MAP[type] || DEFAULT;
  return { ...s, label: s.label || type };
}
export const LESSON_TYPES = Object.keys(MAP);
