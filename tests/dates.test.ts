import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  addDaysKey, dayAfterPour, dayLabel, diffDays, formatDayLong, formatDayShort, formatDuration,
  formatTime, formatWeekRange, fromDayKey, mondayOf, toDayKey, weekDayKeys,
} from '../src/lib/dates';

test('une journée garde sa date dans les deux sens', () => {
  assert.equal(toDayKey(fromDayKey('2026-12-07')), '2026-12-07');
  assert.equal(toDayKey(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
});

test('ajouter des jours traverse les mois, les années et les changements d’heure', () => {
  assert.equal(addDaysKey('2026-12-31', 1), '2027-01-01');
  assert.equal(addDaysKey('2026-03-28', 2), '2026-03-30'); // passage à l'heure d'été
  assert.equal(addDaysKey('2026-10-24', 2), '2026-10-26'); // passage à l'heure d'hiver
  assert.equal(diffDays('2026-12-06', '2026-12-07'), 1);
  assert.equal(diffDays('2026-03-27', '2026-03-30'), 3);
});

test('le lundi de la semaine', () => {
  assert.equal(mondayOf('2026-12-06'), '2026-11-30'); // un dimanche
  assert.equal(mondayOf('2026-12-07'), '2026-12-07'); // un lundi
  assert.equal(mondayOf('2026-12-12'), '2026-12-07'); // un samedi
  assert.deepEqual(weekDayKeys('2026-12-28'), [
    '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03',
  ]);
});

test('textes en français', () => {
  assert.equal(formatTime(new Date(2026, 11, 7, 8, 0).getTime()), '8h00');
  assert.equal(formatTime(new Date(2026, 11, 7, 13, 5).getTime()), '13h05');
  assert.equal(formatDayLong('2026-12-07'), 'lundi 7 décembre');
  assert.equal(formatDayLong('2027-03-01'), 'lundi 1er mars');
  assert.equal(formatDayShort('2026-12-03'), 'jeu. 3 déc.');
  assert.equal(formatWeekRange('2026-12-07'), 'Du 7 au 13 décembre');
  assert.equal(formatWeekRange('2026-11-30'), 'Du 30 nov. au 6 déc.');
  assert.equal(formatWeekRange('2026-12-28'), 'Du 28 déc. au 3 janv.');
  assert.equal(formatDuration(25), '25 min');
  assert.equal(formatDuration(60), '1 h');
  assert.equal(formatDuration(70), '1 h 10');
});

test('aujourd’hui, demain, puis le nom du jour', () => {
  const today = '2026-12-06'; // dimanche
  assert.equal(dayLabel('2026-12-06', today), 'Aujourd’hui');
  assert.equal(dayLabel('2026-12-07', today), 'Demain');
  assert.equal(dayLabel('2026-12-09', today), 'Mercredi 9 décembre');
  assert.equal(dayAfterPour('2026-12-07', today), 'demain');
  assert.equal(dayAfterPour('2026-12-09', today), 'mercredi');
  assert.equal(dayAfterPour('2026-12-21', today), 'le lundi 21 décembre');
});
