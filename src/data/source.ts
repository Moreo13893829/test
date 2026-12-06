import { DataError, type DataSource } from './types';

/**
 * Le fournisseur de données en cours : la démo, ou la vraie connexion PRONOTE.
 * Les écrans passent toujours par ici et ne font pas la différence.
 */
let current: DataSource | null = null;

export function setSource(source: DataSource | null): void {
  current = source;
}

export function getSource(): DataSource {
  if (!current) throw new DataError('session', 'Aucun compte connecté');
  return current;
}
