import { cleanURL } from '@blockshub/pawnote-lts';
import { LinkError } from './errors';

/** Contenu d'un QR code de connexion PRONOTE. */
export interface QrPayload {
  url: string;
  login: string;
  jeton: string;
}

/**
 * Lit le texte d'un QR code PRONOTE. Il contient l'adresse de l'établissement et des
 * informations chiffrées, que seul le code à 4 chiffres permet de déverrouiller.
 */
export function parseQrCode(text: string): QrPayload {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new LinkError('bad-qr');
  }
  if (!data || typeof data !== 'object') throw new LinkError('bad-qr');
  const { url, login, jeton } = data as Record<string, unknown>;
  if (typeof url !== 'string' || typeof login !== 'string' || typeof jeton !== 'string') {
    throw new LinkError('bad-qr');
  }
  if (!/^https:\/\//i.test(url)) throw new LinkError('bad-qr');

  const page = url.split('?')[0].split('/').pop() ?? '';
  if (!/^mobile\.[a-z]+\.html$/i.test(page)) throw new LinkError('bad-qr');
  if (page.toLowerCase() !== 'mobile.eleve.html') throw new LinkError('not-student');

  return { url, login, jeton };
}

/**
 * Nettoie l'adresse tapée par l'élève :
 * "0123456a.index-education.net/pronote/eleve.html?login=true"
 *   → "https://0123456a.index-education.net/pronote"
 */
export function normalizePortalUrl(input: string): string {
  let text = input.trim();
  if (!text) throw new LinkError('bad-url');
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(text)) text = `https://${text}`;
  if (!/^https:\/\//i.test(text)) throw new LinkError('bad-url');
  try {
    const parsed = new URL(text);
    if (!parsed.hostname.includes('.')) throw new LinkError('bad-url');
    return cleanURL(text);
  } catch {
    throw new LinkError('bad-url');
  }
}
