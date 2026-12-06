import {
  AccountKind, DoubleAuthMode, SecurityError, createSessionHandle, finishLoginManually,
  loginQrCode, loginToken, securitySave, securitySource,
  type RefreshInformation, type SessionHandle,
} from '@blockshub/pawnote-lts';
import * as Device from 'expo-device';
import { DataError } from '@/data/types';
import { LinkError, linkProblemOf } from './errors';
import { pronoteFetcher } from './fetcher';
import { parseQrCode } from './parse';
import { readPortal, type PortalInfo } from './portal';
import type { StoredLink } from './secureLink';

export type { PortalInfo };

/**
 * Les façons de relier l'appli à un compte élève PRONOTE.
 *
 *  1. QR code : généré dans PRONOTE (bouton QR code), avec un code à 4 chiffres.
 *  2. Page de connexion : l'élève se connecte sur la page officielle (ENT ou PRONOTE),
 *     qui remet ensuite un jeton à l'appli.
 *  3. Jeton enregistré : à chaque ouverture, sans rien retaper.
 *
 * Dans tous les cas, l'appli ne voit jamais le mot de passe.
 */

export interface LoginSuccess {
  type: 'success';
  session: SessionHandle;
  link: StoredLink;
}

/** PRONOTE demande le code PIN de sécurité du compte avant de continuer. */
export interface PinRequired {
  type: 'pin';
  pending: { session: SessionHandle; error: SecurityError; deviceUUID: string };
}

export type LoginResult = LoginSuccess | PinRequired;

/** Nom sous lequel ce téléphone apparaît dans la liste des appareils du compte PRONOTE (30 caractères max). */
function deviceLabel(): string {
  const model = Device.modelName?.trim();
  const label = model ? `Mon Carnet (${model})` : 'Mon Carnet';
  return label.length <= 30 ? label : 'Mon Carnet';
}

function success(session: SessionHandle, refresh: RefreshInformation, deviceUUID: string): LoginSuccess {
  if (!refresh.token) throw new LinkError('unknown');
  return {
    type: 'success',
    session,
    link: {
      url: refresh.url,
      username: refresh.username,
      token: refresh.token,
      kind: refresh.kind,
      deviceUUID,
      navigatorIdentifier: refresh.navigatorIdentifier,
    },
  };
}

/**
 * Étape de sécurité de PRONOTE (« double authentification ») :
 * enregistrer ce téléphone comme appareil connu, et parfois saisir le code PIN du compte.
 */
async function settleSecurity(
  session: SessionHandle,
  error: SecurityError,
  deviceUUID: string,
  pin?: string,
): Promise<LoginResult> {
  const handle = error.handle;

  // L'élève doit d'abord choisir son mot de passe ou sa sécurité sur le site PRONOTE.
  if (handle.shouldCustomPassword || handle.shouldCustomDoubleAuth) throw new LinkError('setup');

  if (handle.shouldEnterPIN && !pin) {
    return { type: 'pin', pending: { session, error, deviceUUID } };
  }

  if (handle.shouldEnterPIN || handle.shouldEnterSource) {
    const name = deviceLabel();
    try {
      await securitySource(session, name);
      await securitySave(
        session,
        handle,
        handle.shouldEnterPIN
          ? { pin, deviceName: name }
          : { mode: DoubleAuthMode.MGDA_NotificationSeulement, deviceName: name },
      );
    } catch (e) {
      if (e instanceof DataError) throw e;
      throw new LinkError(handle.shouldEnterPIN ? 'bad-pin' : linkProblemOf(e));
    }
  }

  const context = handle.context;
  const refresh = await finishLoginManually(
    session,
    context.authentication,
    context.identity,
    context.initialUsername,
  );
  return success(session, refresh, deviceUUID);
}

/** Connexion avec le QR code de PRONOTE et son code à 4 chiffres. */
export async function loginWithQrCode(qrText: string, code: string, deviceUUID: string): Promise<LoginResult> {
  const qr = parseQrCode(qrText);
  const session = createSessionHandle(pronoteFetcher);
  try {
    const refresh = await loginQrCode(session, { qr, pin: code, deviceUUID });
    return success(session, refresh, deviceUUID);
  } catch (e) {
    if (e instanceof SecurityError) return settleSecurity(session, e, deviceUUID);
    throw e;
  }
}

/**
 * Connexion avec le jeton remis par la page de connexion officielle
 * (après que l'élève s'est identifié sur son ENT ou sur PRONOTE).
 */
export async function loginWithPageToken(
  url: string,
  login: string,
  token: string,
  deviceUUID: string,
): Promise<LoginResult> {
  const session = createSessionHandle(pronoteFetcher);
  try {
    const refresh = await loginToken(session, {
      url,
      kind: AccountKind.STUDENT,
      username: login,
      token,
      deviceUUID,
    });
    return success(session, refresh, deviceUUID);
  } catch (e) {
    if (e instanceof SecurityError) return settleSecurity(session, e, deviceUUID);
    throw e;
  }
}

/** Suite de la connexion, une fois le code PIN saisi. */
export async function finishWithPin(pending: PinRequired['pending'], pin: string): Promise<LoginSuccess> {
  const result = await settleSecurity(pending.session, pending.error, pending.deviceUUID, pin);
  if (result.type !== 'success') throw new LinkError('bad-pin');
  return result;
}

/**
 * Reconnexion automatique avec le jeton enregistré.
 * PRONOTE renvoie un nouveau jeton à chaque fois : l'ancien ne fonctionne plus.
 */
export async function loginWithStoredLink(link: StoredLink): Promise<LoginSuccess> {
  const session = createSessionHandle(pronoteFetcher);
  const refresh = await loginToken(session, {
    url: link.url,
    kind: link.kind as (typeof AccountKind)[keyof typeof AccountKind],
    username: link.username,
    token: link.token,
    deviceUUID: link.deviceUUID,
    navigatorIdentifier: link.navigatorIdentifier,
  });
  return success(session, refresh, link.deviceUUID);
}

/** Vérifie qu'une adresse est bien un PRONOTE et lit ses informations publiques. */
export function checkPortal(input: string): Promise<PortalInfo> {
  return readPortal(input, pronoteFetcher);
}
