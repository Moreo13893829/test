import {
  TabLocation, assignmentsFromWeek, gradesOverview, parseTimetable, timetableFromWeek, translateToWeekNumber,
  type SessionHandle,
} from '@blockshub/pawnote-lts';
import type { AccountInfo, DataSource, GradesReport, Homework, Lesson, PeriodsInfo } from '@/data/types';
import { DataError } from '@/data/types';
import { addDaysKey, fromDayKey, type DayKey } from '@/lib/dates';
import { sortLessons } from '@/lib/lessons';
import { classifyPronoteError, isBlocked, isSessionExpired, toDataError } from './errors';
import { loginWithStoredLink } from './link';
import { mapAccount, mapGradesReport, mapHomework, mapLesson, mapPeriods } from './mappers';
import type { StoredLink } from './secureLink';

export type LinkState = 'connecting' | 'online' | 'offline' | 'expired';

/** Pause après un blocage temporaire par PRONOTE (trop de connexions rapprochées). */
const BLOCK_PAUSE_MS = 5 * 60_000;

export interface PronoteSourceHooks {
  /** Appelé dès que PRONOTE fournit un nouveau jeton : il faut l'enregistrer tout de suite. */
  onLink: (link: StoredLink) => Promise<void>;
  onState: (state: LinkState) => void;
  onAccount: (account: AccountInfo) => void;
}

/**
 * Fournisseur de données réelles : parle à PRONOTE avec la bibliothèque Pawnote.
 *
 * La session PRONOTE se ferme toute seule après quelques minutes d'inactivité.
 * Quand c'est le cas, on se reconnecte avec le jeton et on rejoue la demande, une fois.
 */
export class PronoteSource implements DataSource {
  readonly mode = 'pronote' as const;

  private session: SessionHandle | null;
  private connecting: Promise<SessionHandle> | null = null;
  /** PRONOTE a refusé le jeton : inutile (et risqué) de réessayer, il faut se reconnecter. */
  private expired = false;
  /** PRONOTE bloque temporairement notre accès : on attend avant tout nouvel essai. */
  private blockedUntil = 0;

  constructor(
    private link: StoredLink,
    private readonly hooks: PronoteSourceHooks,
    liveSession?: SessionHandle,
  ) {
    this.session = liveSession ?? null;
  }

  /** Ouvre une session avec le jeton enregistré. Un seul essai à la fois, partagé par tous. */
  connect(): Promise<SessionHandle> {
    if (this.session) return Promise.resolve(this.session);
    // Répéter des essais refusés peut faire bloquer l'adresse IP par PRONOTE : on s'abstient.
    if (this.expired) return Promise.reject(new DataError('session', 'Connexion expirée'));
    if (Date.now() < this.blockedUntil) return Promise.reject(new DataError('unavailable', 'Accès temporairement bloqué'));
    if (!this.connecting) {
      this.hooks.onState('connecting');
      this.connecting = (async () => {
        try {
          const result = await loginWithStoredLink(this.link);
          // Le jeton vient de changer : on l'enregistre avant toute autre chose.
          this.link = result.link;
          await this.hooks.onLink(result.link);
          this.session = result.session;
          this.hooks.onState('online');
          this.hooks.onAccount(mapAccount(result.session, result.link.url, result.link.username));
          return result.session;
        } catch (error) {
          const kind = classifyPronoteError(error);
          if (kind === 'session') this.expired = true;
          if (isBlocked(error)) this.blockedUntil = Date.now() + BLOCK_PAUSE_MS;
          this.hooks.onState(kind === 'session' ? 'expired' : 'offline');
          throw toDataError(error);
        } finally {
          this.connecting = null;
        }
      })();
    }
    return this.connecting;
  }

  private async run<T>(job: (session: SessionHandle) => Promise<T>): Promise<T> {
    let session = await this.connect();
    try {
      const result = await job(session);
      this.hooks.onState('online');
      return result;
    } catch (error) {
      if (isSessionExpired(error)) {
        // Le serveur a fermé la session : le jeton reste valable, on se reconnecte.
        if (this.session === session) this.session = null;
        session = await this.connect();
        try {
          return await job(session);
        } catch (second) {
          throw toDataError(second);
        }
      }
      const dataError = toDataError(error);
      if (isBlocked(error)) {
        this.blockedUntil = Date.now() + BLOCK_PAUSE_MS;
        if (this.session === session) this.session = null;
      }
      if (dataError.kind === 'offline') {
        // Une requête perdue désynchronise la session : on repartira d'une session neuve.
        if (this.session === session) this.session = null;
        this.hooks.onState('offline');
      }
      throw dataError;
    }
  }

  /** Numéro de semaine au sens de PRONOTE (1 = première semaine de l'année scolaire). */
  private weekNumber(session: SessionHandle, day: DayKey): number {
    return translateToWeekNumber(fromDayKey(day), session.instance.firstMonday);
  }

  private lastWeek(session: SessionHandle): number {
    return translateToWeekNumber(session.instance.lastDate, session.instance.firstMonday);
  }

  getTimetable(monday: DayKey): Promise<Lesson[]> {
    return this.run(async (session) => {
      const week = this.weekNumber(session, monday);
      if (week < 1 || week > this.lastWeek(session)) return []; // hors de l'année scolaire
      const timetable = await timetableFromWeek(session, week);
      // Même tri que PRONOTE : on garde les cours annulés, sauf ceux remplacés par un autre cours.
      parseTimetable(session, timetable, {
        withSuperposedCanceledClasses: false,
        withCanceledClasses: true,
        withPlannedClasses: true,
      });
      const sunday = addDaysKey(monday, 6);
      return sortLessons(timetable.classes.map(mapLesson)).filter((l) => l.day >= monday && l.day <= sunday);
    });
  }

  getHomework(from: DayKey, to: DayKey): Promise<Homework[]> {
    return this.run(async (session) => {
      const last = this.lastWeek(session);
      const first = Math.max(1, this.weekNumber(session, from));
      const end = Math.min(last, this.weekNumber(session, to));
      if (end < first) return [];
      const assignments = await assignmentsFromWeek(session, first, end > first ? end : undefined);
      return mapHomework(assignments).filter((h) => h.due >= from && h.due <= to);
    });
  }

  getPeriods(): Promise<PeriodsInfo> {
    return this.run(async (session) => mapPeriods(session.userResource?.tabs.get(TabLocation.Grades)));
  }

  getGrades(periodKey: string): Promise<GradesReport> {
    return this.run(async (session) => {
      const tab = session.userResource?.tabs.get(TabLocation.Grades);
      const period = tab?.periods.find((p) => p.name === periodKey);
      if (!period) throw new DataError('unavailable', 'Période introuvable');
      const overview = await gradesOverview(session, period);
      return mapGradesReport(periodKey, overview);
    });
  }
}
