/**
 * L'horloge de l'appli.
 *
 * Normalement c'est l'heure réelle. Le mode démo peut la décaler (« lundi 7h35 »,
 * « samedi »…) pour montrer comment l'onglet « Aujourd'hui » réagit à différents moments.
 * En dehors de la démo, le décalage est toujours nul.
 */

let offsetMs = 0;
const listeners = new Set<() => void>();

export function nowMs(): number {
  return Date.now() + offsetMs;
}

/** Fait comme s'il était `target` (en millisecondes). `null` = retour à l'heure réelle. */
export function setSimulatedNow(target: number | null): void {
  offsetMs = target === null ? 0 : target - Date.now();
  listeners.forEach((listener) => listener());
}

export function isClockSimulated(): boolean {
  return offsetMs !== 0;
}

export function subscribeClock(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
