interface LessonRow {
  id: number; subject: string; lesson_type: string;
  start_datetime: string; end_datetime: string;
  lecturer?: string | null; building?: string | null; room?: string | null;
  group_name?: string | null;
}

function dtToIcs(s: string): string {
  // 'yyyy-mm-ddTHH:MM:00' -> 'yyyymmddTHHMMSS' (floating local time)
  return s.replace(/[-:]/g, '').replace(/\.\d+$/, '');
}
function esc(s: string): string {
  return String(s || '').replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');
}

export function buildIcs(rows: LessonRow[], calName: string): string {
  const lines: string[] = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//UEW plan//EN', 'CALSCALE:GREGORIAN',
    `X-WR-CALNAME:${esc(calName)}`,
  ];
  for (const r of rows) {
    const loc = [r.building, r.room].filter(Boolean).join(' ');
    const desc = [r.lesson_type, r.lecturer].filter(Boolean).join(' • ');
    lines.push(
      'BEGIN:VEVENT',
      `UID:uew-${r.id}@plan.ue.wroc.pl`,
      `DTSTART:${dtToIcs(r.start_datetime)}`,
      `DTEND:${dtToIcs(r.end_datetime)}`,
      `SUMMARY:${esc(r.subject)} (${esc(r.lesson_type)})`,
      loc ? `LOCATION:${esc(loc)}` : '',
      desc ? `DESCRIPTION:${esc(desc)}` : '',
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.filter(Boolean).join('\r\n');
}
