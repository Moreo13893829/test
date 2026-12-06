import assert from 'node:assert/strict';
import { test } from 'node:test';
import { demoTimetable } from '../src/data/demo/demoData';
import { buildToday, isSchoolDay, minutesUntil, nextSchoolDay } from '../src/lib/lessons';

// Semaine de démo du lundi 7 décembre 2026, plus la suivante.
const lessons = [...demoTimetable('2026-12-07'), ...demoTimetable('2026-12-14')];
const at = (y: number, m: number, d: number, h: number, min = 0) => new Date(y, m - 1, d, h, min).getTime();

test('le matin : le prochain cours est le premier de la journée', () => {
  const model = buildToday(lessons, at(2026, 12, 7, 7, 35));
  assert.equal(model.hero?.subject, 'Français');
  assert.equal(model.hero?.room, '204');
  assert.equal(model.heroIsToday, true);
  assert.equal(model.current, undefined);
  assert.equal(minutesUntil(model.hero!, at(2026, 12, 7, 7, 35)), 25);
  assert.equal(model.rest.length, 5);
});

test('pendant un cours : on montre le cours suivant, avec son changement de salle', () => {
  const model = buildToday(lessons, at(2026, 12, 7, 8, 20));
  assert.equal(model.current?.subject, 'Français');
  assert.equal(model.hero?.subject, 'Mathématiques');
  assert.equal(model.hero?.room, 'B12');
  assert.equal(model.hero?.roomChanged, true);
});

test('journée finie : premier cours du prochain jour de classe', () => {
  const model = buildToday(lessons, at(2026, 12, 7, 17, 0));
  assert.equal(model.dayFinished, true);
  assert.equal(model.heroIsToday, false);
  assert.equal(model.hero?.day, '2026-12-08');
  assert.equal(model.hero?.subject, 'Physique-chimie');
});

test('un cours annulé n’est jamais « le prochain cours »', () => {
  // Mardi 15h25 : le dernier cours (anglais, 15h35) est annulé.
  const model = buildToday(lessons, at(2026, 12, 8, 15, 25));
  assert.equal(model.hero?.day, '2026-12-09');
  assert.equal(model.dayFinished, true);
  // … et l'annulation est signalée, pour expliquer pourquoi la journée est finie.
  assert.deepEqual(model.cancelledBefore.map((l) => `${l.subject} ${l.day}`), ['Anglais LV1 2026-12-08']);
  // Une fois l'heure du cours annulé passée, on n'en parle plus.
  assert.equal(buildToday(lessons, at(2026, 12, 8, 17, 0)).cancelledBefore.length, 0);
  // Vendredi 14h00 : en physique-chimie, l'espagnol de 14h25 est annulé.
  const friday = buildToday(lessons, at(2026, 12, 11, 14, 0));
  assert.equal(friday.current?.subject, 'Physique-chimie');
  assert.equal(friday.hero?.day, '2026-12-14');
});

test('week-end : pas de cours aujourd’hui, on saute au lundi', () => {
  const model = buildToday(lessons, at(2026, 12, 12, 10, 0)); // samedi
  assert.equal(model.noClassToday, true);
  assert.equal(model.dayFinished, false);
  assert.equal(model.hero?.day, '2026-12-14');
  assert.equal(isSchoolDay(lessons, '2026-12-12'), false);
  assert.equal(nextSchoolDay(lessons, '2026-12-11'), '2026-12-14');
  assert.equal(nextSchoolDay(lessons, '2026-12-07'), '2026-12-08');
});

test('plus aucun cours connu : pas de prochain cours', () => {
  const model = buildToday(lessons, at(2026, 12, 19, 10, 0));
  assert.equal(model.hero, undefined);
  assert.equal(buildToday([], at(2026, 12, 7, 8)).hero, undefined);
});
