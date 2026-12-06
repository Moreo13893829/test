import { subjectFamily, type SubjectFamily } from '@/lib/subjects';
import { mix } from './colors';
import { darkPalette, lightPalette } from './tokens';

/**
 * Une couleur par matière, comme les protège-cahiers : bleu pour les maths,
 * rouge pour le français, vert pour la SVT…
 *
 * Chaque couleur est assez foncée pour porter du texte blanc.
 */
export const COVER_COLORS: Record<SubjectFamily, string> = {
  maths: '#2B50D8',
  francais: '#C92A3A',
  histoire: '#96610A',
  svt: '#157A3E',
  physique: '#0A7480',
  anglais: '#7A3FD0',
  langues: '#BD4C0A',
  techno: '#4F5E78',
  eps: '#56750C',
  arts: '#C22C7C',
  musique: '#9D3AB3',
  latin: '#87583A',
  eco: '#0D7068',
  philo: '#1B6FBF',
  vie: '#5B6170',
  extra1: '#3D5AA8',
  extra2: '#8A4B6E',
  extra3: '#2F7D6B',
  extra4: '#7B5EA7',
};

export interface SubjectColors {
  /** Couverture : grand aplat (carte « prochain cours »). */
  cover: string;
  onCover: string;
  /** Onglet : petite barre de couleur à côté du nom de la matière. */
  tab: string;
  /** Fond très léger, pour une pastille ou un en-tête. */
  tint: string;
}

const cache = new Map<string, SubjectColors>();

export function subjectColors(subject: string, scheme: 'light' | 'dark'): SubjectColors {
  const family = subjectFamily(subject);
  const cacheKey = `${family}:${scheme}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  const base = COVER_COLORS[family];
  const colors: SubjectColors =
    scheme === 'light'
      ? { cover: base, onCover: '#FFFFFF', tab: base, tint: mix(base, lightPalette.sheet, 0.88) }
      : {
          cover: mix(base, darkPalette.paper, 0.22),
          onCover: '#FFFFFF',
          tab: mix(base, '#FFFFFF', 0.38),
          tint: mix(base, darkPalette.sheet, 0.74),
        };
  cache.set(cacheKey, colors);
  return colors;
}
