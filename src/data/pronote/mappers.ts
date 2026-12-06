import {
  AttachmentKind, GradeKind,
  type Assignment, type Grade as PronoteGrade, type GradesOverview, type GradeValue, type SessionHandle,
  type Tab, type Timetable,
} from '@blockshub/pawnote-lts';
import type {
  AccountInfo, Grade, GradeMark, GradesReport, Homework, Lesson, PeriodsInfo, SubjectAverage,
} from '@/data/types';
import { toDayKey } from '@/lib/dates';
import { shortHash } from '@/lib/hash';
import { withHomeworkIds } from '@/lib/homework';
import { htmlToText } from '@/lib/html';
import { prettySubjectName } from '@/lib/subjects';

/**
 * Traduction des objets de la bibliothèque PRONOTE vers les objets de l'appli.
 * Si la bibliothèque change un jour, c'est ce fichier qu'il faudra adapter.
 */

type TimetableClass = Timetable['classes'][number];

const CANCELLED_STATUS = /annul|absent|sortie p[ée]dagogique/i;
const ROOM_CHANGE_STATUS = /salle/i;

const join = (values: string[] | undefined): string | undefined => {
  const text = (values ?? []).filter(Boolean).join(', ');
  return text.length ? text : undefined;
};

export function mapLesson(item: TimetableClass): Lesson {
  const start = item.startDate.getTime();
  const base = {
    id: `${item.id}@${start}`,
    start,
    end: item.endDate.getTime(),
    day: toDayKey(item.startDate),
  };

  if (item.is === 'activity') {
    return {
      ...base,
      kind: 'activity',
      subject: item.title || 'Sortie',
      teacher: join(item.attendants),
      cancelled: false,
      roomChanged: false,
    };
  }

  if (item.is === 'detention') {
    return {
      ...base,
      kind: 'detention',
      subject: item.title || 'Retenue',
      teacher: join(item.teacherNames) ?? join(item.personalNames),
      room: join(item.classrooms),
      cancelled: false,
      roomChanged: false,
    };
  }

  const status = item.status?.trim() || undefined;
  const cancelled = item.canceled || (status ? CANCELLED_STATUS.test(status) : false);
  return {
    ...base,
    kind: 'lesson',
    subject: prettySubjectName(item.subject?.name),
    teacher: join(item.teacherNames) ?? join(item.personalNames),
    room: join(item.classrooms),
    cancelled,
    roomChanged: !cancelled && !!status && ROOM_CHANGE_STATUS.test(status),
    status: status ?? (item.exempted ? 'Dispensé' : undefined),
    test: item.test || undefined,
  };
}

export function mapHomework(assignments: Assignment[]): Homework[] {
  return withHomeworkIds(
    assignments.map((a) => ({
      subject: prettySubjectName(a.subject?.name),
      due: toDayKey(a.deadline),
      text: htmlToText(a.description),
      attachments: (a.attachments ?? []).map((file) => ({
        name: file.name || 'Pièce jointe',
        url: file.url,
        kind: file.kind === AttachmentKind.Link ? ('link' as const) : ('file' as const),
      })),
      doneOnSource: !!a.done,
      minutes: a.length && a.length > 0 ? a.length : undefined,
    })),
  );
}

const STATUS_MARKS: Record<number, { short: string; long: string }> = {
  [GradeKind.Absent]: { short: 'Abs', long: 'Absent' },
  [GradeKind.Exempted]: { short: 'Disp', long: 'Dispensé' },
  [GradeKind.NotGraded]: { short: 'N.Not', long: 'Non noté' },
  [GradeKind.Unfit]: { short: 'Inapte', long: 'Inapte' },
  [GradeKind.Unreturned]: { short: 'N.Rdu', long: 'Non rendu' },
  [GradeKind.AbsentZero]: { short: 'Abs*', long: 'Absent, compte comme zéro' },
  [GradeKind.UnreturnedZero]: { short: 'N.Rdu*', long: 'Non rendu, compte comme zéro' },
  [GradeKind.Congratulations]: { short: 'Fél.', long: 'Félicitations' },
};

/** Une vraie valeur chiffrée, ou rien. */
export function numberOf(value: GradeValue | undefined | null): number | undefined {
  if (!value || value.kind !== GradeKind.Grade) return undefined;
  return Number.isFinite(value.points) ? value.points : undefined;
}

function mapMark(value: GradeValue | undefined): GradeMark {
  const n = numberOf(value);
  if (n !== undefined) return { type: 'value', value: n };
  const status = value ? STATUS_MARKS[value.kind] : undefined;
  return { type: 'status', short: status?.short ?? '—', long: status?.long ?? 'Sans note' };
}

export function mapGrade(grade: PronoteGrade, index: number): Grade {
  const comment = grade.commentaireSurNote?.trim();
  return {
    id: `${grade.id}@${index}`,
    subject: prettySubjectName(grade.subject?.name),
    title: (grade.comment ?? '').trim(),
    day: toDayKey(grade.date),
    mark: mapMark(grade.value),
    outOf: numberOf(grade.outOf) ?? numberOf(grade.defaultOutOf) ?? 20,
    coefficient: Number.isFinite(grade.coefficient) ? grade.coefficient : 1,
    classAverage: numberOf(grade.average),
    classMax: numberOf(grade.max),
    classMin: numberOf(grade.min),
    bonus: !!grade.isBonus,
    optional: !!grade.isOptional,
    comment: comment ? comment : undefined,
  };
}

export function mapGradesReport(periodKey: string, overview: GradesOverview): GradesReport {
  const subjects: SubjectAverage[] = overview.subjectsAverages.map((s) => ({
    subject: prettySubjectName(s.subject?.name),
    student: numberOf(s.student),
    classAverage: numberOf(s.class_average),
    outOf: numberOf(s.outOf) ?? numberOf(s.defaultOutOf) ?? 20,
  }));
  return {
    periodKey,
    grades: overview.grades.map(mapGrade),
    subjects,
    overall: numberOf(overview.overallAverage),
    classOverall: numberOf(overview.classAverage),
  };
}

export function mapPeriods(tab: Tab | undefined): PeriodsInfo {
  if (!tab || tab.periods.length === 0) return { available: false, periods: [] };
  const seen = new Set<string>();
  const periods = tab.periods
    .filter((p) => {
      if (seen.has(p.name)) return false;
      seen.add(p.name);
      return true;
    })
    .map((p) => ({ key: p.name, name: p.name, start: p.startDate.getTime(), end: p.endDate.getTime() }));
  const defaultKey = tab.defaultPeriod && seen.has(tab.defaultPeriod.name) ? tab.defaultPeriod.name : periods[0]?.key;
  return { available: true, periods, defaultKey };
}

/** "DUPONT Léa" → { first: "Léa", last: "DUPONT" } (PRONOTE écrit le nom de famille en majuscules). */
export function splitName(full: string): { first: string; last: string } {
  const words = full.trim().split(/\s+/).filter(Boolean);
  const isLast = (w: string) => w.length > 1 && w === w.toUpperCase() && /[A-ZÀ-Þ]/.test(w);
  const last = words.filter(isLast).join(' ');
  const first = words.filter((w) => !isLast(w)).join(' ');
  return { first: first || full.trim(), last: first ? last : '' };
}

export function mapAccount(session: SessionHandle, url: string, username: string): AccountInfo {
  const resource = session.userResource ?? session.user.resources[0];
  const { first, last } = splitName(session.user.name ?? resource?.name ?? '');
  let host: string | undefined;
  try {
    host = new URL(url).host;
  } catch {
    host = undefined;
  }
  return {
    mode: 'pronote',
    id: shortHash(`${url.toLowerCase()}|${username.toLowerCase()}`),
    name: [first, last].filter(Boolean).join(' '),
    className: resource?.className,
    school: resource?.establishmentName,
    host,
    holidays: (session.instance.holidays ?? []).map((h) => ({
      name: h.name,
      from: toDayKey(h.startDate),
      to: toDayKey(h.endDate),
    })),
  };
}
