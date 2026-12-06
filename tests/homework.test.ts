import assert from 'node:assert/strict';
import { test } from 'node:test';
import { demoHomework } from '../src/data/demo/demoData';
import {
  DoneRegistry, groupHomeworkByDay, groupHomeworkBySubject, isHomeworkDone, makeHomeworkId, withHomeworkIds,
  type KeyValueStore,
} from '../src/lib/homework';

/** Un faux « stockage du téléphone », qui survit à la fermeture de l'appli. */
function memoryStore(): KeyValueStore & { dump: Map<string, string> } {
  const dump = new Map<string, string>();
  return {
    dump,
    getItem: async (k) => dump.get(k) ?? null,
    setItem: async (k, v) => void dump.set(k, v),
    removeItem: async (k) => void dump.delete(k),
  };
}

test('l’identifiant d’un devoir ne dépend que de la date, de la matière et de la consigne', () => {
  const a = makeHomeworkId('2026-12-08', 'MATHEMATIQUES', 'Exercices 12 et 14  p. 87');
  const b = makeHomeworkId('2026-12-08', 'Mathématiques', 'exercices 12 et 14 p. 87');
  assert.equal(a, b);
  assert.notEqual(a, makeHomeworkId('2026-12-09', 'Mathématiques', 'exercices 12 et 14 p. 87'));
  const twins = withHomeworkIds([
    { subject: 'SVT', due: '2026-12-08', text: 'Idem', attachments: [], doneOnSource: false },
    { subject: 'SVT', due: '2026-12-08', text: 'Idem', attachments: [], doneOnSource: false },
  ]);
  assert.notEqual(twins[0].id, twins[1].id);
});

test('une coche « Fait » est retrouvée après la fermeture de l’appli', async () => {
  const phone = memoryStore();
  const [first, second] = demoHomework('2026-12-07', '2026-12-13');

  const session1 = new DoneRegistry(phone, 'mc:done:demo');
  await session1.load('2026-12-06');
  await session1.set(first.id, true);
  assert.equal(isHomeworkDone(first, session1.snapshot), true);
  assert.equal(isHomeworkDone(second, session1.snapshot), false);

  // L'appli est fermée puis rouverte : nouvel objet, même stockage.
  const session2 = new DoneRegistry(phone, 'mc:done:demo');
  const restored = await session2.load('2026-12-06');
  assert.equal(isHomeworkDone(first, restored), true);
  assert.equal(isHomeworkDone(second, restored), false);

  // On peut décocher, et c'est retenu aussi.
  await session2.set(first.id, false);
  const session3 = new DoneRegistry(phone, 'mc:done:demo');
  assert.equal(isHomeworkDone(first, await session3.load('2026-12-06')), false);
});

test('la coche locale passe avant celle de PRONOTE, sans la modifier', async () => {
  const phone = memoryStore();
  const registry = new DoneRegistry(phone, 'k');
  const hw = { ...demoHomework('2026-12-07', '2026-12-07')[0], doneOnSource: true };
  assert.equal(isHomeworkDone(hw, await registry.load()), true);
  await registry.set(hw.id, false);
  assert.equal(isHomeworkDone(hw, registry.snapshot), false);
  assert.equal(hw.doneOnSource, true);
});

test('déconnexion : les coches sont effacées ; vieux devoirs oubliés ; stockage abîmé toléré', async () => {
  const phone = memoryStore();
  const registry = new DoneRegistry(phone, 'k');
  await registry.set('2026-09-01|vieux', true);
  await registry.set('2026-12-08|recent', true);
  const reloaded = await new DoneRegistry(phone, 'k').load('2026-12-06');
  assert.deepEqual(Object.keys(reloaded), ['2026-12-08|recent']);

  await registry.clear();
  assert.equal(phone.dump.size, 0);
  assert.deepEqual(await new DoneRegistry(phone, 'k').load(), {});

  phone.dump.set('k', '{pas du json');
  assert.deepEqual(await new DoneRegistry(phone, 'k').load(), {});
});

test('classement par date puis par matière', () => {
  const list = demoHomework('2026-12-07', '2026-12-20');
  const byDay = groupHomeworkByDay(list);
  assert.deepEqual(byDay.map((g) => g.key), [...byDay.map((g) => g.key)].sort());
  assert.equal(byDay[0].key, '2026-12-07');
  for (const group of byDay) {
    const subjects = group.items.map((i) => i.subject);
    assert.deepEqual(subjects, [...subjects].sort((a, b) => a.localeCompare(b, 'fr')));
  }
  const bySubject = groupHomeworkBySubject(list);
  assert.ok(bySubject.length >= 8);
  for (const group of bySubject) {
    const dues = group.items.map((i) => i.due);
    assert.deepEqual(dues, [...dues].sort());
  }
});
