import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DemoSource } from '../src/data/demo/DemoSource';
import { demoGrades, demoHomework, demoPeriods, demoTimetable } from '../src/data/demo/demoData';
import { DataError } from '../src/data/types';
import { addDaysKey, mondayOf, toDayKey } from '../src/lib/dates';
import { groupGradesBySubject, latestGrade } from '../src/lib/grades';
import { nextSchoolDay } from '../src/lib/lessons';

test('la semaine de démo contient un changement de salle et un cours annulé', () => {
  const week = demoTimetable('2026-12-07');
  assert.ok(week.length >= 25);
  assert.ok(week.some((l) => l.roomChanged && !l.cancelled));
  assert.ok(week.some((l) => l.cancelled));
  assert.ok(week.every((l) => l.end > l.start && l.day === toDayKey(l.start)));
  // Du lundi au vendredi seulement : samedi et dimanche sont des journées sans cours.
  assert.deepEqual([...new Set(week.map((l) => l.day))].sort(), [
    '2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11',
  ]);
  // La même semaine type revient chaque semaine, quel que soit le jour demandé.
  assert.equal(demoTimetable('2026-12-10').length, week.length);
});

test('chaque jour de classe a des devoirs, avec des identifiants stables', () => {
  const list = demoHomework('2026-12-07', '2026-12-20');
  for (const day of ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-14']) {
    assert.ok(list.some((h) => h.due === day), `devoir pour le ${day}`);
  }
  assert.equal(new Set(list.map((h) => h.id)).size, list.length);
  assert.deepEqual(list.map((h) => h.id), demoHomework('2026-12-07', '2026-12-20').map((h) => h.id));
  assert.ok(list.some((h) => h.attachments.length > 0));
  assert.ok(list.some((h) => h.text.includes('\n')));
});

test('les notes de démo ont des barèmes différents et des moyennes cohérentes', () => {
  const today = '2026-12-06';
  const periods = demoPeriods(today);
  assert.equal(periods.defaultKey, 'Trimestre 2');
  const report = demoGrades('Trimestre 2', today);
  const scales = new Set(report.grades.map((g) => g.outOf));
  for (const scale of [20, 10, 5, 40, 100]) assert.ok(scales.has(scale), `barème sur ${scale}`);
  assert.ok(report.grades.some((g) => g.mark.type === 'status'));
  assert.ok(report.grades.every((g) => g.day <= today));
  assert.equal(latestGrade(report.grades)?.subject, 'Mathématiques');
  assert.ok(report.overall !== undefined && report.overall > 0 && report.overall <= 20);
  const maths = groupGradesBySubject(report).find((g) => g.subject === 'Mathématiques');
  // (15,5/20 coef 2 + 7/10 coef 1) → (31 + 14) / 3 = 15
  assert.equal(maths?.average?.student, 15);
  assert.equal(maths?.grades.length, 2);
  // Le trimestre suivant est vide : l'écran doit savoir l'afficher.
  assert.equal(demoGrades('Trimestre 3', today).grades.length, 0);
  assert.equal(demoGrades('Trimestre 3', today).overall, undefined);
  assert.ok(demoGrades('Trimestre 1', today).grades.length > 0);
});

test('les réglages de test de la démo : perte de connexion et aucun devoir pour demain', async () => {
  const options = { offline: false, noHomeworkTomorrow: false };
  const now = new Date(2026, 11, 6, 19, 0).getTime(); // dimanche soir
  const source = new DemoSource(() => options, () => now, 0);
  const today = toDayKey(now);
  const monday = mondayOf(today);

  const lessons = [...(await source.getTimetable(monday)), ...(await source.getTimetable(addDaysKey(monday, 7)))];
  const tomorrow = nextSchoolDay(lessons, today)!;
  assert.equal(tomorrow, '2026-12-07');
  assert.ok((await source.getHomework(monday, addDaysKey(monday, 20))).some((h) => h.due === tomorrow));

  options.noHomeworkTomorrow = true;
  assert.ok(!(await source.getHomework(monday, addDaysKey(monday, 20))).some((h) => h.due === tomorrow));

  options.offline = true;
  await assert.rejects(source.getTimetable(monday), (e: unknown) => e instanceof DataError && e.kind === 'offline');
  await assert.rejects(source.getGrades('Trimestre 2'), DataError);
});
