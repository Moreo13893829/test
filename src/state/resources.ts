import { useCallback, useEffect, useRef } from 'react';
import { create } from 'zustand';
import { toDataErrorKind, type DataErrorKind } from '@/data/types';
import { PREFIX, readJson, removeByPrefix, writeJson } from '@/lib/storage';

/**
 * Chargement des données avec mémoire.
 *
 * Chaque donnée (une semaine d'emploi du temps, les devoirs, les notes d'une période…)
 * a une clé. Pour chaque clé :
 *  1. on affiche tout de suite la dernière version enregistrée sur le téléphone ;
 *  2. on demande la version à jour ;
 *  3. si la mise à jour échoue (pas de réseau), on garde l'ancienne version à l'écran
 *     et on le signale.
 */

export interface ResourceEntry<T = unknown> {
  data?: T;
  /** Heure de la dernière mise à jour réussie. */
  fetchedAt?: number;
  loading: boolean;
  error?: DataErrorKind;
}

interface ResourcesState {
  entries: Record<string, ResourceEntry>;
  /** La dernière tentative de mise à jour a échoué faute de réseau. */
  offline: boolean;
}

export const useResources = create<ResourcesState>(() => ({ entries: {}, offline: false }));

let namespace = 'none';
/** Change à chaque connexion / déconnexion : les réponses en retard d'un ancien compte sont ignorées. */
let epoch = 0;
const inflight = new Map<string, Promise<void>>();
const hydrating = new Map<string, Promise<void>>();
const mounted = new Map<string, { loader: () => Promise<unknown>; maxAge: number; users: number }>();

const diskKey = (key: string) => `${PREFIX}cache:${namespace}:${key}`;

function patch(key: string, partial: Partial<ResourceEntry>): void {
  useResources.setState((state) => {
    const previous: ResourceEntry = state.entries[key] ?? { loading: false };
    return { entries: { ...state.entries, [key]: { ...previous, ...partial } } };
  });
}

/** À appeler quand on change de compte (démo, PRONOTE, déconnexion). */
export function resetResources(nextNamespace: string): void {
  namespace = nextNamespace;
  epoch += 1;
  inflight.clear();
  hydrating.clear();
  useResources.setState({ entries: {}, offline: false });
}

/** Efface toutes les données mises en mémoire sur le téléphone. */
export async function clearResourceCache(): Promise<void> {
  await removeByPrefix(`${PREFIX}cache:`);
}

async function hydrate(key: string): Promise<void> {
  if (useResources.getState().entries[key]) return;
  let task = hydrating.get(key);
  if (!task) {
    const startedAt = epoch;
    task = (async () => {
      const saved = await readJson<{ data: unknown; fetchedAt: number }>(diskKey(key));
      if (startedAt !== epoch) return;
      if (saved && !useResources.getState().entries[key]) {
        patch(key, { data: saved.data, fetchedAt: saved.fetchedAt });
      }
    })().finally(() => {
      if (hydrating.get(key) === task) hydrating.delete(key);
    });
    hydrating.set(key, task);
  }
  await task;
}

export async function loadResource(
  key: string,
  loader: () => Promise<unknown>,
  options: { maxAge: number; force?: boolean },
): Promise<void> {
  await hydrate(key);

  const entry = useResources.getState().entries[key];
  const fresh =
    entry?.fetchedAt !== undefined && !entry.error && Date.now() - entry.fetchedAt < options.maxAge;
  if (fresh && !options.force) return;

  const running = inflight.get(key);
  if (running) return running;

  const startedAt = epoch;
  const task = (async () => {
    patch(key, { loading: true });
    try {
      const data = await loader();
      if (startedAt !== epoch) return;
      const fetchedAt = Date.now();
      patch(key, { data, fetchedAt, loading: false, error: undefined });
      useResources.setState({ offline: false });
      void writeJson(diskKey(key), { data, fetchedAt });
    } catch (error) {
      if (startedAt !== epoch) return;
      const kind = toDataErrorKind(error);
      patch(key, { loading: false, error: kind });
      if (kind === 'offline') useResources.setState({ offline: true });
    }
  })().finally(() => {
    if (inflight.get(key) === task) inflight.delete(key);
  });
  inflight.set(key, task);
  return task;
}

/**
 * Marque toutes les données comme périmées (elles restent affichées en attendant)
 * et oublie les copies enregistrées. Sert quand un réglage de la démo change.
 */
export async function invalidateAll(): Promise<void> {
  useResources.setState((state) => {
    const entries: Record<string, ResourceEntry> = {};
    for (const [key, entry] of Object.entries(state.entries)) entries[key] = { ...entry, fetchedAt: 0 };
    return { entries };
  });
  await clearResourceCache();
}

/** Relance la mise à jour de tout ce qui est affiché en ce moment. */
export function refreshVisible(force = false): Promise<void> {
  const tasks: Promise<void>[] = [];
  for (const [key, registration] of mounted) {
    tasks.push(loadResource(key, registration.loader, { maxAge: registration.maxAge, force }));
  }
  return Promise.all(tasks).then(() => undefined);
}

export interface ResourceView<T> {
  data: T | undefined;
  /** Rien à afficher encore : premier chargement en cours. */
  pending: boolean;
  /** Une mise à jour est en cours (des données sont peut-être déjà affichées). */
  loading: boolean;
  error: DataErrorKind | undefined;
  fetchedAt: number | undefined;
  /** Force une mise à jour. */
  reload: () => Promise<void>;
}

/**
 * Branche un écran sur une donnée. `key` à null = rien à charger pour l'instant.
 */
export function useResource<T>(key: string | null, loader: () => Promise<T>, maxAge: number): ResourceView<T> {
  const entry = useResources((state) => (key ? state.entries[key] : undefined)) as ResourceEntry<T> | undefined;

  const loaderRef = useRef(loader);
  useEffect(() => {
    loaderRef.current = loader;
  });

  useEffect(() => {
    if (!key) return;
    const run = () => loaderRef.current();
    const existing = mounted.get(key);
    if (existing) {
      existing.users += 1;
      existing.loader = run;
    } else {
      mounted.set(key, { loader: run, maxAge, users: 1 });
    }
    void loadResource(key, run, { maxAge });
    return () => {
      const registration = mounted.get(key);
      if (registration && (registration.users -= 1) <= 0) mounted.delete(key);
    };
  }, [key, maxAge]);

  const reload = useCallback(
    () => (key ? loadResource(key, () => loaderRef.current(), { maxAge, force: true }) : Promise.resolve()),
    [key, maxAge],
  );

  return {
    data: entry?.data,
    pending: key !== null && (!entry || (entry.data === undefined && !entry.error)),
    loading: !!entry?.loading,
    error: entry?.error,
    fetchedAt: entry?.fetchedAt,
    reload,
  };
}
