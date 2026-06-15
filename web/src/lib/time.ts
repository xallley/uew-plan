export const DAY_NAMES_PL = ['Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota', 'Niedziela'];
export const DAY_SHORT_PL = ['Pon', 'Wt', 'Śr', 'Czw', 'Pt', 'Sob', 'Nd'];

export function pad(n: number): string { return String(n).padStart(2, '0'); }
export function ymd(d: Date): string { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }

/** Monday of the week containing d (local). */
export function startOfWeek(d: Date): Date {
  const x = new Date(d); x.setHours(0, 0, 0, 0);
  const dow = (x.getDay() + 6) % 7; // 0 = Mon
  x.setDate(x.getDate() - dow);
  return x;
}
export function addDays(d: Date, n: number): Date { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
export function weekDates(monday: Date): Date[] { return Array.from({ length: 7 }, (_, i) => addDays(monday, i)); }

export function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}
export function hm(iso: string): string { const d = new Date(iso); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; }
export function isNowBetween(startIso: string, endIso: string, now = new Date()): boolean {
  return now >= new Date(startIso) && now <= new Date(endIso);
}
export function minutesUntil(iso: string, now = new Date()): number {
  return Math.round((new Date(iso).getTime() - now.getTime()) / 60000);
}
export function dateRangeLabel(monday: Date): string {
  const sun = addDays(monday, 6);
  const f = (d: Date) => `${pad(d.getDate())}.${pad(d.getMonth() + 1)}`;
  return `${f(monday)} – ${f(sun)}.${sun.getFullYear()}`;
}
