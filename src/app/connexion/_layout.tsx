import { Stack } from 'expo-router';
import { useTheme } from '@/theme/useTheme';

/** Les écrans de connexion à PRONOTE s'empilent les uns sur les autres (retour possible à chaque étape). */
export default function ConnexionLayout() {
  const p = useTheme();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: p.paper } }} />;
}
