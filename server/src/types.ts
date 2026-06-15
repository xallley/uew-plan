export interface Group {
  id: number;
  name: string;
  faculty: string;
  specialization: string;
  year: number;
  mode: string;            // 'stacjonarne' (full-time) | 'niestacjonarne' (part-time)
  ats_type: number | null;
  ats_id: number | null;
}

export interface Subject {
  id: number;
  name: string;
  short_name: string | null;
}

export interface Lecturer {
  id: number;
  full_name: string;
  ats_id: number | null;
}

export interface Room {
  id: number;
  building: string;
  room_number: string;
}

export interface Lesson {
  id: number;
  subject_id: number;
  group_id: number;
  lecturer_id: number | null;
  room_id: number | null;
  lesson_type: string;     // wykład | ćwiczenia | laboratorium | seminarium | lektorat | ...
  start_datetime: string;  // ISO 8601
  end_datetime: string;    // ISO 8601
  week_type: string;       // 'every' | 'odd' | 'even'
  dedupe_hash: string;
}

// A parsed, not-yet-dated lesson template coming out of the ATS4 parser.
export interface LessonTemplate {
  subject: string;
  subjectShort?: string;
  lecturer?: string;
  building?: string;
  room?: string;
  lessonType: string;
  dayOfWeek: number;       // 1 = Monday ... 7 = Sunday
  startTime: string;       // 'HH:MM'
  endTime: string;         // 'HH:MM'
  weekType: 'every' | 'odd' | 'even';
}
