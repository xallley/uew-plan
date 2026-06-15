import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Star, ChevronRight } from 'lucide-react';
import { api } from '../lib/api';
import { store } from '../lib/storage';
import type { Group } from '../lib/types';
import Spinner from '../components/Spinner';

const MODES = [
  { v: '', label: 'Wszystkie tryby' },
  { v: 'stacjonarne', label: 'Stacjonarne' },
  { v: 'niestacjonarne', label: 'Niestacjonarne' },
];

export default function Home() {
  const nav = useNavigate();
  const [faculties, setFaculties] = useState<string[]>([]);
  const [programs, setPrograms] = useState<string[]>([]);
  const [years, setYears] = useState<number[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [faculty, setFaculty] = useState('');
  const [program, setProgram] = useState('');
  const [year, setYear] = useState('');
  const [mode, setMode] = useState('');
  const [group, setGroup] = useState('');
  const [loading, setLoading] = useState(true);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Group[]>([]);

  const primary = store.getPrimary();
  const favs = store.getGroups();

  useEffect(() => { api.faculties().then(setFaculties).finally(() => setLoading(false)); }, []);
  useEffect(() => {
    setProgram(''); setYear(''); setGroup(''); setPrograms([]); setYears([]); setGroups([]);
    if (faculty) api.programs(faculty).then(setPrograms);
  }, [faculty]);
  useEffect(() => {
    setYear(''); setGroup(''); setYears([]); setGroups([]);
    if (faculty && program) api.years(faculty, program).then(setYears);
  }, [program]);
  useEffect(() => {
    setGroup('');
    if (faculty && program && year) api.groups({ faculty, specialization: program, year: Number(year), mode: mode || undefined }).then(setGroups);
    else setGroups([]);
  }, [year, mode]);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) { setResults([]); return; }
    const t = setTimeout(() => api.groups({ q }).then((g) => setResults(g.slice(0, 12))), 250);
    return () => clearTimeout(t);
  }, [query]);

  const canOpen = useMemo(() => !!group, [group]);

  if (loading) return <Spinner label="Ładowanie…" />;

  const empty = faculties.length === 0;

  return (
    <div className="space-y-5">
      {(primary || favs.length > 0) && (
        <section>
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2">Ulubione</h2>
          <div className="flex flex-wrap gap-2">
            {primary && (
              <button onClick={() => nav(`/plan/${primary.id}`)} className="chip border-amber-300 bg-amber-50 text-amber-800">
                <Star size={13} className="fill-amber-400 text-amber-400" /> {primary.name}
              </button>
            )}
            {favs.filter((f) => f.id !== primary?.id).map((f) => (
              <button key={f.id} onClick={() => nav(`/plan/${f.id}`)} className="chip border-slate-200 bg-white text-slate-700">
                {f.name}
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="card p-4 sm:p-5">
        <h1 className="text-lg font-semibold text-slate-800">Twój plan zajęć</h1>
        <p className="text-sm text-slate-500 mb-4">Uniwersytet Ekonomiczny we Wrocławiu</p>

        {empty ? (
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-sm text-amber-800">
            Baza jest pusta. Uruchom <code className="font-mono">npm run seed</code> (dane demo) lub <code className="font-mono">npm run sync</code> (dane na żywo) w katalogu <code className="font-mono">server</code>.
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs text-slate-500">Wydział</span>
              <select className="input mt-1" value={faculty} onChange={(e) => setFaculty(e.target.value)}>
                <option value="">— wybierz —</option>
                {faculties.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="text-xs text-slate-500">Kierunek</span>
              <select className="input mt-1" value={program} onChange={(e) => setProgram(e.target.value)} disabled={!faculty}>
                <option value="">— wybierz —</option>
                {programs.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="text-xs text-slate-500">Rok</span>
              <select className="input mt-1" value={year} onChange={(e) => setYear(e.target.value)} disabled={!program}>
                <option value="">— wybierz —</option>
                {years.map((y) => <option key={y} value={y}>Rok {y}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="text-xs text-slate-500">Tryb</span>
              <select className="input mt-1" value={mode} onChange={(e) => setMode(e.target.value)} disabled={!year}>
                {MODES.map((m) => <option key={m.v} value={m.v}>{m.label}</option>)}
              </select>
            </label>
            <label className="block sm:col-span-2">
              <span className="text-xs text-slate-500">Grupa</span>
              <select className="input mt-1" value={group} onChange={(e) => setGroup(e.target.value)} disabled={!year}>
                <option value="">— wybierz —</option>
                {groups.map((g) => <option key={g.id} value={g.id}>{g.name} · {g.mode}</option>)}
              </select>
            </label>
            <div className="sm:col-span-2">
              <button className="btn-primary w-full" disabled={!canOpen} onClick={() => nav(`/plan/${group}`)}>
                Pokaż plan <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </section>

      <section className="card p-4 sm:p-5">
        <label className="block">
          <span className="text-xs text-slate-500">Szybkie wyszukiwanie grupy</span>
          <div className="relative mt-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input className="input pl-9" placeholder="np. IB-1, FiR…" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
        </label>
        {results.length > 0 && (
          <div className="mt-2 divide-y divide-slate-100">
            {results.map((g) => (
              <button key={g.id} onClick={() => nav(`/plan/${g.id}`)} className="w-full text-left py-2.5 flex items-center justify-between hover:bg-slate-50 rounded-lg px-2">
                <span>
                  <span className="font-medium">{g.name}</span>
                  <span className="text-xs text-slate-400 ml-2">{g.specialization} · rok {g.year} · {g.mode}</span>
                </span>
                <ChevronRight size={16} className="text-slate-300" />
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
