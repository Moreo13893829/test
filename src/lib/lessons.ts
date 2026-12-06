import type { Lesson } from '@/data/types';
import { toDayKey, type DayKey } from './dates';

/** Trie les cours par heure de début. */
export function sortLessons(lessons: Lesson[]): Lesson[] {
  return [...lessons].sort((a, b) => a.start - b.start || a.end - b.end);
}

export function lessonsOfDay(lessons: Lesson[], day: DayKey): Lesson[] {
  return sortLessons(lessons.filter((l) => l.day === day));
}

/** Une journée « de classe » contient au moins un cours qui a vraiment lieu. */
export function isSchoolDay(lessons: Lesson[], day: DayKey): boolean {
  return lessons.some((l) => l.day === day && !l.cancelled);
}

/** Première journée de classe strictement après `day`. */
export function nextSchoolDay(lessons: Lesson[], day: DayKey): DayKey | undefined {
  let best: DayKey | undefined;
  for (const l of lessons) {
    if (l.cancelled || l.day <= day) continue;
    if (!best || l.day < best) best = l.day;
  }
  return best;
}

export interface TodayModel {
  /** Cours qui a lieu en ce moment. */
  current?: Lesson;
  /** Le prochain cours auquel aller (jamais un cours annulé). */
  hero?: Lesson;
  /** Le prochain cours est-il aujourd'hui ? */
  heroIsToday: boolean;
  /** Il y avait cours aujourd'hui et il n'y en a plus à venir. */
  dayFinished: boolean;
  /** Aucun cours aujourd'hui (week-end, vacances, tout est annulé…). */
  noClassToday: boolean;
  /** Les autres cours de la même journée, après le prochain cours (annulés compris). */
  rest: Lesson[];
  /** Cours annulés d'ici le prochain cours (ex. le dernier cours d'aujourd'hui, ou le premier de demain). */
  cancelledBefore: Lesson[];
}

/**
 * À partir de la liste des cours et de l'heure actuelle, prépare ce que
 * l'onglet « Aujourd'hui » affiche.
 */
export function buildToday(allLessons: Lesson[], now: number): TodayModel {
  const lessons = sortLessons(allLessons);
  const today = toDayKey(now);

  const current = lessons.find((l) => !l.cancelled && l.start <= now && now < l.end);
  const hero = lessons.find((l) => !l.cancelled && l.start > now);

  const todayReal = lessons.filter((l) => l.day === today && !l.cancelled);
  const heroIsToday = !!hero && hero.day === today;
  const noClassToday = todayReal.length === 0;
  const dayFinished = !noClassToday && !heroIsToday;

  let rest: Lesson[] = [];
  let cancelledBefore: Lesson[];
  if (hero) {
    rest = lessons.filter((l) => l.day === hero.day && l !== hero && l.start > hero.start);
    cancelledBefore = lessons.filter((l) => l.cancelled && l.end > now && l.start < hero.start);
  } else {
    cancelledBefore = lessons.filter((l) => l.cancelled && l.end > now && l.day === today);
  }

  return { current, hero, heroIsToday, dayFinished, noClassToday, rest, cancelledBefore };
}

/** Minutes restantes avant le début d'un cours (au moins 0). */
export function minutesUntil(lesson: Lesson, now: number): number {
  return Math.max(0, Math.ceil((lesson.start - now) / 60_000));
}
