import { useEffect } from 'react';
import type { LessonRow } from '../lib/types';
import { minutesUntil } from '../lib/time';

/**
 * Schedules in-app notifications 15 and 5 minutes before each upcoming lesson
 * (while the app is open). Background push would require a push service + VAPID.
 */
export function useReminders(lessons: LessonRow[], enabled: boolean) {
  useEffect(() => {
    if (!enabled || !('Notification' in window)) return;
    if (Notification.permission === 'default') Notification.requestPermission();
    if (Notification.permission !== 'granted') return;

    const timers: number[] = [];
    const now = new Date();
    for (const l of lessons) {
      for (const lead of [15, 5]) {
        const fireInMs = (minutesUntil(l.start_datetime, now) - lead) * 60000;
        if (fireInMs > 1000 && fireInMs < 24 * 3600 * 1000) {
          const id = window.setTimeout(() => {
            new Notification(`${l.subject} za ${lead} min`, {
              body: `${l.lesson_type} · ${[l.building, l.room].filter(Boolean).join(' ')}`,
              icon: '/icons/icon-192.png',
            });
          }, fireInMs);
          timers.push(id);
        }
      }
    }
    return () => timers.forEach((t) => clearTimeout(t));
  }, [lessons, enabled]);
}
