import { Clock, MapPin, User } from 'lucide-react';
import type { LessonRow } from '../lib/types';
import { hm, isNowBetween } from '../lib/time';
import { lessonStyle } from '../lib/lessonStyle';

export default function LessonCard({ lesson }: { lesson: LessonRow }) {
  const s = lessonStyle(lesson.lesson_type);
  const live = isNowBetween(lesson.start_datetime, lesson.end_datetime);
  const room = [lesson.building, lesson.room].filter(Boolean).join(' ');
  return (
    <div className={`relative overflow-hidden rounded-xl border bg-white p-3 ${live ? 'border-brand-500 ring-2 ring-brand-100' : 'border-slate-200'}`}>
      <span className={`absolute left-0 top-0 h-full w-1.5 ${s.bar}`} />
      <div className="pl-2">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-sm font-semibold text-slate-700">
            <Clock size={13} /> {hm(lesson.start_datetime)}–{hm(lesson.end_datetime)}
          </span>
          <span className={`chip ${s.badge}`}>{s.label}</span>
        </div>
        <div className="mt-1 font-medium leading-snug text-slate-800">{lesson.subject}</div>
        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-slate-500">
          {lesson.lecturer && <span className="inline-flex items-center gap-1"><User size={12} />{lesson.lecturer}</span>}
          {room && <span className="inline-flex items-center gap-1"><MapPin size={12} />{room}</span>}
          {lesson.week_type !== 'every' && <span className="text-amber-600">{lesson.week_type === 'odd' ? 'tyg. nieparzysty' : 'tyg. parzysty'}</span>}
        </div>
        {live && <div className="mt-1 text-[11px] font-semibold text-brand-700">● Trwa teraz</div>}
      </div>
    </div>
  );
}
