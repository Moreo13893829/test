import type { DayKey } from '@/lib/dates';

/**
 * Les données de l'appli, dans un format simple et indépendant de PRONOTE.
 * Le mode démo et la vraie connexion produisent exactement ces mêmes objets :
 * les écrans ne savent pas d'où viennent les données.
 */

export type LessonKind = 'lesson' | 'activity' | 'detention';

export interface Lesson {
  id: string;
  kind: LessonKind;
  subject: string;
  teacher?: string;
  room?: string;
  /** Début et fin, en millisecondes (comme Date.now()). */
  start: number;
  end: number;
  /** Journée du cours, ex. "2026-12-07". */
  day: DayKey;
  cancelled: boolean;
  roomChanged: boolean;
  /** Mention fournie par PRONOTE : "Prof. absent", "Cours modifié"… */
  status?: string;
  /** Une évaluation est annoncée pendant ce cours. */
  test?: boolean;
}

export interface HomeworkAttachment {
  name: string;
  url?: string;
  kind: 'file' | 'link';
}

export interface Homework {
  /** Identifiant stable, fabriqué à partir de la date, de la matière et de la consigne. */
  id: string;
  subject: string;
  due: DayKey;
  /** Consigne complète, en texte simple. */
  text: string;
  attachments: HomeworkAttachment[];
  /** Coche « fait » venant de PRONOTE (sert de valeur de départ, jamais modifiée par l'appli). */
  doneOnSource: boolean;
  /** Durée estimée par le professeur, en minutes. */
  minutes?: number;
}

export interface Period {
  /** Clé stable (le nom de la période). */
  key: string;
  name: string;
  start?: number;
  end?: number;
}

export interface PeriodsInfo {
  /** false : l'établissement n'affiche pas de notes sur PRONOTE. */
  available: boolean;
  periods: Period[];
  defaultKey?: string;
}

export type GradeMark =
  | { type: 'value'; value: number }
  /** Pas de note chiffrée : "Abs", "Disp", "N.Not"… */
  | { type: 'status'; short: string; long: string };

export interface Grade {
  id: string;
  subject: string;
  /** Titre du devoir (peut être vide si le professeur n'en a pas mis). */
  title: string;
  day: DayKey;
  mark: GradeMark;
  /** Barème d'origine : 20, 10, 5, 40… */
  outOf: number;
  coefficient: number;
  classAverage?: number;
  classMax?: number;
  classMin?: number;
  bonus: boolean;
  optional: boolean;
  /** Commentaire du professeur sur la note. */
  comment?: string;
}

export interface SubjectAverage {
  subject: string;
  /** Moyennes fournies par PRONOTE. Absentes si l'établissement ne les publie pas. */
  student?: number;
  classAverage?: number;
  outOf: number;
}

export interface GradesReport {
  periodKey: string;
  grades: Grade[];
  subjects: SubjectAverage[];
  /** Moyenne générale fournie par PRONOTE (jamais calculée par l'appli). */
  overall?: number;
  classOverall?: number;
}

export interface Holiday {
  name: string;
  from: DayKey;
  to: DayKey;
}

export interface AccountInfo {
  mode: 'demo' | 'pronote';
  /** Identifiant local du compte (sert à savoir si on se reconnecte au même compte). */
  id: string;
  name: string;
  className?: string;
  school?: string;
  /** Nom de domaine du portail PRONOTE. */
  host?: string;
  holidays: Holiday[];
}

/** Ce que tout fournisseur de données doit savoir faire. */
export interface DataSource {
  readonly mode: 'demo' | 'pronote';
  /** Cours de la semaine qui commence ce lundi. */
  getTimetable(monday: DayKey): Promise<Lesson[]>;
  /** Devoirs à rendre entre ces deux journées (incluses). */
  getHomework(from: DayKey, to: DayKey): Promise<Homework[]>;
  getPeriods(): Promise<PeriodsInfo>;
  getGrades(periodKey: string): Promise<GradesReport>;
}

export type DataErrorKind =
  /** Pas de réseau, ou le serveur ne répond pas. */
  | 'offline'
  /** La connexion enregistrée n'est plus acceptée : il faut se reconnecter. */
  | 'session'
  /** PRONOTE est en maintenance, surchargé, ou bloque temporairement l'accès. */
  | 'unavailable'
  | 'unknown';

export class DataError extends Error {
  constructor(
    public readonly kind: DataErrorKind,
    message?: string,
  ) {
    super(message ?? kind);
    this.name = 'DataError';
  }
}

export function toDataErrorKind(error: unknown): DataErrorKind {
  if (error instanceof DataError) return error.kind;
  const message = error instanceof Error ? `${error.name} ${error.message}` : String(error);
  if (/network request failed|failed to fetch|networkerror|timeout|timed out|abort/i.test(message)) {
    return 'offline';
  }
  return 'unknown';
}
