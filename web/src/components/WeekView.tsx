import type { LessonRow } from '../lib/types';
import { DAY_NAMES_PL, isSameDay, pad, weekDates, ymd } from '../lib/time';
import LessonCard from './LessonCard';

export default function WeekView({ lessons, monday }: { lessons: LessonRow[]; monday: Date }) {
  const days = weekDates(monday);
  const today = new Date();
  const byDate = new Map<string, LessonRow[]>();
  for (const l of lessons) {
    const k = ymd(new Date(l.start_datetime));
    if (!byDate.has(k)) byDate.set(k, []);
    byDate.get(k)!.push(l);
  }
  const showDays = days.filter((d, i) => i < 5 || (byDate.get(ymd(d))?.length ?? 0) > 0);

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      {showDays.map((d) => {
        const items = (byDate.get(ymd(d)) ?? []).slice().sort((a, b) => a.start_datetime.localeCompare(b.start_datetime));
        const isToday = isSameDay(d, today);
        return (
          <div key={ymd(d)} className={`rounded-2xl p-2 ${isToday ? 'bg-brand-50 ring-1 ring-brand-200' : ''}`}>
            <div className="px-1 pb-2 flex items-baseline justify-between">
              <span className={`text-sm font-semibold ${isToday ? 'text-brand-800' : 'text-slate-700'}`}>{DAY_NAMES_PL[(d.getDay() + 6) % 7]}</span>
              <span className="text-xs text-slate-400">{d.getDate()}.{pad(d.getMonth() + 1)}{isToday ? ' · dziś' : ''}</span>
            </div>
            {items.length ? (
              <div className="space-y-2">{items.map((l) => <LessonCard key={l.id} lesson={l} />)}</div>
            ) : (
              <div className="text-xs text-slate-400 px-1 py-3">Brak zajęć</div>
            )}
          </div>
        );
      })}
    </div>
  );
}
