import {
  AccessDeniedError, AccountDisabledError, AuthenticateError, BadCredentialsError, BusyPageError,
  PageUnavailableError, RateLimitedError, SecurityError, ServerSideError, SessionExpiredError, SuspendedIPError,
} from '@blockshub/pawnote-lts';
import { DataError, toDataErrorKind, type DataErrorKind } from '@/data/types';

/** Ce qui peut empêcher de relier l'appli à un compte, dit de façon utile. */
export type LinkProblem =
  | 'offline'
  | 'credentials'
  | 'bad-pin'
  | 'blocked'
  | 'unavailable'
  | 'denied'
  | 'setup'
  | 'not-student'
  | 'bad-qr'
  | 'bad-url'
  | 'not-pronote'
  | 'unknown';

export class LinkError extends Error {
  constructor(public readonly problem: LinkProblem) {
    super(problem);
    this.name = 'LinkError';
  }
}

export function isSessionExpired(error: unknown): boolean {
  return error instanceof SessionExpiredError;
}

/** PRONOTE a suspendu temporairement notre adresse IP ou limite le nombre de requêtes. */
export function isBlocked(error: unknown): boolean {
  return error instanceof SuspendedIPError || error instanceof RateLimitedError;
}

/** Range une erreur de la bibliothèque dans l'une des familles que l'appli sait afficher. */
export function classifyPronoteError(error: unknown): DataErrorKind {
  if (error instanceof DataError) return error.kind;
  if (
    error instanceof BadCredentialsError ||
    error instanceof SecurityError ||
    error instanceof AccessDeniedError ||
    error instanceof AccountDisabledError
  ) {
    return 'session';
  }
  if (
    error instanceof SuspendedIPError ||
    error instanceof RateLimitedError ||
    error instanceof BusyPageError ||
    error instanceof PageUnavailableError ||
    error instanceof ServerSideError ||
    error instanceof AuthenticateError ||
    error instanceof SessionExpiredError
  ) {
    return 'unavailable';
  }
  return toDataErrorKind(error);
}

export function toDataError(error: unknown): DataError {
  if (error instanceof DataError) return error;
  const message = error instanceof Error ? error.message : String(error);
  return new DataError(classifyPronoteError(error), message);
}

export function linkProblemOf(error: unknown): LinkProblem {
  if (error instanceof LinkError) return error.problem;
  if (error instanceof BadCredentialsError) return 'credentials';
  if (error instanceof SuspendedIPError || error instanceof RateLimitedError) return 'blocked';
  if (error instanceof AccessDeniedError || error instanceof AccountDisabledError) return 'denied';
  if (
    error instanceof BusyPageError ||
    error instanceof PageUnavailableError ||
    error instanceof ServerSideError ||
    error instanceof AuthenticateError
  ) {
    return 'unavailable';
  }
  if (classifyPronoteError(error) === 'offline') return 'offline';
  return 'unknown';
}

/** La façon dont l'élève était en train de se connecter : avec un QR code, ou sur la page officielle. */
export type LinkMethod = 'qr' | 'page';

/** Message affiché à l'élève. Chaque message dit ce qui s'est passé et quoi faire. */
export function linkProblemMessage(problem: LinkProblem, method: LinkMethod = 'qr'): string {
  switch (problem) {
    case 'offline':
      return 'Pas de connexion à Internet, ou le site PRONOTE ne répond pas. Vérifie le Wi-Fi ou les données mobiles, puis réessaie.';
    case 'credentials':
      if (method === 'page') {
        return 'PRONOTE a refusé de relier l’appli à ce compte. Recommence la connexion sur la page officielle. Si le refus se répète, essaie plutôt avec le QR code.';
      }
      return 'PRONOTE a refusé cette connexion. Le QR code a peut-être expiré (il ne reste valable que quelques minutes) ou le code à 4 chiffres ne correspond pas. Génère un nouveau QR code et réessaie.';
    case 'bad-pin':
      return 'PRONOTE a refusé ce code PIN. Vérifie-le et réessaie.';
    case 'blocked':
      return 'PRONOTE bloque temporairement les connexions depuis ton accès Internet, après trop d’essais ratés. Attends quelques minutes avant de réessayer.';
    case 'unavailable':
      return 'Le site PRONOTE de ton établissement est indisponible pour le moment (maintenance ou surcharge). Réessaie plus tard.';
    case 'denied':
      return 'PRONOTE refuse l’accès à ce compte : il est désactivé ou l’Espace Élèves est fermé. Renseigne-toi auprès de ton établissement.';
    case 'setup':
      return 'PRONOTE te demande d’abord de sécuriser ton compte (nouveau mot de passe ou choix d’un code PIN). Fais-le sur le site PRONOTE depuis un navigateur, puis reviens ici.';
    case 'not-student':
      return 'Ce QR code ne vient pas d’un compte élève. Mon Carnet fonctionne avec l’Espace Élèves de PRONOTE.';
    case 'bad-qr':
      return 'Ce QR code n’est pas un QR code de connexion PRONOTE. Dans PRONOTE, sur un ordinateur, utilise le bouton QR code en haut de la page.';
    case 'bad-url':
      return 'Cette adresse n’est pas valide. Elle ressemble à https://0123456a.index-education.net/pronote/';
    case 'not-pronote':
      return 'Aucun PRONOTE trouvé à cette adresse. Copie l’adresse depuis la page PRONOTE de ton établissement.';
    default:
      return 'La connexion n’a pas abouti. Réessaie dans un instant.';
  }
}
