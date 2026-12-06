import { create } from 'zustand';
import { nowMs } from '@/lib/clock';
import { toDayKey } from '@/lib/dates';
import { DoneRegistry, type DoneMap } from '@/lib/homework';
import { PREFIX, phoneStorage, removeByPrefix } from '@/lib/storage';

/**
 * Les coches « Fait » des devoirs.
 * Elles restent sur ce téléphone (rien n'est envoyé à PRONOTE) et sont
 * enregistrées à chaque changement, pour les retrouver à la prochaine ouverture.
 */

interface DoneState {
  done: DoneMap;
}

export const useHomeworkDone = create<DoneState>(() => ({ done: {} }));

let registry: DoneRegistry | null = null;

/** Relit les coches du compte en cours ("demo" ou "pronote"). */
export async function loadHomeworkDone(account: 'demo' | 'pronote'): Promise<void> {
  registry = new DoneRegistry(phoneStorage, `${PREFIX}done:${account}`);
  const done = await registry.load(toDayKey(nowMs()));
  useHomeworkDone.setState({ done });
}

/** Coche ou décoche un devoir. L'écran change tout de suite, l'enregistrement suit. */
export function setHomeworkDone(id: string, value: boolean): void {
  useHomeworkDone.setState((state) => ({ done: { ...state.done, [id]: value } }));
  void registry?.set(id, value);
}

/** Oublie les coches affichées (changement de compte). */
export function resetHomeworkDone(): void {
  registry = null;
  useHomeworkDone.setState({ done: {} });
}

/** Efface toutes les coches enregistrées sur le téléphone. */
export async function clearAllHomeworkDone(): Promise<void> {
  resetHomeworkDone();
  await removeByPrefix(`${PREFIX}done:`);
}
