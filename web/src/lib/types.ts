export interface Group {
  id: number; name: string; faculty: string; specialization: string;
  year: number; mode: string; ats_type: number | null; ats_id: number | null;
}
export interface LessonRow {
  id: number; lesson_type: string; start_datetime: string; end_datetime: string;
  week_type: string; subject: string; subject_short: string | null;
  lecturer: string | null; building: string | null; room: string | null;
  group_id: number; group_name: string;
}
export interface Lecturer { id: number; full_name: string; ats_id: number | null; }
export interface Meta { lastSynced: string | null; source: string | null; }
