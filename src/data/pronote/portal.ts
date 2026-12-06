import { instance } from '@blockshub/pawnote-lts';
import { DataError } from '@/data/types';
import { LinkError } from './errors';
import type { Fetcher } from './fetcher';
import { normalizePortalUrl } from './parse';

export interface PortalInfo {
  /** Adresse nettoyée du portail. */
  url: string;
  school: string;
  /** L'établissement fait passer la connexion par un ENT (EduConnect, ENT régional…). */
  usesEnt: boolean;
  entHost?: string;
  hasStudentSpace: boolean;
}

/**
 * Vérifie qu'une adresse est bien un PRONOTE et lit ses informations publiques
 * (nom de l'établissement, présence d'un ENT). Aucun identifiant n'est envoyé.
 */
export async function readPortal(input: string, fetcher: Fetcher): Promise<PortalInfo> {
  const url = normalizePortalUrl(input);
  let info: Awaited<ReturnType<typeof instance>>;
  try {
    info = await instance(url, fetcher);
  } catch (e) {
    if (e instanceof DataError) throw e;
    throw new LinkError('not-pronote');
  }

  let entHost: string | undefined;
  if (info.casURL) {
    try {
      entHost = new URL(info.casURL).host;
    } catch {
      entHost = undefined;
    }
  }
  return {
    url,
    school: info.name ?? '',
    usesEnt: !!info.casURL,
    entHost,
    hasStudentSpace: (info.accounts ?? []).some((a) => /eleve/i.test(a.path ?? '')),
  };
}
