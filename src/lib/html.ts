/**
 * PRONOTE envoie les consignes des devoirs en HTML (<div>, <br>, &nbsp;…).
 * On les transforme en texte simple, lisible dans une appli mobile.
 */

const NAMED_ENTITIES: Record<string, string> = {
  nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'",
  eacute: 'é', egrave: 'è', ecirc: 'ê', euml: 'ë', agrave: 'à', acirc: 'â',
  ccedil: 'ç', ugrave: 'ù', ucirc: 'û', uuml: 'ü', icirc: 'î', iuml: 'ï',
  ocirc: 'ô', ouml: 'ö', oelig: 'œ', aelig: 'æ',
  Eacute: 'É', Egrave: 'È', Ecirc: 'Ê', Agrave: 'À', Acirc: 'Â', Ccedil: 'Ç', Ocirc: 'Ô', OElig: 'Œ',
  laquo: '«', raquo: '»', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”',
  hellip: '…', ndash: '–', mdash: '—', euro: '€', deg: '°', times: '×', divide: '÷',
  sup2: '²', sup3: '³', frac12: '½', middot: '·', bull: '•',
};

function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z0-9]+);/gi, (whole, body: string) => {
    if (body[0] === '#') {
      const code = body[1] === 'x' || body[1] === 'X' ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      if (!Number.isFinite(code) || code <= 0 || code > 0x10ffff) return whole;
      try {
        return String.fromCodePoint(code);
      } catch {
        return whole;
      }
    }
    return NAMED_ENTITIES[body] ?? whole;
  });
}

export function htmlToText(html: string | null | undefined): string {
  if (!html) return '';
  let text = String(html);

  // Ce qui ne s'affiche pas.
  text = text.replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, '');
  text = text.replace(/<!--[\s\S]*?-->/g, '');

  // Les retours à la ligne du code HTML ne comptent pas.
  text = text.replace(/[\r\n\t]+/g, ' ');

  // Listes : une puce par élément.
  text = text.replace(/<li[^>]*>/gi, '\n• ');

  // Sauts de ligne.
  text = text.replace(/<br\s*\/?>/gi, '\n');
  text = text.replace(/<\/(p|div|ul|ol|h[1-6]|tr|table|blockquote)>/gi, '\n');
  text = text.replace(/<(p|div|ul|ol|h[1-6]|tr|table|blockquote)[^>]*>/gi, '\n');
  text = text.replace(/<\/t[dh]>/gi, ' ');

  // Toutes les autres balises disparaissent.
  text = text.replace(/<[^>]+>/g, '');

  text = decodeEntities(text);

  // Nettoyage des espaces.
  text = text.replace(/ /g, ' ');
  text = text.replace(/[ ]{2,}/g, ' ');
  text = text
    .split('\n')
    .map((line) => line.trim())
    .join('\n');
  text = text.replace(/\n{3,}/g, '\n\n');
  return text.trim();
}

/** Première ligne utile d'un texte, pour un aperçu. */
export function firstLine(text: string): string {
  const line = text.split('\n').find((l) => l.trim().length > 0);
  return line ? line.trim() : '';
}
