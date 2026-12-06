import { AtkinsonHyperlegibleNext_400Regular } from '@expo-google-fonts/atkinson-hyperlegible-next/400Regular';
import { AtkinsonHyperlegibleNext_500Medium } from '@expo-google-fonts/atkinson-hyperlegible-next/500Medium';
import { AtkinsonHyperlegibleNext_600SemiBold } from '@expo-google-fonts/atkinson-hyperlegible-next/600SemiBold';
import { AtkinsonHyperlegibleNext_700Bold } from '@expo-google-fonts/atkinson-hyperlegible-next/700Bold';
import { BricolageGrotesque_700Bold } from '@expo-google-fonts/bricolage-grotesque/700Bold';
import { BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque/800ExtraBold';
import type { TextStyle } from 'react-native';

/**
 * Deux polices, deux rôles :
 *  - Bricolage Grotesque pour les titres (la « voix » de l'appli) ;
 *  - Atkinson Hyperlegible Next pour tout le reste. Elle a été dessinée pour qu'on ne
 *    confonde jamais 0 et O, 1 et l, 8 et B : exactement ce qu'il faut pour lire une
 *    salle « B08 » ou une heure d'un coup d'œil.
 */
export const fontFiles = {
  BricolageGrotesque_700Bold,
  BricolageGrotesque_800ExtraBold,
  AtkinsonHyperlegibleNext_400Regular,
  AtkinsonHyperlegibleNext_500Medium,
  AtkinsonHyperlegibleNext_600SemiBold,
  AtkinsonHyperlegibleNext_700Bold,
};

export const fonts = {
  display: 'BricolageGrotesque_800ExtraBold',
  displayBold: 'BricolageGrotesque_700Bold',
  regular: 'AtkinsonHyperlegibleNext_400Regular',
  medium: 'AtkinsonHyperlegibleNext_500Medium',
  semibold: 'AtkinsonHyperlegibleNext_600SemiBold',
  bold: 'AtkinsonHyperlegibleNext_700Bold',
} as const;

/** Échelle de texte. Les tailles suivent le réglage « taille de police » du téléphone. */
export const type = {
  /** Titre d'écran, souligné en rouge. */
  title: { fontFamily: fonts.display, fontSize: 30, lineHeight: 36, letterSpacing: -0.3 },
  /** Matière du prochain cours. */
  hero: { fontFamily: fonts.display, fontSize: 31, lineHeight: 36, letterSpacing: -0.3 },
  /** Heure et salle du prochain cours. */
  heroData: { fontFamily: fonts.bold, fontSize: 34, lineHeight: 40 },
  /** Titre de section. */
  section: { fontFamily: fonts.displayBold, fontSize: 19, lineHeight: 25 },
  /** Heure de début dans la marge. */
  time: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 23 },
  /** Nom d'une matière dans une liste. */
  subject: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 23 },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 23 },
  bodyStrong: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 23 },
  small: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20 },
  smallStrong: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18 },
  button: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 22 },
} satisfies Record<string, TextStyle>;
