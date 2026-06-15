import type { Group, LessonRow, Lecturer, Meta } from './types';

const BASE = (import.meta.env.VITE_API_BASE as string) || '/api';

async function get<T>(path: string): Promise<T> {
  const res = await fetch(BASE + path);
  if (!res.ok) throw new Error(`API ${res.status}: ${path}`);
  return res.json() as Promise<T>;
}

export const api = {
  meta: () => get<Meta>('/meta'),
  faculties: () => get<string[]>('/faculties'),
  programs: (faculty?: string) => get<string[]>(`/programs${faculty ? `?faculty=${encodeURIComponent(faculty)}` : ''}`),
  years: (faculty?: string, specialization?: string) => {
    const p = new URLSearchParams();
    if (faculty) p.set('faculty', faculty);
    if (specialization) p.set('specialization', specialization);
    return get<number[]>(`/years?${p.toString()}`);
  },
  groups: (q: { faculty?: string; specialization?: string; year?: number; mode?: string; q?: string } = {}) => {
    const p = new URLSearchParams();
    Object.entries(q).forEach(([k, v]) => v != null && v !== '' && p.set(k, String(v)));
    return get<Group[]>(`/groups?${p.toString()}`);
  },
  group: (id: number) => get<Group>(`/groups/${id}`),
  groupLessons: (id: number, from: string, to: string, type?: string) => {
    const p = new URLSearchParams({ from, to });
    if (type) p.set('type', type);
    return get<LessonRow[]>(`/groups/${id}/lessons?${p.toString()}`);
  },
  lecturers: (q?: string) => get<Lecturer[]>(`/lecturers${q ? `?q=${encodeURIComponent(q)}` : ''}`),
  lecturerLessons: (id: number, from: string, to: string) =>
    get<LessonRow[]>(`/lecturers/${id}/lessons?from=${from}&to=${to}`),
  icsUrl: (id: number, from: string, to: string) => `${BASE}/groups/${id}/ics?from=${from}&to=${to}`,
};
