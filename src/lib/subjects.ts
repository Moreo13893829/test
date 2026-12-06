import { normalizeText, shortHash } from './hash';

/**
 * PRONOTE écrit souvent les matières en majuscules ("HISTOIRE-GEOGRAPHIE", "ED.PHYSIQUE & SPORT.").
 * Ces fonctions les rendent lisibles et rangent chaque matière dans une « famille »
 * qui décide de sa couleur (comme la couleur d'un protège-cahier).
 */

export type SubjectFamily =
  | 'maths' | 'francais' | 'histoire' | 'svt' | 'physique' | 'anglais' | 'langues'
  | 'techno' | 'eps' | 'arts' | 'musique' | 'latin' | 'eco' | 'philo' | 'vie'
  | 'extra1' | 'extra2' | 'extra3' | 'extra4';

const FAMILY_RULES: [RegExp, SubjectFamily][] = [
  [/\beps\b|ed\.? ?physique|education physique|sport/, 'eps'],
  [/math/, 'maths'],
  [/francais|lettres|litterature/, 'francais'],
  [/hist|geo|\bemc\b|moral|hggsp/, 'histoire'],
  [/\bsvt\b|vie (et|&) (de la )?terre|sciences? (de la )?vie|biolog/, 'svt'],
  [/physique|chimie/, 'physique'],
  [/anglais|english|llce/, 'anglais'],
  [/espagnol|allemand|italien|portugais|arabe|chinois|russe|japonais|\blv[1-3abc]\b/, 'langues'],
  [/techno|numerique|\bnsi\b|\bsnt\b|informatique|ingenieur/, 'techno'],
  [/arts? pla|dessin|arts appliques|cinema|theatre/, 'arts'],
  [/musi|chorale|chant/, 'musique'],
  [/latin|grec|\blca\b/, 'latin'],
  [/\bses\b|econom|droit|gestion|management/, 'eco'],
  [/philo/, 'philo'],
  [/vie de classe|accompagnement|permanence|etude|devoirs faits|orientation|\bcdi\b/, 'vie'],
];

const EXTRA: SubjectFamily[] = ['extra1', 'extra2', 'extra3', 'extra4'];

export function subjectFamily(name: string): SubjectFamily {
  const n = normalizeText(name);
  for (const [pattern, family] of FAMILY_RULES) {
    if (pattern.test(n)) return family;
  }
  // Matière inconnue : toujours la même couleur pour le même nom.
  const index = parseInt(shortHash(n), 36) % EXTRA.length;
  return EXTRA[index];
}

const EXACT_NAMES: [RegExp, string][] = [
  [/^mathematiques$/, 'Mathématiques'],
  [/^francais$/, 'Français'],
  [/^histoire[- .&]*geo(graphie)?\.?$/, 'Histoire-géographie'],
  [/^(svt|sciences? (de la )?vie (et|&) (de la )?terre|sc\.? ?vie (et|&) terre)$/, 'SVT'],
  [/^(physique[- ]chimie|sciences physiques)$/, 'Physique-chimie'],
  [/^(eps|ed\.? ?physique (et|&) sport\.?|education physique et sportive)$/, 'EPS'],
  [/^arts plastiques$/, 'Arts plastiques'],
  [/^(education musicale|ed\.? ?musicale)$/, 'Éducation musicale'],
  [/^technologie$/, 'Technologie'],
  [/^(emc|enseign(ement|\.)? ?moral (et|&) civique)$/, 'EMC'],
  [/^vie de classe$/, 'Vie de classe'],
];

const ACRONYMS = new Set([
  'lv1', 'lv2', 'lv3', 'lva', 'lvb', 'lvc', 'eps', 'svt', 'emc', 'ses', 'nsi', 'snt', 'hggsp', 'hlp',
  'llce', 'llcer', 'amc', 'ap', 'epi', 'cdi', 'dnl', 'tp', 'td', 'ulis', 'segpa', 'pse', 'stmg', 'sti2d',
  'st2s', 'etlv', 'lca',
]);

const ACCENTS: Record<string, string> = {
  francais: 'français', geographie: 'géographie', mathematiques: 'mathématiques',
  education: 'éducation', litterature: 'littérature', numerique: 'numérique',
  ingenieur: 'ingénieur', economiques: 'économiques', economie: 'économie',
  specialite: 'spécialité', theatre: 'théâtre', cinema: 'cinéma', etude: 'étude',
  dirigee: 'dirigée', methodologie: 'méthodologie', societe: 'société', generale: 'générale',
};

export function prettySubjectName(raw: string | undefined | null): string {
  const name = (raw ?? '').replace(/\s+/g, ' ').trim();
  if (!name) return 'Cours';

  const n = normalizeText(name);
  for (const [pattern, pretty] of EXACT_NAMES) {
    if (pattern.test(n)) return pretty;
  }

  // Déjà écrit normalement (pas tout en majuscules) : on n'y touche pas.
  if (/[a-zàâçéèêëîïôûùüœ]/.test(name)) return name;

  const lowered = name
    .toLowerCase()
    .split(/(\s+|-|\/|&|\.)/)
    .map((part) => {
      const key = normalizeText(part);
      if (ACRONYMS.has(key)) return part.toUpperCase();
      return ACCENTS[key] ?? part;
    })
    .join('');
  return lowered.charAt(0).toUpperCase() + lowered.slice(1);
}
