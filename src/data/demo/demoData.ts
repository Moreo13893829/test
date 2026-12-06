import type {
  AccountInfo, Grade, GradesReport, Homework, HomeworkAttachment, Lesson, PeriodsInfo, SubjectAverage,
} from '@/data/types';
import { addDaysKey, diffDays, fromDayKey, mondayOf, weekDayKeys, type DayKey } from '@/lib/dates';
import { withHomeworkIds } from '@/lib/homework';

/**
 * Données fictives du mode démo.
 *
 * Tout est fabriqué par rapport à la date du jour : la démo fonctionne donc
 * n'importe quand, même un dimanche ou pendant les vacances.
 * Aucun élève, professeur ou établissement réel n'est représenté.
 */

export const DEMO_ACCOUNT: AccountInfo = {
  mode: 'demo',
  id: 'demo',
  name: 'Camille Martin',
  className: '4e B',
  school: 'Collège Jean-Moulin (fictif)',
  holidays: [],
};

/* ------------------------------------------------------------------ */
/* Emploi du temps : une semaine type, répétée chaque semaine          */
/* ------------------------------------------------------------------ */

interface Slot {
  /** 1 = lundi … 5 = vendredi */
  weekday: number;
  start: string;
  end: string;
  subject: string;
  teacher: string;
  room: string;
  cancelled?: boolean;
  roomChanged?: boolean;
  status?: string;
  test?: boolean;
}

const WEEK: Slot[] = [
  // Lundi — avec un changement de salle
  { weekday: 1, start: '8:00', end: '8:55', subject: 'Français', teacher: 'Mme Lefèvre', room: '204' },
  { weekday: 1, start: '8:55', end: '9:50', subject: 'Mathématiques', teacher: 'M. Durand', room: 'B12', roomChanged: true, status: 'Changement de salle' },
  { weekday: 1, start: '10:05', end: '11:00', subject: 'Histoire-géographie', teacher: 'M. Bernard', room: '112' },
  { weekday: 1, start: '11:00', end: '11:55', subject: 'Anglais LV1', teacher: 'Mme Carter', room: '207' },
  { weekday: 1, start: '13:30', end: '15:20', subject: 'EPS', teacher: 'M. Garcia', room: 'Gymnase' },
  { weekday: 1, start: '15:35', end: '16:30', subject: 'SVT', teacher: 'Mme Rousseau', room: 'Labo 1' },
  // Mardi — avec un cours annulé en fin de journée
  { weekday: 2, start: '8:55', end: '9:50', subject: 'Physique-chimie', teacher: 'M. Petit', room: 'Labo 2' },
  { weekday: 2, start: '10:05', end: '11:00', subject: 'Mathématiques', teacher: 'M. Durand', room: '104' },
  { weekday: 2, start: '11:00', end: '11:55', subject: 'Espagnol LV2', teacher: 'Mme Moreno', room: '210' },
  { weekday: 2, start: '13:30', end: '14:25', subject: 'Technologie', teacher: 'M. Lambert', room: 'T03' },
  { weekday: 2, start: '14:25', end: '15:20', subject: 'Français', teacher: 'Mme Lefèvre', room: '204' },
  { weekday: 2, start: '15:35', end: '16:30', subject: 'Anglais LV1', teacher: 'Mme Carter', room: '207', cancelled: true, status: 'Prof. absent' },
  // Mercredi — matinée seulement
  { weekday: 3, start: '8:00', end: '8:55', subject: 'Mathématiques', teacher: 'M. Durand', room: '104' },
  { weekday: 3, start: '8:55', end: '9:50', subject: 'Français', teacher: 'Mme Lefèvre', room: '204' },
  { weekday: 3, start: '10:05', end: '11:00', subject: 'Arts plastiques', teacher: 'Mme Fontaine', room: 'A01' },
  { weekday: 3, start: '11:00', end: '11:55', subject: 'Éducation musicale', teacher: 'M. Leroy', room: 'A02' },
  // Jeudi — avec un changement de salle et une évaluation
  { weekday: 4, start: '8:00', end: '8:55', subject: 'Histoire-géographie', teacher: 'M. Bernard', room: '112' },
  { weekday: 4, start: '8:55', end: '9:50', subject: 'Espagnol LV2', teacher: 'Mme Moreno', room: '210' },
  { weekday: 4, start: '10:05', end: '11:55', subject: 'SVT', teacher: 'Mme Rousseau', room: '115', roomChanged: true, status: 'Changement de salle' },
  { weekday: 4, start: '13:30', end: '14:25', subject: 'Anglais LV1', teacher: 'Mme Carter', room: '207' },
  { weekday: 4, start: '14:25', end: '15:20', subject: 'Mathématiques', teacher: 'M. Durand', room: '104', test: true },
  { weekday: 4, start: '15:35', end: '16:30', subject: 'Vie de classe', teacher: 'Mme Lefèvre', room: '204' },
  // Vendredi — avec un cours annulé
  { weekday: 5, start: '8:00', end: '8:55', subject: 'Anglais LV1', teacher: 'Mme Carter', room: '207' },
  { weekday: 5, start: '8:55', end: '9:50', subject: 'Mathématiques', teacher: 'M. Durand', room: '104' },
  { weekday: 5, start: '10:05', end: '11:00', subject: 'Français', teacher: 'Mme Lefèvre', room: '204' },
  { weekday: 5, start: '11:00', end: '11:55', subject: 'Histoire-géographie', teacher: 'M. Bernard', room: '112' },
  { weekday: 5, start: '13:30', end: '14:25', subject: 'Physique-chimie', teacher: 'M. Petit', room: 'Labo 2' },
  { weekday: 5, start: '14:25', end: '15:20', subject: 'Espagnol LV2', teacher: 'Mme Moreno', room: '210', cancelled: true, status: 'Cours annulé' },
];

function at(day: DayKey, time: string): number {
  const [h, m] = time.split(':').map(Number);
  const d = fromDayKey(day);
  d.setHours(h, m, 0, 0);
  return d.getTime();
}

export function demoTimetable(monday: DayKey): Lesson[] {
  const days = weekDayKeys(mondayOf(monday));
  return WEEK.map((slot) => {
    const day = days[slot.weekday - 1];
    return {
      id: `demo-${day}-${slot.start}`,
      kind: 'lesson' as const,
      subject: slot.subject,
      teacher: slot.teacher,
      room: slot.room,
      start: at(day, slot.start),
      end: at(day, slot.end),
      day,
      cancelled: slot.cancelled ?? false,
      roomChanged: slot.roomChanged ?? false,
      status: slot.status,
      test: slot.test,
    };
  });
}

/* ------------------------------------------------------------------ */
/* Devoirs : deux semaines types (A et B) qui alternent                */
/* ------------------------------------------------------------------ */

interface HomeworkTemplate {
  weekday: number;
  subject: string;
  text: string;
  attachments?: HomeworkAttachment[];
  minutes?: number;
}

const HOMEWORK_A: HomeworkTemplate[] = [
  {
    weekday: 1, subject: 'Français', minutes: 30,
    text: 'Lire les chapitres 3 et 4 de « L’Île au trésor ».\nRépondre aux questions 1 à 5 p. 42 dans le cahier.\n\nNoter les mots inconnus : nous ferons un point de vocabulaire en début d’heure.',
  },
  {
    weekday: 1, subject: 'Histoire-géographie', minutes: 20,
    text: 'Apprendre la leçon sur la Révolution française (dates et personnages du tableau).\nUne interrogation de dix minutes est possible.',
  },
  {
    weekday: 2, subject: 'Mathématiques', minutes: 35,
    text: 'Exercices 12, 14 et 17 p. 87 (théorème de Pythagore).\nRédiger chaque réponse : schéma, calcul, phrase de conclusion.\n\nPour s’entraîner davantage : exercice 21 p. 88 (facultatif).',
    attachments: [{ name: 'Fiche méthode Pythagore.pdf', kind: 'file' }],
  },
  {
    weekday: 2, subject: 'Physique-chimie',
    text: 'Terminer le compte rendu du TP sur les circuits en série et en dérivation.\nSchémas à la règle, avec les symboles normalisés.',
  },
  {
    weekday: 3, subject: 'Arts plastiques',
    text: 'Apporter une boîte à chaussures et trois images découpées dans un magazine pour le projet « Musée miniature ».',
  },
  {
    weekday: 4, subject: 'Espagnol LV2', minutes: 15,
    text: 'Aprender el vocabulario de la página 34 (la familia).\nPréparer cinq phrases pour présenter sa famille à l’oral.',
  },
  {
    weekday: 4, subject: 'SVT',
    text: 'Compléter le schéma de la cellule distribué en classe et le coller dans le cahier.',
  },
  {
    weekday: 5, subject: 'Anglais LV1', minutes: 20,
    text: 'Learn the irregular verbs, list 3 (from “drink” to “give”).\nShort test at the beginning of the lesson.',
  },
  {
    weekday: 5, subject: 'Mathématiques',
    text: 'Devoir maison n° 4, à rendre sur copie double.\nLes trois exercices sont à faire en entier ; soigner la rédaction.',
    attachments: [{ name: 'DM4 énoncé.pdf', kind: 'file' }],
  },
];

const HOMEWORK_B: HomeworkTemplate[] = [
  {
    weekday: 1, subject: 'Mathématiques', minutes: 25,
    text: 'Exercices 5 et 8 p. 102 (calcul littéral : développer et réduire).',
  },
  {
    weekday: 1, subject: 'Anglais LV1',
    text: 'Write eight sentences about your last weekend (past simple).',
  },
  {
    weekday: 2, subject: 'Français', minutes: 45,
    text: 'Rédaction : raconter en vingt lignes une rencontre inattendue.\nConsignes : récit au passé, au moins deux descriptions.',
  },
  {
    weekday: 2, subject: 'Technologie',
    text: 'Finir le croquis de la maquette (vue de face et vue de dessus).',
  },
  {
    weekday: 3, subject: 'Éducation musicale',
    text: 'Réviser les paroles du chant étudié en classe.',
  },
  {
    weekday: 4, subject: 'Histoire-géographie',
    text: 'Compléter la carte « Les grandes métropoles » et apprendre la légende.',
    attachments: [{ name: 'Fond de carte.pdf', kind: 'file' }],
  },
  {
    weekday: 4, subject: 'Mathématiques', minutes: 30,
    text: 'Revoir les propriétés des triangles rectangles pour l’évaluation.',
  },
  {
    weekday: 5, subject: 'Physique-chimie',
    text: 'Exercices 3 et 6 p. 58 (intensité et tension).',
  },
  {
    weekday: 5, subject: 'Espagnol LV2',
    text: 'Terminar la ficha « Mi rutina ».',
  },
];

/** Devoirs fictifs à rendre entre deux journées (incluses). */
export function demoHomework(from: DayKey, to: DayKey): Homework[] {
  const items: Omit<Homework, 'id'>[] = [];
  for (let monday = mondayOf(from); monday <= to; monday = addDaysKey(monday, 7)) {
    const weekIndex = Math.floor(diffDays('2024-01-01', monday) / 7);
    const templates = weekIndex % 2 === 0 ? HOMEWORK_A : HOMEWORK_B;
    const days = weekDayKeys(monday);
    for (const t of templates) {
      const due = days[t.weekday - 1];
      if (due < from || due > to) continue;
      items.push({
        subject: t.subject,
        due,
        text: t.text,
        attachments: t.attachments ?? [],
        doneOnSource: false,
        minutes: t.minutes,
      });
    }
  }
  return withHomeworkIds(items);
}

/* ------------------------------------------------------------------ */
/* Notes : trois trimestres, des barèmes variés                        */
/* ------------------------------------------------------------------ */

const PERIODS = ['Trimestre 1', 'Trimestre 2', 'Trimestre 3'];

/** Trimestre en cours selon la date : sept.–nov., déc.–mi-mars, puis le reste de l'année. */
export function demoCurrentPeriodIndex(today: DayKey): number {
  const d = fromDayKey(today);
  const month = d.getMonth() + 1;
  if (month >= 9 && month <= 11) return 0;
  if (month === 12 || month <= 2 || (month === 3 && d.getDate() <= 15)) return 1;
  return 2;
}

export function demoPeriods(today: DayKey): PeriodsInfo {
  return {
    available: true,
    periods: PERIODS.map((name) => ({ key: name, name })),
    defaultKey: PERIODS[demoCurrentPeriodIndex(today)],
  };
}

interface GradeTemplate {
  /** Nombre de jours avant aujourd'hui. */
  daysAgo: number;
  subject: string;
  title: string;
  value?: number;
  status?: { short: string; long: string };
  outOf: number;
  coefficient: number;
  classAverage?: number;
  classMax?: number;
  classMin?: number;
  comment?: string;
  bonus?: boolean;
}

const RECENT_GRADES: GradeTemplate[] = [
  { daysAgo: 2, subject: 'Mathématiques', title: 'Contrôle : théorème de Pythagore', value: 15.5, outOf: 20, coefficient: 2, classAverage: 12.3, classMax: 19, classMin: 4.5 },
  { daysAgo: 4, subject: 'Anglais LV1', title: 'Vocabulary test, unit 3', value: 8, outOf: 10, coefficient: 1, classAverage: 6.9, classMax: 10, classMin: 3 },
  { daysAgo: 6, subject: 'SVT', title: 'TP : observation au microscope', value: 4, outOf: 5, coefficient: 0.5, classAverage: 3.6 },
  { daysAgo: 9, subject: 'Français', title: 'Rédaction : le récit d’aventure', value: 13, outOf: 20, coefficient: 2, classAverage: 11.8, classMax: 17.5, classMin: 6, comment: 'Bon récit. Attention aux accords du participe passé.' },
  { daysAgo: 11, subject: 'Histoire-géographie', title: 'Évaluation : la Révolution française', value: 31, outOf: 40, coefficient: 2, classAverage: 26.5, classMax: 38, classMin: 11 },
  { daysAgo: 13, subject: 'Physique-chimie', title: 'Interrogation : circuits électriques', value: 6.5, outOf: 10, coefficient: 1, classAverage: 6.1 },
  { daysAgo: 16, subject: 'Espagnol LV2', title: 'Expresión oral', status: { short: 'Abs', long: 'Absent' }, outOf: 20, coefficient: 1, classAverage: 13.2 },
  { daysAgo: 18, subject: 'EPS', title: 'Demi-fond : 3 × 500 m', value: 16, outOf: 20, coefficient: 1, classAverage: 13.9 },
  { daysAgo: 20, subject: 'Technologie', title: 'Projet maquette : questionnaire', value: 85, outOf: 100, coefficient: 1, classAverage: 71 },
  { daysAgo: 23, subject: 'Mathématiques', title: 'Interrogation : calcul littéral', value: 7, outOf: 10, coefficient: 1, classAverage: 6.4, classMax: 10, classMin: 2 },
];

const OLDER_GRADES: GradeTemplate[] = [
  { daysAgo: 48, subject: 'Mathématiques', title: 'Contrôle : nombres relatifs', value: 14, outOf: 20, coefficient: 2, classAverage: 11.6 },
  { daysAgo: 52, subject: 'Français', title: 'Dictée préparée', value: 16.5, outOf: 20, coefficient: 1, classAverage: 12.9 },
  { daysAgo: 57, subject: 'Anglais LV1', title: 'Oral : introduce yourself', value: 17, outOf: 20, coefficient: 1, classAverage: 14.2 },
  { daysAgo: 63, subject: 'Histoire-géographie', title: 'Croquis : l’Europe des Lumières', value: 7.5, outOf: 10, coefficient: 1, classAverage: 6.8 },
  { daysAgo: 70, subject: 'SVT', title: 'Évaluation : le système solaire', value: 12, outOf: 20, coefficient: 2, classAverage: 12.4 },
  { daysAgo: 76, subject: 'Arts plastiques', title: 'Projet : autoportrait', value: 18, outOf: 20, coefficient: 1, classAverage: 15.1 },
];

/** Recule une date de week-end au vendredi précédent (on ne rend pas de copie le dimanche). */
function schoolDayBefore(day: DayKey): DayKey {
  const weekday = fromDayKey(day).getDay();
  if (weekday === 6) return addDaysKey(day, -1);
  if (weekday === 0) return addDaysKey(day, -2);
  return day;
}

function buildGrades(templates: GradeTemplate[], today: DayKey, prefix: string): Grade[] {
  return templates.map((t, index) => ({
    id: `${prefix}-${index}`,
    subject: t.subject,
    title: t.title,
    day: schoolDayBefore(addDaysKey(today, -t.daysAgo)),
    mark: t.status
      ? { type: 'status' as const, short: t.status.short, long: t.status.long }
      : { type: 'value' as const, value: t.value ?? 0 },
    outOf: t.outOf,
    coefficient: t.coefficient,
    classAverage: t.classAverage,
    classMax: t.classMax,
    classMin: t.classMin,
    bonus: t.bonus ?? false,
    optional: false,
    comment: t.comment,
  }));
}

/** Moyennes « comme si PRONOTE les fournissait » : calculées une fois ici, pour rester cohérentes avec les notes. */
function buildAverages(grades: Grade[]): { subjects: SubjectAverage[]; overall?: number } {
  const bySubject = new Map<string, { points: number; coefficients: number; classPoints: number; classCoefficients: number }>();
  for (const g of grades) {
    const entry = bySubject.get(g.subject) ?? { points: 0, coefficients: 0, classPoints: 0, classCoefficients: 0 };
    if (g.mark.type === 'value') {
      entry.points += (g.mark.value / g.outOf) * 20 * g.coefficient;
      entry.coefficients += g.coefficient;
    }
    if (g.classAverage !== undefined) {
      entry.classPoints += (g.classAverage / g.outOf) * 20 * g.coefficient;
      entry.classCoefficients += g.coefficient;
    }
    bySubject.set(g.subject, entry);
  }
  const round = (n: number) => Math.round(n * 100) / 100;
  const subjects: SubjectAverage[] = [...bySubject.entries()].map(([subject, e]) => ({
    subject,
    student: e.coefficients > 0 ? round(e.points / e.coefficients) : undefined,
    classAverage: e.classCoefficients > 0 ? round(e.classPoints / e.classCoefficients) : undefined,
    outOf: 20,
  }));
  const graded = subjects.filter((s) => s.student !== undefined);
  const overall = graded.length
    ? round(graded.reduce((sum, s) => sum + (s.student ?? 0), 0) / graded.length)
    : undefined;
  return { subjects, overall };
}

export function demoGrades(periodKey: string, today: DayKey): GradesReport {
  const current = demoCurrentPeriodIndex(today);
  const index = PERIODS.indexOf(periodKey);

  let grades: Grade[] = [];
  // Le trimestre en cours a les notes récentes, le précédent des notes plus anciennes,
  // les suivants sont encore vides (pour montrer « Aucune note sur cette période »).
  if (index === current) grades = buildGrades(RECENT_GRADES, today, `demo-${periodKey}`);
  else if (index === current - 1) grades = buildGrades(OLDER_GRADES, today, `demo-${periodKey}`);

  const { subjects, overall } = buildAverages(grades);
  const classValues = subjects.map((s) => s.classAverage).filter((v): v is number => v !== undefined);
  const classOverall = classValues.length
    ? Math.round((classValues.reduce((a, b) => a + b, 0) / classValues.length) * 100) / 100
    : undefined;

  return { periodKey, grades, subjects, overall, classOverall };
}
