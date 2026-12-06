import AsyncStorage from '@react-native-async-storage/async-storage';
import type { KeyValueStore } from './homework';

/**
 * Stockage ordinaire du téléphone (non chiffré) : cache des données et coches « Fait ».
 * Le jeton de connexion, lui, va dans le stockage sécurisé (voir secureLink.ts).
 */

export const PREFIX = 'moncarnet:';

/**
 * Si le stockage est plein ou indisponible, l'appli continue : la lecture renvoie « rien »
 * et l'écriture est ignorée (le choix reste valable jusqu'à la fermeture de l'appli).
 */
export const phoneStorage: KeyValueStore = {
  getItem: async (key) => {
    try {
      return await AsyncStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem: async (key, value) => {
    try {
      await AsyncStorage.setItem(key, value);
    } catch {
      // voir le commentaire ci-dessus
    }
  },
  removeItem: async (key) => {
    try {
      await AsyncStorage.removeItem(key);
    } catch {
      // voir le commentaire ci-dessus
    }
  },
};

export async function readJson<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export async function writeJson(key: string, value: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Stockage plein ou indisponible : l'appli continue, simplement sans cache.
  }
}

export async function removeKey(key: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(key);
  } catch {
    // rien à faire
  }
}

/** Efface toutes les clés qui commencent par ce préfixe. */
export async function removeByPrefix(prefix: string): Promise<void> {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const mine = keys.filter((k) => k.startsWith(prefix));
    if (mine.length) await AsyncStorage.multiRemove(mine);
  } catch {
    // rien à faire
  }
}
