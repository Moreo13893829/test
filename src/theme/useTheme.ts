import { useColorScheme } from 'react-native';
import { subjectColors, type SubjectColors } from './subjectColors';
import { darkPalette, lightPalette, type Palette } from './tokens';

/** Les couleurs de l'appli. Elles suivent le réglage clair / sombre du téléphone. */
export function useTheme(): Palette {
  return useColorScheme() === 'dark' ? darkPalette : lightPalette;
}

/** Les couleurs d'une matière, dans le mode clair ou sombre en cours. */
export function useSubjectColors(subject: string): SubjectColors {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  return subjectColors(subject, scheme);
}
