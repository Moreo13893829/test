import assert from 'node:assert/strict';
import { test } from 'node:test';
import { contrast } from '../src/theme/colors';
import { COVER_COLORS, subjectColors } from '../src/theme/subjectColors';
import { darkPalette, lightPalette } from '../src/theme/tokens';

const AA = 4.5; // contraste minimum pour du texte normal
const LARGE = 3; // minimum pour un grand texte ou un élément graphique

for (const p of [lightPalette, darkPalette]) {
  test(`mode ${p.scheme} : les textes sont lisibles sur le papier et les étiquettes`, () => {
    for (const bg of [p.paper, p.sheet, p.sheetAlt]) {
      assert.ok(contrast(p.ink, bg) >= 7, `encre sur ${bg}`);
      assert.ok(contrast(p.inkSoft, bg) >= AA, `encre douce sur ${bg}: ${contrast(p.inkSoft, bg).toFixed(2)}`);
      assert.ok(contrast(p.blue, bg) >= AA, `bleu sur ${bg}: ${contrast(p.blue, bg).toFixed(2)}`);
      assert.ok(contrast(p.margin, bg) >= (bg === p.sheetAlt ? 4 : AA), `rouge sur ${bg}: ${contrast(p.margin, bg).toFixed(2)}`);
      assert.ok(contrast(p.green, bg) >= (bg === p.sheetAlt ? 4 : AA), `vert sur ${bg}: ${contrast(p.green, bg).toFixed(2)}`);
    }
    assert.ok(contrast(p.inkFaint, p.paper) >= AA, `encre pâle sur papier: ${contrast(p.inkFaint, p.paper).toFixed(2)}`);
    assert.ok(contrast(p.inkFaint, p.sheet) >= AA, `encre pâle sur étiquette: ${contrast(p.inkFaint, p.sheet).toFixed(2)}`);
    assert.ok(contrast(p.onBlue, p.blue) >= AA);
    assert.ok(contrast(p.onFluo, p.fluo) >= 7);
    assert.ok(contrast(p.margin, p.marginTint) >= AA, `annulé: ${contrast(p.margin, p.marginTint).toFixed(2)}`);
    assert.ok(contrast(p.green, p.greenTint) >= AA, `fait: ${contrast(p.green, p.greenTint).toFixed(2)}`);
    assert.ok(contrast(p.blue, p.blueTint) >= AA, `sélection: ${contrast(p.blue, p.blueTint).toFixed(2)}`);
  });

  test(`mode ${p.scheme} : chaque couleur de matière porte du texte blanc et se voit sur la page`, () => {
    for (const family of Object.keys(COVER_COLORS)) {
      // Le nom d'une matière suffit à retrouver sa famille pour les familles connues ;
      // on passe par la table directement pour toutes les tester.
      const base = COVER_COLORS[family as keyof typeof COVER_COLORS];
      assert.ok(contrast('#FFFFFF', base) >= AA, `${family}: blanc sur ${base} = ${contrast('#FFFFFF', base).toFixed(2)}`);
    }
    for (const name of ['Mathématiques', 'Français', 'Histoire-géographie', 'SVT', 'Physique-chimie', 'Anglais LV1',
      'Espagnol LV2', 'Technologie', 'EPS', 'Arts plastiques', 'Éducation musicale', 'Latin', 'SES', 'Philosophie', 'Vie de classe', 'Inconnue']) {
      const c = subjectColors(name, p.scheme);
      assert.ok(contrast(c.onCover, c.cover) >= AA, `${name} couverture: ${contrast(c.onCover, c.cover).toFixed(2)}`);
      assert.ok(contrast(c.tab, p.paper) >= LARGE, `${name} onglet: ${contrast(c.tab, p.paper).toFixed(2)}`);
      assert.ok(contrast(p.ink, c.tint) >= 7, `${name} fond léger`);
    }
  });
}
