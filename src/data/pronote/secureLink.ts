import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/**
 * Ce que l'appli garde pour se reconnecter toute seule.
 *
 * Il n'y a NI mot de passe NI identifiant ENT ici : seulement un « jeton » que PRONOTE
 * fournit à l'application mobile, valable pour ce téléphone uniquement, et remplacé
 * à chaque connexion.
 *
 * Il est rangé dans le stockage sécurisé du téléphone (Keystore sur Android,
 * Trousseau sur iOS), jamais dans le stockage ordinaire.
 */
export interface StoredLink {
  url: string;
  username: string;
  token: string;
  kind: number;
  deviceUUID: string;
  navigatorIdentifier?: string;
}

const KEY = 'moncarnet.pronote.link';

const OPTIONS: SecureStore.SecureStoreOptions = {
  // iOS : lisible après le premier déverrouillage, et jamais copié vers un autre appareil.
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

// Le navigateur web n'a pas de stockage sécurisé : on ne garde rien après fermeture.
// (La version web ne sert qu'à essayer la démo.)
let memoryOnly: string | null = null;
const isWeb = Platform.OS === 'web';

export async function saveLink(link: StoredLink): Promise<void> {
  const value = JSON.stringify(link);
  if (isWeb) {
    memoryOnly = value;
    return;
  }
  await SecureStore.setItemAsync(KEY, value, OPTIONS);
}

export async function readLink(): Promise<StoredLink | null> {
  try {
    const raw = isWeb ? memoryOnly : await SecureStore.getItemAsync(KEY, OPTIONS);
    if (!raw) return null;
    const link = JSON.parse(raw) as StoredLink;
    return link.url && link.username && link.token && link.deviceUUID ? link : null;
  } catch {
    return null;
  }
}

export async function deleteLink(): Promise<void> {
  memoryOnly = null;
  if (isWeb) return;
  try {
    await SecureStore.deleteItemAsync(KEY, OPTIONS);
  } catch {
    // déjà absent
  }
}
