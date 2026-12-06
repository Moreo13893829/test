import { getRandomValues } from 'expo-crypto';

/**
 * Préparation de l'environnement, chargée avant tout le reste (voir index.js).
 *
 * La bibliothèque PRONOTE chiffre ses échanges et a besoin de nombres aléatoires
 * de bonne qualité. Si le téléphone n'en fournit pas directement à JavaScript,
 * on branche le générateur sécurisé du système (via expo-crypto).
 */
type RandomSource = { getRandomValues?: typeof getRandomValues };
const scope = globalThis as unknown as { crypto?: RandomSource };

if (typeof scope.crypto !== 'object' || scope.crypto === null) {
  scope.crypto = {};
}
if (typeof scope.crypto.getRandomValues !== 'function') {
  scope.crypto.getRandomValues = getRandomValues;
}
