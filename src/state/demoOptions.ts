import { create } from 'zustand';
import type { DemoOptions } from '@/data/demo/DemoSource';
import { setSimulatedNow } from '@/lib/clock';
import { addDays, fromDayKey, mondayOf, toDayKey } from '@/lib/dates';
import { invalidateAll, refreshVisible } from './resources';

/**
 * Réglages de test du mode démo (écran « Compte »).
 * Ils ne sont pas enregistrés : ils reviennent à zéro quand on ferme l'appli.
 */

/** Moments que la démo sait simuler, pour voir l'onglet « Aujourd'hui » dans chaque situation. */
export const DEMO_MOMENTS = [
  { id: 'monday-morning', label: 'Lundi, 7h35', hint: 'avant le premier cours', weekday: 1, hour: 7, minute: 35 },
  { id: 'monday-class', label: 'Lundi, 8h20', hint: 'pendant un cours, changement de salle ensuite', weekday: 1, hour: 8, minute: 20 },
  { id: 'tuesday-cancelled', label: 'Mardi, 15h25', hint: 'le dernier cours est annulé', weekday: 2, hour: 15, minute: 25 },
  { id: 'wednesday-done', label: 'Mercredi, 14h00', hint: 'journée terminée', weekday: 3, hour: 14, minute: 0 },
  { id: 'saturday', label: 'Samedi, 10h00', hint: 'journée sans cours', weekday: 6, hour: 10, minute: 0 },
] as const;

export type DemoMomentId = (typeof DEMO_MOMENTS)[number]['id'];

interface DemoState extends DemoOptions {
  /** Moment simulé, ou null pour l'heure réelle. */
  moment: DemoMomentId | null;
}

const INITIAL: DemoState = { offline: false, noHomeworkTomorrow: false, moment: null };

export const useDemoOptions = create<DemoState>(() => ({ ...INITIAL }));

/** Coupe ou rétablit le « réseau » de la démo, puis relance les mises à jour pour voir l'effet. */
export function setDemoOffline(offline: boolean): void {
  useDemoOptions.setState({ offline });
  void refreshVisible(true);
}

export async function setDemoNoHomeworkTomorrow(value: boolean): Promise<void> {
  useDemoOptions.setState({ noHomeworkTomorrow: value });
  await invalidateAll();
  void refreshVisible(true);
}

/** Fait comme si l'on était à un autre moment de la semaine en cours. */
export async function setDemoMoment(id: DemoMomentId | null): Promise<void> {
  const moment = DEMO_MOMENTS.find((m) => m.id === id);
  if (!moment) {
    setSimulatedNow(null);
  } else {
    const monday = fromDayKey(mondayOf(toDayKey(Date.now())));
    const target = addDays(monday, moment.weekday - 1);
    target.setHours(moment.hour, moment.minute, 0, 0);
    setSimulatedNow(target.getTime());
  }
  useDemoOptions.setState({ moment: moment ? moment.id : null });
  await invalidateAll();
  void refreshVisible(true);
}

/** Retour aux réglages normaux (sortie de la démo). */
export function resetDemoOptions(): void {
  setSimulatedNow(null);
  useDemoOptions.setState({ ...INITIAL });
}
