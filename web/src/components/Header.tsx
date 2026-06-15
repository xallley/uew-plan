import { Link } from 'react-router-dom';
import { CalendarDays } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';

export default function Header() {
  const [synced, setSynced] = useState<string | null>(null);
  useEffect(() => { api.meta().then((m) => setSynced(m.lastSynced)).catch(() => {}); }, []);
  const today = new Date().toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' });
  return (
    <header className="safe-top sticky top-0 z-20 bg-brand-700 text-white shadow">
      <div className="max-w-5xl mx-auto px-3 sm:px-5 h-14 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 font-semibold">
          <CalendarDays size={22} /> <span>UEW plan</span>
        </Link>
        <div className="text-right leading-tight">
          <div className="text-sm capitalize">{today}</div>
          {synced && (
            <div className="text-[10px] text-brand-100/80">
              akt.: {new Date(synced).toLocaleString('pl-PL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
