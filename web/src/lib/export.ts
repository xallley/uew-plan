import type { LessonRow } from './types';
import { DAY_NAMES_PL, hm, ymd } from './time';

function rows(lessons: LessonRow[]) {
  return lessons.map((l) => {
    const d = new Date(l.start_datetime);
    return {
      Data: ymd(d),
      Dzień: DAY_NAMES_PL[(d.getDay() + 6) % 7],
      Od: hm(l.start_datetime),
      Do: hm(l.end_datetime),
      Przedmiot: l.subject,
      Typ: l.lesson_type,
      Prowadzący: l.lecturer || '',
      Sala: [l.building, l.room].filter(Boolean).join(' '),
    };
  });
}

export async function exportXlsx(lessons: LessonRow[], filename: string) {
  const XLSX = await import('xlsx');
  const ws = XLSX.utils.json_to_sheet(rows(lessons));
  ws['!cols'] = [{ wch: 11 }, { wch: 12 }, { wch: 6 }, { wch: 6 }, { wch: 32 }, { wch: 14 }, { wch: 26 }, { wch: 10 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Plan');
  XLSX.writeFile(wb, `${filename}.xlsx`);
}

export async function exportPdf(lessons: LessonRow[], title: string, filename: string) {
  const { default: jsPDF } = await import('jspdf');
  const autoTable = (await import('jspdf-autotable')).default;
  const doc = new jsPDF({ orientation: 'landscape' });
  doc.setFontSize(14);
  doc.text(title, 14, 16);
  const data = rows(lessons);
  autoTable(doc, {
    startY: 22,
    head: [['Data', 'Dzień', 'Od', 'Do', 'Przedmiot', 'Typ', 'Prowadzący', 'Sala']],
    body: data.map((r) => Object.values(r)),
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [14, 116, 144] },
  });
  doc.save(`${filename}.pdf`);
}
