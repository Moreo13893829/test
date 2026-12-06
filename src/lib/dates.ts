/**
 * Petites fonctions de dates, en français.
 *
 * Deux formats circulent dans l'appli :
 *  - un « DayKey » : une journée sous la forme "2026-12-07" (sans heure, sans fuseau) ;
 *  - un nombre de millisecondes (comme Date.now()) pour une heure précise.
 */

export type DayKey = string;

export const MINUTE_MS = 60_000;
export const DAY_MS = 86_400_000;

export const WEEKDAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
export const WEEKDAYS_SHORT = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
export const MONTHS = [
  'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
  'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre',
];
export const MONTHS_SHORT = [
  'janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin',
  'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.',
];

const pad2 = (n: number) => (n < 10 ? `0${n}` : String(n));

export function toDayKey(value: Date | number): DayKey {
  const d = typeof value === 'number' ? new Date(value) : value;
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/** Minuit (heure locale) de la journée donnée. */
export function fromDayKey(key: DayKey): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function startOfDay(value: Date | number): Date {
  const d = typeof value === 'number' ? new Date(value) : value;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Ajoute des jours en restant à minuit, même lors d'un changement d'heure. */
export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

export function addDaysKey(key: DayKey, days: number): DayKey {
  return toDayKey(addDays(fromDayKey(key), days));
}

/** Nombre de jours entre deux journées (b - a). */
export function diffDays(a: DayKey, b: DayKey): number {
  return Math.round((fromDayKey(b).getTime() - fromDayKey(a).getTime()) / DAY_MS);
}

/** Le lundi de la semaine qui contient cette journée. */
export function mondayOf(key: DayKey): DayKey {
  const d = fromDayKey(key);
  const offset = (d.getDay() + 6) % 7; // lundi = 0 … dimanche = 6
  return toDayKey(addDays(d, -offset));
}

/** Les 7 journées de la semaine qui commence ce lundi. */
export function weekDayKeys(monday: DayKey): DayKey[] {
  const start = fromDayKey(monday);
  return Array.from({ length: 7 }, (_, i) => toDayKey(addDays(start, i)));
}

export function capitalize(text: string): string {
  return text.length ? text[0].toUpperCase() + text.slice(1) : text;
}

/** "8h00", "13h30" */
export function formatTime(ms: number): string {
  const d = new Date(ms);
  return `${d.getHours()}h${pad2(d.getMinutes())}`;
}

/** "lundi 7 décembre" */
export function formatDayLong(key: DayKey): string {
  const d = fromDayKey(key);
  const day = d.getDate() === 1 ? '1er' : String(d.getDate());
  return `${WEEKDAYS[d.getDay()]} ${day} ${MONTHS[d.getMonth()]}`;
}

/** "lun. 7 déc." */
export function formatDayShort(key: DayKey): string {
  const d = fromDayKey(key);
  const day = d.getDate() === 1 ? '1er' : String(d.getDate());
  return `${WEEKDAYS_SHORT[d.getDay()]} ${day} ${MONTHS_SHORT[d.getMonth()]}`;
}

/** "aujourd’hui", "demain", "hier", ou rien si la journée est plus loin. */
export function relativeDay(key: DayKey, today: DayKey): 'aujourd’hui' | 'demain' | 'hier' | null {
  const delta = diffDays(today, key);
  if (delta === 0) return 'aujourd’hui';
  if (delta === 1) return 'demain';
  if (delta === -1) return 'hier';
  return null;
}

/** "Aujourd’hui", "Demain", sinon "Lundi 14 décembre". */
export function dayLabel(key: DayKey, today: DayKey): string {
  return capitalize(relativeDay(key, today) ?? formatDayLong(key));
}

/** Pour finir une phrase : "pour demain", "pour lundi", "pour le lundi 14 décembre". */
export function dayAfterPour(key: DayKey, today: DayKey): string {
  const rel = relativeDay(key, today);
  if (rel) return rel;
  const delta = diffDays(today, key);
  const d = fromDayKey(key);
  if (delta > 1 && delta < 7) return WEEKDAYS[d.getDay()];
  return `le ${formatDayLong(key)}`;
}

/** "Du 7 au 13 décembre", ou "Du 30 nov. au 6 déc." quand la semaine est à cheval sur deux mois. */
export function formatWeekRange(monday: DayKey): string {
  const start = fromDayKey(monday);
  const end = addDays(start, 6);
  const dayNum = (d: Date) => (d.getDate() === 1 ? '1er' : String(d.getDate()));
  if (start.getMonth() === end.getMonth()) {
    return `Du ${dayNum(start)} au ${dayNum(end)} ${MONTHS[end.getMonth()]}`;
  }
  return `Du ${dayNum(start)} ${MONTHS_SHORT[start.getMonth()]} au ${dayNum(end)} ${MONTHS_SHORT[end.getMonth()]}`;
}

/** "25 min", "1 h", "1 h 10" */
export function formatDuration(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest === 0 ? `${h} h` : `${h} h ${pad2(rest)}`;
}

/** "07:42" — pour indiquer l'heure de la dernière mise à jour. */
export function formatClock(ms: number): string {
  const d = new Date(ms);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}
