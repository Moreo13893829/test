import { Redirect } from 'expo-router';

/** Adresse inconnue : retour au point de départ (accueil ou onglet « Aujourd'hui »). */
export default function NotFound() {
  return <Redirect href="/" />;
}
