import type { Homework } from '@/data/types';
import { addDaysKey, type DayKey } from './dates';
import { normalizeText, shortHash } from './hash';

/**
 * Identifiant stable d'un devoir.
 *
 * Les identifiants donnés par PRONOTE changent à chaque connexion : on ne peut pas
 * s'en servir pour retenir une coche. On fabrique donc le nôtre à partir de ce qui
 * ne bouge pas : la date, la matière et le texte de la consigne.
 */
export function makeHomeworkId(due: DayKey, subject: string, text: string): string {
  return `${due}|${shortHash(normalizeText(subject))}-${shortHash(normalizeText(text))}`;
}

/** Donne un identifiant à chaque devoir, en gérant les doublons parfaits. */
export function withHomeworkIds(items: Omit<Homework, 'id'>[]): Homework[] {
  const seen = new Map<string, number>();
  return items.map((item) => {
    const base = makeHomeworkId(item.due, item.subject, item.text);
    const count = (seen.get(base) ?? 0) + 1;
    seen.set(base, count);
    return { ...item, id: count === 1 ? base : `${base}#${count}` };
  });
}

export type DoneMap = Record<string, boolean>;

/** La coche locale passe avant celle de PRONOTE. */
export function isHomeworkDone(homework: Homework, done: DoneMap): boolean {
  return done[homework.id] ?? homework.doneOnSource;
}

/** Le strict minimum d'un espace de stockage (AsyncStorage y répond). */
export interface KeyValueStore {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

/**
 * Retient les coches « Fait » sur le téléphone.
 * Chaque changement est écrit tout de suite : on retrouve ses coches après avoir fermé l'appli.
 */
export class DoneRegistry {
  private map: DoneMap = {};

  constructor(
    private readonly store: KeyValueStore,
    private readonly storageKey: string,
  ) {}

  get snapshot(): DoneMap {
    return this.map;
  }

  /** Relit les coches enregistrées. Les devoirs vieux de plus de 60 jours sont oubliés. */
  async load(today?: DayKey): Promise<DoneMap> {
    let parsed: unknown = null;
    try {
      const raw = await this.store.getItem(this.storageKey);
      parsed = raw ? JSON.parse(raw) : null;
    } catch {
      parsed = null;
    }

    const next: DoneMap = {};
    if (parsed && typeof parsed === 'object') {
      const limit = today ? addDaysKey(today, -60) : undefined;
      for (const [id, value] of Object.entries(parsed as Record<string, unknown>)) {
        if (typeof value !== 'boolean') continue;
        if (limit && id.slice(0, 10) < limit) continue;
        next[id] = value;
      }
    }
    this.map = next;
    return next;
  }

  async set(id: string, value: boolean): Promise<DoneMap> {
    this.map = { ...this.map, [id]: value };
    await this.store.setItem(this.storageKey, JSON.stringify(this.map));
    return this.map;
  }

  async clear(): Promise<void> {
    this.map = {};
    await this.store.removeItem(this.storageKey);
  }
}

export interface HomeworkGroup {
  key: string;
  items: Homework[];
}

/** Devoirs rangés par date, puis par matière dans chaque date. */
export function groupHomeworkByDay(list: Homework[]): HomeworkGroup[] {
  const sorted = [...list].sort(
    (a, b) => a.due.localeCompare(b.due) || a.subject.localeCompare(b.subject, 'fr') || a.id.localeCompare(b.id),
  );
  const groups: HomeworkGroup[] = [];
  for (const item of sorted) {
    const last = groups[groups.length - 1];
    if (last && last.key === item.due) last.items.push(item);
    else groups.push({ key: item.due, items: [item] });
  }
  return groups;
}

/** Devoirs rangés par matière (ordre alphabétique), puis par date dans chaque matière. */
export function groupHomeworkBySubject(list: Homework[]): HomeworkGroup[] {
  const sorted = [...list].sort(
    (a, b) => a.subject.localeCompare(b.subject, 'fr') || a.due.localeCompare(b.due) || a.id.localeCompare(b.id),
  );
  const groups: HomeworkGroup[] = [];
  for (const item of sorted) {
    const last = groups[groups.length - 1];
    if (last && last.key === item.subject) last.items.push(item);
    else groups.push({ key: item.subject, items: [item] });
  }
  return groups;
}
