import assert from 'node:assert/strict';
import { test } from 'node:test';
import { firstLine, htmlToText } from '../src/lib/html';

test('une consigne PRONOTE en HTML devient un texte lisible', () => {
  const html = '<div>Exercices 12 et 14 p.&nbsp;87<br>R&eacute;diger &laquo;&nbsp;au propre&nbsp;&raquo;</div><div>&nbsp;</div><div>Facultatif&nbsp;: ex. 21</div>';
  assert.equal(htmlToText(html), 'Exercices 12 et 14 p. 87\nRédiger « au propre »\n\nFacultatif : ex. 21');
});

test('listes, entités numériques et balises inconnues', () => {
  assert.equal(htmlToText('<ul><li>Cahier</li><li>R&#232;gle &amp; compas</li></ul>'), '• Cahier\n• Règle & compas');
  assert.equal(htmlToText('<p style="color:red">A <b>gras</b> <span>ok</span></p>'), 'A gras ok');
  assert.equal(htmlToText('1 &lt; 2 &#x26; 3 &gt; 2'), '1 < 2 & 3 > 2');
});

test('rien ne casse avec du vide ou des scripts', () => {
  assert.equal(htmlToText(''), '');
  assert.equal(htmlToText(null), '');
  assert.equal(htmlToText('<script>alert(1)</script>Texte'), 'Texte');
  assert.equal(firstLine('\n\n  Première ligne \nSuite'), 'Première ligne');
});
