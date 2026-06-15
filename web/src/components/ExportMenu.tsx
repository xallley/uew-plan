import { useState } from 'react';
import { Download, FileSpreadsheet, FileText, CalendarPlus } from 'lucide-react';
import type { LessonRow } from '../lib/types';
import { exportXlsx, exportPdf } from '../lib/export';
import { api } from '../lib/api';

export default function ExportMenu({ lessons, groupId, fileBase, title, from, to }:
  { lessons: LessonRow[]; groupId: number; fileBase: string; title: string; from: string; to: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button className="btn-ghost" onClick={() => setOpen((o) => !o)}><Download size={16} /> Eksport</button>
      {open && (
        <div className="absolute right-0 mt-1 z-20 card p-1 w-52" onMouseLeave={() => setOpen(false)}>
          <a className="flex items-center gap-2 px-3 py-2 text-sm rounded-lg hover:bg-slate-100" href={api.icsUrl(groupId, from, to)}>
            <CalendarPlus size={16} /> Kalendarz (.ics)
          </a>
          <button className="w-full flex items-center gap-2 px-3 py-2 text-sm rounded-lg hover:bg-slate-100" onClick={() => { exportXlsx(lessons, fileBase); setOpen(false); }}>
            <FileSpreadsheet size={16} /> Excel (.xlsx)
          </button>
          <button className="w-full flex items-center gap-2 px-3 py-2 text-sm rounded-lg hover:bg-slate-100" onClick={() => { exportPdf(lessons, title, fileBase); setOpen(false); }}>
            <FileText size={16} /> PDF
          </button>
        </div>
      )}
    </div>
  );
}
