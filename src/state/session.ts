import { create } from 'zustand';
import { DemoSource } from '@/data/demo/DemoSource';
import { DEMO_ACCOUNT } from '@/data/demo/demoData';
import type { LoginSuccess } from '@/data/pronote/link';
import { mapAccount } from '@/data/pronote/mappers';
import { PronoteSource, type LinkState } from '@/data/pronote/PronoteSource';
import { deleteLink, readLink, saveLink, type StoredLink } from '@/data/pronote/secureLink';
import { setSource } from '@/data/source';
import type { AccountInfo } from '@/data/types';
import { PREFIX, readJson, removeKey, writeJson } from '@/lib/storage';
import { resetDemoOptions, useDemoOptions } from './demoOptions';
import { clearAllHomeworkDone, loadHomeworkDone, resetHomeworkDone } from './homeworkDone';
import { clearResourceCache, resetResources } from './resources';

/**
 * Qui est connecté ?
 *  - "loading"   : l'appli démarre et relit ce qu'elle avait enregistré ;
 *  - "signedOut" : personne (écran d'accueil) ;
 *  - "demo"      : mode démo, données fictives ;
 *  - "pronote"   : un vrai compte élève.
 */
export type SessionStatus = 'loading' | 'signedOut' | 'demo' | 'pronote';

interface SessionState {
  status: SessionStatus;
  account: AccountInfo | null;
  /** État de la liaison avec PRONOTE (mode "pronote" seulement). */
  link: LinkState | null;
}

export const useSession = create<SessionState>(() => ({ status: 'loading', account: null, link: null }));

const MODE_KEY = `${PREFIX}mode`;
const ACCOUNT_KEY = `${PREFIX}account`;
/** Empreinte du dernier compte relié : sert à savoir si l'on se reconnecte au même compte. */
const LAST_ACCOUNT_KEY = `${PREFIX}last-account`;

function attachPronote(link: StoredLink, liveSession?: LoginSuccess['session']): PronoteSource {
  const source = new PronoteSource(
    link,
    {
      onLink: saveLink,
      onState: (state) => useSession.setState({ link: state }),
      onAccount: (account) => {
        useSession.setState({ account });
        void writeJson(ACCOUNT_KEY, account);
      },
    },
    liveSession,
  );
  setSource(source);
  return source;
}

/** Au démarrage : retrouve le compte (ou la démo) de la dernière fois. */
export async function restoreSession(): Promise<void> {
  const mode = await readJson<string>(MODE_KEY);

  if (mode === 'demo') {
    await enterDemo();
    return;
  }

  if (mode === 'pronote') {
    const [link, account] = await Promise.all([readLink(), readJson<AccountInfo>(ACCOUNT_KEY)]);
    if (link && account) {
      resetResources('pronote');
      await loadHomeworkDone('pronote');
      const source = attachPronote(link);
      useSession.setState({ status: 'pronote', account, link: 'connecting' });
      // La connexion se fait en arrière-plan : les données enregistrées s'affichent déjà.
      source.connect().catch(() => undefined);
      return;
    }
    // Jeton introuvable (réinstallation, restauration…) : on repart de zéro.
    await signOut();
    return;
  }

  useSession.setState({ status: 'signedOut', account: null, link: null });
}

async function enterDemo(): Promise<void> {
  resetDemoOptions();
  resetResources('demo');
  await loadHomeworkDone('demo');
  setSource(new DemoSource(() => useDemoOptions.getState()));
  useSession.setState({ status: 'demo', account: DEMO_ACCOUNT, link: null });
}

/** Bouton « Essayer la démo ». */
export async function startDemo(): Promise<void> {
  await writeJson(MODE_KEY, 'demo');
  await enterDemo();
}

/** Appelé quand une connexion à PRONOTE vient de réussir. */
export async function completePronoteLogin(result: LoginSuccess): Promise<void> {
  const account = mapAccount(result.session, result.link.url, result.link.username);

  // Si ce n'est pas le même compte que la dernière fois, les anciennes coches ne le concernent pas.
  const lastId = await readJson<string>(LAST_ACCOUNT_KEY);
  if (lastId && lastId !== account.id) await clearAllHomeworkDone();
  await clearResourceCache();

  await saveLink(result.link);
  await writeJson(ACCOUNT_KEY, account);
  await writeJson(LAST_ACCOUNT_KEY, account.id);
  await writeJson(MODE_KEY, 'pronote');

  resetResources('pronote');
  await loadHomeworkDone('pronote');
  attachPronote(result.link, result.session);
  useSession.setState({ status: 'pronote', account, link: 'online' });
}

/**
 * « Se déconnecter » ou « Quitter la démo » : efface tout ce que l'appli a enregistré
 * (jeton, données en mémoire, coches) et revient à l'écran d'accueil.
 */
export async function signOut(): Promise<void> {
  setSource(null);
  await deleteLink();
  await clearResourceCache();
  await clearAllHomeworkDone();
  await Promise.all([removeKey(MODE_KEY), removeKey(ACCOUNT_KEY), removeKey(LAST_ACCOUNT_KEY)]);
  resetResources('none');
  resetDemoOptions();
  useSession.setState({ status: 'signedOut', account: null, link: null });
}

/**
 * La connexion enregistrée n'est plus acceptée par PRONOTE : retour à l'écran d'accueil
 * pour se reconnecter. Le jeton et les données sont effacés ; seules les coches « Fait »
 * (qui ne contiennent aucune information personnelle) sont gardées pour le même compte.
 */
export async function startRelink(): Promise<void> {
  setSource(null);
  await deleteLink();
  await clearResourceCache();
  await Promise.all([removeKey(MODE_KEY), removeKey(ACCOUNT_KEY)]);
  resetResources('none');
  resetHomeworkDone();
  useSession.setState({ status: 'signedOut', account: null, link: null });
}
