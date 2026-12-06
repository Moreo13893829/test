import { useMemo } from 'react';
import { getSource } from '@/data/source';
import type { DataErrorKind, Grade, GradesReport, Homework, Lesson, PeriodsInfo } from '@/data/types';
import { addDaysKey, mondayOf, toDayKey, type DayKey } from '@/lib/dates';
import { latestGrade } from '@/lib/grades';
import { buildToday, nextSchoolDay, type TodayModel } from '@/lib/lessons';
import { useResource, type ResourceView } from './resources';

const MINUTE = 60_000;

/** Les cours de la semaine qui commence ce lundi. */
export function useWeekTimetable(monday: DayKey | null): ResourceView<Lesson[]> {
  return useResource<Lesson[]>(
    monday ? `timetable:${monday}` : null,
    () => getSource().getTimetable(monday as DayKey),
    5 * MINUTE,
  );
}

/** Les devoirs de cette semaine et des quatre suivantes. */
export function useHomework(today: DayKey): ResourceView<Homework[]> {
  const from = mondayOf(today);
  const to = addDaysKey(from, 34);
  return useResource<Homework[]>(`homework:${from}`, () => getSource().getHomework(from, to), 5 * MINUTE);
}

export function usePeriods(): ResourceView<PeriodsInfo> {
  return useResource<PeriodsInfo>('periods', () => getSource().getPeriods(), 30 * MINUTE);
}

export function useGrades(periodKey: string | null): ResourceView<GradesReport> {
  return useResource<GradesReport>(
    periodKey ? `grades:${periodKey}` : null,
    () => getSource().getGrades(periodKey as string),
    10 * MINUTE,
  );
}

export interface Upcoming {
  model: TodayModel;
  /** Le prochain jour de classe après aujourd'hui (pour « devoirs pour demain »). */
  nextDay: DayKey | undefined;
  pending: boolean;
  error: DataErrorKind | undefined;
  hasData: boolean;
  reload: () => Promise<void>;
}

/** Le prochain cours et le prochain jour de classe sont-ils connus avec ces cours ? */
function isComplete(lessons: Lesson[], now: number): boolean {
  return buildToday(lessons, now).hero !== undefined && nextSchoolDay(lessons, toDayKey(now)) !== undefined;
}

/**
 * Ce qu'il faut pour l'onglet « Aujourd'hui » : le prochain cours et le prochain jour de classe.
 * On charge la semaine en cours, puis les suivantes seulement si c'est nécessaire
 * (vendredi soir, week-end, vacances) : jusqu'à trois semaines de plus.
 */
export function useUpcoming(now: number): Upcoming {
  const today = toDayKey(now);
  const monday = mondayOf(today);

  // Chaque semaine supplémentaire n'est demandée que si les précédentes ne suffisent pas.
  const w0 = useWeekTimetable(monday);
  const upTo0 = w0.data;
  const need1 = upTo0 !== undefined && !isComplete(upTo0, now);

  const w1 = useWeekTimetable(need1 ? addDaysKey(monday, 7) : null);
  const upTo1 = need1 && w1.data ? [...upTo0, ...w1.data] : undefined;
  const need2 = upTo1 !== undefined && !isComplete(upTo1, now);

  const w2 = useWeekTimetable(need2 ? addDaysKey(monday, 14) : null);
  const upTo2 = need2 && w2.data ? [...upTo1, ...w2.data] : undefined;
  const need3 = upTo2 !== undefined && !isComplete(upTo2, now);

  const w3 = useWeekTimetable(need3 ? addDaysKey(monday, 21) : null);

  const lessons = useMemo(
    () => [...(w0.data ?? []), ...(w1.data ?? []), ...(w2.data ?? []), ...(w3.data ?? [])],
    [w0.data, w1.data, w2.data, w3.data],
  );
  const model = useMemo(() => buildToday(lessons, now), [lessons, now]);
  const nextDay = useMemo(() => nextSchoolDay(lessons, today), [lessons, today]);

  // La dernière semaine demandée : c'est elle qu'on attend encore, ou qui a échoué.
  const last = need3 ? w3 : need2 ? w2 : need1 ? w1 : w0;
  const searching = last !== w0 && last.data === undefined && !last.error;

  return {
    model,
    nextDay,
    pending: w0.pending || (!model.hero && searching),
    error: w0.error ?? last.error,
    hasData: w0.data !== undefined,
    reload: async () => {
      await Promise.all([w0.reload(), w1.reload(), w2.reload(), w3.reload()]);
    },
  };
}

/** La période qui se termine juste avant celle-ci (ou, faute de dates, celle d'avant dans la liste). */
function previousPeriodKey(info: PeriodsInfo | undefined, key: string | null): string | null {
  if (!info || !key) return null;
  const index = info.periods.findIndex((p) => p.key === key);
  if (index < 0) return null;
  const current = info.periods[index];
  if (current.start !== undefined) {
    const earlier = info.periods
      .filter((p) => p.end !== undefined && p.end <= (current.start as number) + 86_400_000)
      .sort((a, b) => (b.end as number) - (a.end as number));
    if (earlier.length) return earlier[0].key;
  }
  return index > 0 ? info.periods[index - 1].key : null;
}

export interface LatestGrade {
  grade: Grade | undefined;
  pending: boolean;
  /** false : l'établissement n'affiche pas de notes sur PRONOTE. */
  available: boolean;
  error: DataErrorKind | undefined;
  reload: () => Promise<void>;
}

/**
 * La dernière note reçue. Si la période en cours n'a pas encore de note
 * (début de trimestre), on regarde la période précédente.
 */
export function useLatestGrade(): LatestGrade {
  const periods = usePeriods();
  const available = periods.data?.available ?? true;
  const currentKey = periods.data?.available ? (periods.data.defaultKey ?? null) : null;
  const current = useGrades(currentKey);

  const currentIsEmpty = current.data !== undefined && current.data.grades.length === 0;
  const previousKey = currentIsEmpty ? previousPeriodKey(periods.data, currentKey) : null;
  const previous = useGrades(previousKey);

  const grade = latestGrade(current.data?.grades ?? []) ?? latestGrade(previous.data?.grades ?? []);

  return {
    grade,
    available,
    pending: periods.pending || (available && current.pending) || (previousKey !== null && previous.pending),
    error: grade ? undefined : (periods.error ?? current.error),
    reload: async () => {
      await Promise.all([periods.reload(), current.reload(), previous.reload()]);
    },
  };
}
