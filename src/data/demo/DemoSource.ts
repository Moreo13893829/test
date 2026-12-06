import { DataError, type DataSource, type GradesReport, type Homework, type Lesson, type PeriodsInfo } from '@/data/types';
import { nowMs } from '@/lib/clock';
import { addDaysKey, mondayOf, toDayKey, type DayKey } from '@/lib/dates';
import { nextSchoolDay } from '@/lib/lessons';
import { demoGrades, demoHomework, demoPeriods, demoTimetable } from './demoData';

/** Réglages de la démo, modifiables depuis l'écran « Compte » pour tester les cas particuliers. */
export interface DemoOptions {
  /** Fait échouer toutes les mises à jour, comme si le téléphone n'avait plus de réseau. */
  offline: boolean;
  /** Retire les devoirs du prochain jour de classe, pour voir « Aucun devoir pour demain ». */
  noHomeworkTomorrow: boolean;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Fournisseur de données fictives. Il imite le comportement d'une vraie connexion :
 * un petit temps d'attente, et une panne de réseau quand on la demande.
 */
export class DemoSource implements DataSource {
  readonly mode = 'demo' as const;

  constructor(
    private readonly getOptions: () => DemoOptions,
    private readonly now: () => number = nowMs,
    private readonly delayMs = 350,
  ) {}

  private async network(): Promise<void> {
    await wait(this.delayMs);
    if (this.getOptions().offline) throw new DataError('offline', 'Perte de connexion simulée');
  }

  async getTimetable(monday: DayKey): Promise<Lesson[]> {
    await this.network();
    return demoTimetable(monday);
  }

  async getHomework(from: DayKey, to: DayKey): Promise<Homework[]> {
    await this.network();
    const today = toDayKey(this.now());
    // Comme dans la vraie vie, les professeurs ne donnent pas les devoirs un mois à l'avance :
    // la démo en propose pour la semaine en cours et la suivante.
    const horizon = addDaysKey(mondayOf(today), 13);
    const all = demoHomework(from, to < horizon ? to : horizon);
    if (!this.getOptions().noHomeworkTomorrow) return all;

    // Prochain jour de classe après aujourd'hui (on regarde cette semaine et la suivante).
    const lessons = [...demoTimetable(today), ...demoTimetable(addDaysKey(today, 7))];
    const target = nextSchoolDay(lessons, today);
    return all.filter((h) => h.due !== target);
  }

  async getPeriods(): Promise<PeriodsInfo> {
    await this.network();
    return demoPeriods(toDayKey(this.now()));
  }

  async getGrades(periodKey: string): Promise<GradesReport> {
    await this.network();
    return demoGrades(periodKey, toDayKey(this.now()));
  }
}
