import { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Star, Bell, BellOff, CalendarRange, CalendarDays, ArrowLeft } from 'lucide-react';
import { api } from '../lib/api';
import { store } from '../lib/storage';
import type { Group, LessonRow } from '../lib/types';
import { addDays, dateRangeLabel, isSameDay, startOfWeek, weekDates, ymd } from '../lib/time';
import { lessonStyle } from '../lib/lessonStyle';
import WeekView from '../components/WeekView';
import DayView from '../components/DayView';
import ExportMenu from '../components/ExportMenu';
import Spinner from '../components/Spinner';
import { useReminders } from '../hooks/useReminders';

export default function Schedule() {
  const { groupId } = useParams();
  const id = Number(groupId);
  const [group, setGroup] = useState<Group | null>(null);
  const [lessons, setLessons] = useState<LessonRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const prefs = store.getPrefs();
  const [view, setView] = useState<'week' | 'day'>(prefs.view);
  const [monday, setMonday] = useState(() => startOfWeek(new Date()));
  const [selectedDay, setSelectedDay] = useState(() => new Date());
  const [typeFilter, setTypeFilter] = useState('');
  const [isFav, setIsFav] = useState(false);
  const [reminders, setReminders] = useState(prefs.remindersOn);

  const from = ymd(monday);
  const to = ymd(addDays(monday, 6));

  useEffect(() => { api.group(id).then(setGroup).catch(() => setError('Nie znaleziono grupy')); setIsFav(store.isFavGroup(id)); }, [id]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api.groupLessons(id, from, to, typeFilter || undefined)
      .then((l) => { if (active) { setLessons(l); setError(null); } })
      .catch(() => active && setError('Błąd ładowania planu (offline?)'))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [id, from, to, typeFilter]);

  // keep selected day inside the visible week
  useEffect(() => {
    const within = weekDates(monday).some((d) => isSameDay(d, selectedDay));
    if (!within) setSelectedDay(monday);
  }, [monday]);

  const availableTypes = useMemo(
    () => Array.from(new Set(lessons.map((l) => l.lesson_type))).sort(),
    [lessons],
  );
  const todayLessons = useMemo(
    () => lessons.filter((l) => isSameDay(new Date(l.start_datetime), new Date())),
    [lessons],
  );
  useReminders(todayLessons, reminders);

  const setViewPersist = (v: 'week' | 'day') => { setView(v); store.setPrefs({ view: v }); };
  const toggleReminders = () => { const v = !reminders; setReminders(v); store.setPrefs({ remindersOn: v }); };
  const toggleFav = () => {
    if (!group) return;
    store.toggleGroup(group);
    if (!store.getPrimary()) store.setPrimary(group);
    setIsFav(store.isFavGroup(id));
  };

  if (error && !group) return (
    <div className="text-center py-16">
      <p className="text-slate-500">{error}</p>
      <Link to="/" className="btn-ghost mt-4">Powrót</Link>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link to="/" className="text-xs text-slate-400 inline-flex items-center gap-1 hover:text-slate-600"><ArrowLeft size={13} /> Wszystkie grupy</Link>
          <h1 className="text-xl font-bold text-slate-800 truncate">{group?.name ?? '…'}</h1>
          {group && <p className="text-xs text-slate-500 truncate">{group.specialization} · rok {group.year} · {group.mode}</p>}
        </div>
        <button onClick={toggleFav} className={`btn-ghost shrink-0 ${isFav ? '!bg-amber-50 !text-amber-700' : ''}`} title="Dodaj do ulubionych">
          <Star size={16} className={isFav ? 'fill-amber-400 text-amber-400' : ''} /> {isFav ? 'Zapisana' : 'Zapisz'}
        </button>
      </div>

      <div className="card p-2.5 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1">
          <button className="btn-ghost !px-2" onClick={() => setMonday(addDays(monday, -7))}><ChevronLeft size={18} /></button>
          <button className="btn-ghost text-xs" onClick={() => { setMonday(startOfWeek(new Date())); setSelectedDay(new Date()); }}>Dziś</button>
          <button className="btn-ghost !px-2" onClick={() => setMonday(addDays(monday, 7))}><ChevronRight size={18} /></button>
        </div>
        <span className="text-sm font-medium text-slate-600">{dateRangeLabel(monday)}</span>

        <div className="ml-auto flex items-center gap-2">
          <div className="flex rounded-xl bg-slate-100 p-0.5">
            <button onClick={() => setViewPersist('week')} className={`btn !py-1.5 !px-3 ${view === 'week' ? 'bg-white shadow-sm' : 'text-slate-500'}`}><CalendarRange size={15} /> Tydzień</button>
            <button onClick={() => setViewPersist('day')} className={`btn !py-1.5 !px-3 ${view === 'day' ? 'bg-white shadow-sm' : 'text-slate-500'}`}><CalendarDays size={15} /> Dzień</button>
          </div>
          <button onClick={toggleReminders} className={`btn-ghost !px-2.5 ${reminders ? '!bg-brand-50 !text-brand-700' : ''}`} title="Przypomnienia 15/5 min przed zajęciami">
            {reminders ? <Bell size={16} /> : <BellOff size={16} />}
          </button>
          {group && <ExportMenu lessons={lessons} groupId={id} from={from} to={to} fileBase={`plan-${group.name}`} title={`Plan zajęć ${group.name} (${dateRangeLabel(monday)})`} />}
        </div>

        <div className="w-full flex items-center gap-2 pt-1">
          <span className="text-xs text-slate-400">Typ:</span>
          <button onClick={() => setTypeFilter('')} className={`chip ${typeFilter === '' ? 'bg-brand-700 text-white border-brand-700' : 'bg-white border-slate-200 text-slate-600'}`}>Wszystkie</button>
          {availableTypes.map((t) => {
            const s = lessonStyle(t);
            const active = typeFilter === t;
            return (
              <button key={t} onClick={() => setTypeFilter(active ? '' : t)} className={`chip ${active ? s.badge + ' ring-2 ring-offset-1' : 'bg-white border-slate-200 text-slate-600'}`}>
                <span className={`w-2 h-2 rounded-full ${s.bar}`} /> {s.label}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? <Spinner label="Ładowanie planu…" /> : error ? (
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-sm text-amber-800">{error}</div>
      ) : view === 'week' ? (
        <WeekView lessons={lessons} monday={monday} />
      ) : (
        <DayView lessons={lessons} monday={monday} selected={selectedDay} onSelect={setSelectedDay} />
      )}
    </div>
  );
}
