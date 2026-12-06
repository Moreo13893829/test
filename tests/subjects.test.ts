import assert from 'node:assert/strict';
import { test } from 'node:test';
import { prettySubjectName, subjectFamily } from '../src/lib/subjects';

test('les matières en majuscules de PRONOTE deviennent lisibles', () => {
  assert.equal(prettySubjectName('MATHEMATIQUES'), 'Mathématiques');
  assert.equal(prettySubjectName('HISTOIRE-GEOGRAPHIE'), 'Histoire-géographie');
  assert.equal(prettySubjectName('ED.PHYSIQUE & SPORT.'), 'EPS');
  assert.equal(prettySubjectName('SCIENCES VIE & TERRE'), 'SVT');
  assert.equal(prettySubjectName('ANGLAIS LV1'), 'Anglais LV1');
  assert.equal(prettySubjectName('EDUCATION MUSICALE'), 'Éducation musicale');
  assert.equal(prettySubjectName('Espagnol LV2'), 'Espagnol LV2');
  assert.equal(prettySubjectName(''), 'Cours');
});

test('chaque matière a une famille de couleur stable', () => {
  assert.equal(subjectFamily('MATHEMATIQUES'), 'maths');
  assert.equal(subjectFamily('Mathématiques'), 'maths');
  assert.equal(subjectFamily('ED.PHYSIQUE & SPORT.'), 'eps');
  assert.equal(subjectFamily('Physique-chimie'), 'physique');
  assert.equal(subjectFamily('Histoire-géographie'), 'histoire');
  assert.equal(subjectFamily('Anglais LV1'), 'anglais');
  assert.equal(subjectFamily('Espagnol LV2'), 'langues');
  assert.equal(subjectFamily('SVT'), 'svt');
  assert.equal(subjectFamily('Matière inventée'), subjectFamily('MATIERE INVENTEE'));
});
