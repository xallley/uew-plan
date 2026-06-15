import type { LessonRow } from '../lib/types';
import { addDays, DAY_NAMES_PL, isSameDay, pad, weekDates, ymd } from '../lib/time';
import LessonCard from './LessonCard';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function DayView({
  lessons, monday, selected, onSelect,
}: { lessons: LessonRow[]; monday: Date; selected: Date; onSelect: (d: Date) => void }) {
  const days = weekDates(monday);
  const today = new Date();
  const dayLessons = lessons
    .filter((l) => isSameDay(new Date(l.start_datetime), selected))
    .sort((a, b) => a.start_datetime.localeCompare(b.start_datetime));

  return (
    <div>
      <div className="flex items-center gap-1 overflow-x-auto pb-2">
        {days.map((d) => {
          const active = isSameDay(d, selected);
          const isToday = isSameDay(d, today);
          return (
            <button
              key={ymd(d)}
              onClick={() => onSelect(d)}
              className={`shrink-0 rounded-xl px-3 py-2 text-center min-w-[58px] border transition ${
                active ? 'bg-brand-700 text-white border-brand-700' : isToday ? 'bg-brand-50 border-brand-200 text-brand-800' : 'bg-white border-slate-200 text-slate-600'
              }`}
            >
              <div className="text-[11px] uppercase">{DAY_NAMES_PL[(d.getDay() + 6) % 7].slice(0, 3)}</div>
              <div className="text-sm font-semibold">{d.getDate()}.{pad(d.getMonth() + 1)}</div>
            </button>
          );
        })}
      </div>
      <div className="flex items-center justify-between py-2">
        <button className="btn-ghost !px-2" onClick={() => onSelect(addDays(selected, -1))}><ChevronLeft size={18} /></button>
        <div className="font-semibold capitalize">{selected.toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
        <button className="btn-ghost !px-2" onClick={() => onSelect(addDays(selected, 1))}><ChevronRight size={18} /></button>
      </div>
      {dayLessons.length ? (
        <div className="space-y-2 max-w-xl mx-auto">{dayLessons.map((l) => <LessonCard key={l.id} lesson={l} />)}</div>
      ) : (
        <div className="text-center text-slate-400 py-10">Brak zajęć tego dnia 🎉</div>
      )}
    </div>
  );
}
