/**
 * L'identité de Mon Carnet : une page de cahier à grands carreaux.
 *
 *  - le papier blanc légèrement bleuté et ses lignes pervenche ;
 *  - l'encre bleue du stylo plume pour ce qu'on peut toucher ;
 *  - le rouge de la marge pour les titres soulignés et les cours annulés ;
 *  - le stylo vert pour ce qui est fait ;
 *  - le surligneur jaune pour ce qui a changé (une salle, le mode démo).
 *
 * En mode sombre, la page devient « encre de nuit » : mêmes repères, fond bleu nuit.
 */

export interface Palette {
  scheme: 'light' | 'dark';
  /** Fond de la page. */
  paper: string;
  /** Surfaces posées sur la page : étiquettes, feuilles, barre d'onglets. */
  sheet: string;
  /** Fond discret : pastilles, boutons secondaires. */
  sheetAlt: string;
  /** Lignes du cahier. */
  rule: string;
  ruleStrong: string;
  /** Texte. */
  ink: string;
  inkSoft: string;
  inkFaint: string;
  /** Encre bleue : actions, sélection. */
  blue: string;
  onBlue: string;
  blueTint: string;
  /** Rouge de la marge. */
  margin: string;
  marginTint: string;
  /** Stylo vert. */
  green: string;
  greenTint: string;
  /** Surligneur. */
  fluo: string;
  onFluo: string;
  /** Voile derrière les feuilles qui montent du bas. */
  backdrop: string;
}

export const lightPalette: Palette = {
  scheme: 'light',
  paper: '#F7F8FD',
  sheet: '#FFFFFF',
  sheetAlt: '#ECEFFA',
  rule: '#D3DBF3',
  ruleStrong: '#B4C0E8',
  ink: '#141B34',
  inkSoft: '#47527A',
  inkFaint: '#626D94',
  blue: '#2443D0',
  onBlue: '#FFFFFF',
  blueTint: '#E3E8FB',
  margin: '#CC2438',
  marginTint: '#FCE6E9',
  green: '#0E7A45',
  greenTint: '#DBF2E5',
  fluo: '#FFE04A',
  onFluo: '#2B2400',
  backdrop: 'rgba(13, 18, 36, 0.45)',
};

export const darkPalette: Palette = {
  scheme: 'dark',
  paper: '#0D1224',
  sheet: '#171D36',
  sheetAlt: '#212A4D',
  rule: '#2A3360',
  ruleStrong: '#3D4A85',
  ink: '#EEF1FB',
  inkSoft: '#B6BEDB',
  inkFaint: '#8C96BA',
  blue: '#A3B5FF',
  onBlue: '#0D1224',
  blueTint: '#242F66',
  margin: '#FF6F7D',
  marginTint: '#471B26',
  green: '#5AD897',
  greenTint: '#143A2A',
  fluo: '#FFE04A',
  onFluo: '#2B2400',
  backdrop: 'rgba(0, 0, 0, 0.6)',
};

/** Largeur de la marge : la colonne des heures, à gauche de la ligne rouge. */
export const MARGIN_WIDTH = 74;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

/** Les grands objets ont de grands arrondis, les petits de petits. */
export const radius = { chip: 8, control: 12, sticker: 16, cover: 26 } as const;
