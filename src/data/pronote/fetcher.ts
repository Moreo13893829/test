import type { createSessionHandle } from '@blockshub/pawnote-lts';
import { DataError } from '@/data/types';

/** Le type de fonction réseau attendu par la bibliothèque PRONOTE. */
export type Fetcher = NonNullable<Parameters<typeof createSessionHandle>[0]>;

/**
 * Sur Android, une requête peut rester sans réponse indéfiniment.
 * Comme la bibliothèque envoie ses requêtes l'une après l'autre, une seule requête
 * bloquée gèlerait toute la session : on abandonne donc au bout de 30 secondes.
 */
const TIMEOUT_MS = 30_000;

/** PRONOTE vérifie que la requête vient bien de son application mobile. */
const USER_AGENT =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 PRONOTE Mobile APP Version/2.0.11';

export const pronoteFetcher: Fetcher = async (request) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const headers: Record<string, string> = {};
    const given = request.headers;
    if (given) {
      if (typeof (given as Headers).forEach === 'function') {
        (given as Headers).forEach((value, key) => {
          headers[key] = value;
        });
      } else {
        Object.assign(headers, given as Record<string, string>);
      }
    }
    headers['User-Agent'] = USER_AGENT;

    const method = request.method ?? 'GET';
    const response = await fetch(request.url.href, {
      method,
      headers,
      body: method === 'GET' ? undefined : request.content,
      redirect: request.redirect ?? 'follow',
      signal: controller.signal,
    });
    const content = await response.text();

    return { status: response.status, content, headers: response.headers };
  } catch (error) {
    // Pas de réseau, serveur injoignable ou délai dépassé.
    throw new DataError('offline', error instanceof Error ? error.message : 'Réseau indisponible');
  } finally {
    clearTimeout(timer);
  }
};
