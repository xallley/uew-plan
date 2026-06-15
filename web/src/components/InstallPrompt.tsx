import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';

export default function InstallPrompt() {
  const [evt, setEvt] = useState<any>(null);
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const h = (e: Event) => { e.preventDefault(); setEvt(e); };
    window.addEventListener('beforeinstallprompt', h);
    return () => window.removeEventListener('beforeinstallprompt', h);
  }, []);
  if (!evt || hidden) return null;
  return (
    <div className="fixed bottom-3 inset-x-3 z-30 max-w-md mx-auto card p-3 flex items-center gap-3">
      <Download className="text-brand-700 shrink-0" />
      <div className="text-sm flex-1">Zainstaluj UEW plan na ekranie głównym.</div>
      <button className="btn-primary !py-1.5 !px-3" onClick={async () => { evt.prompt(); await evt.userChoice; setEvt(null); }}>
        Zainstaluj
      </button>
      <button className="text-slate-400 p-1" onClick={() => setHidden(true)} aria-label="Zamknij"><X size={18} /></button>
    </div>
  );
}
