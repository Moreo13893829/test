import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  AttachmentKind, BadCredentialsError, BusyPageError, GradeKind, SessionExpiredError, SuspendedIPError,
  type Assignment, type GradesOverview, type Tab, type Timetable,
} from '@blockshub/pawnote-lts';
import { classifyPronoteError, isSessionExpired, LinkError, linkProblemMessage, linkProblemOf } from '../src/data/pronote/errors';
import { mapGradesReport, mapHomework, mapLesson, mapPeriods, numberOf, splitName } from '../src/data/pronote/mappers';
import { normalizePortalUrl, parseQrCode } from '../src/data/pronote/parse';
import { DataError } from '../src/data/types';

/**
 * Ces tests ne contactent pas PRONOTE : ils vérifient que les objets renvoyés par la
 * bibliothèque (ici imités) sont bien traduits pour l'appli.
 */

type Class = Timetable['classes'][number];
const lesson = (over: Partial<Extract<Class, { is: 'lesson' }>>): Class => ({
  is: 'lesson', id: 'L1', kind: 0, canceled: false, exempted: false, test: false,
  startDate: new Date(2026, 11, 7, 8, 0), endDate: new Date(2026, 11, 7, 8, 55),
  blockLength: 2, blockPosition: 0, weekNumber: 15,
  virtualClassrooms: [], personalNames: [], teacherNames: ['DURAND M.'], classrooms: ['104'], groupNames: [],
  subject: { id: 'S', name: 'MATHEMATIQUES', inGroups: false },
  ...over,
});

test('un cours PRONOTE devient un cours de l’appli', () => {
  const l = mapLesson(lesson({}));
  assert.equal(l.subject, 'Mathématiques');
  assert.equal(l.teacher, 'DURAND M.');
  assert.equal(l.room, '104');
  assert.equal(l.day, '2026-12-07');
  assert.equal(l.end - l.start, 55 * 60_000);
  assert.equal(l.cancelled, false);
  assert.equal(l.roomChanged, false);
});

test('cours annulé, prof absent, changement de salle', () => {
  assert.equal(mapLesson(lesson({ canceled: true, status: 'Cours annulé' })).cancelled, true);
  const absent = mapLesson(lesson({ status: 'Prof. absent' }));
  assert.equal(absent.cancelled, true);
  assert.equal(absent.roomChanged, false);
  const moved = mapLesson(lesson({ status: 'Changement de salle', classrooms: ['B12'] }));
  assert.equal(moved.roomChanged, true);
  assert.equal(moved.cancelled, false);
  assert.equal(moved.room, 'B12');
  const other = mapLesson(lesson({ status: 'Cours modifié' }));
  assert.equal(other.status, 'Cours modifié');
  assert.equal(other.cancelled || other.roomChanged, false);
  // Sans matière ni salle : l'écran ne doit pas planter.
  const bare = mapLesson(lesson({ subject: undefined, classrooms: [], teacherNames: [] }));
  assert.equal(bare.subject, 'Cours');
  assert.equal(bare.room, undefined);
});

test('sortie et retenue', () => {
  const base = { id: 'X', startDate: new Date(2026, 11, 8, 9, 0), endDate: new Date(2026, 11, 8, 12, 0), blockLength: 6, blockPosition: 2, weekNumber: 15 };
  const trip = mapLesson({ ...base, is: 'activity', title: 'Musée', attendants: ['Mme Fontaine'], resourceTypeName: '', resourceValue: '' });
  assert.equal(trip.kind, 'activity');
  assert.equal(trip.subject, 'Musée');
  const detention = mapLesson({ ...base, is: 'detention', personalNames: [], teacherNames: ['M. Leroy'], classrooms: ['Perm.'] });
  assert.equal(detention.subject, 'Retenue');
  assert.equal(detention.room, 'Perm.');
});

test('un devoir PRONOTE : consigne HTML nettoyée, identifiant stable d’une session à l’autre', () => {
  const make = (id: string): Assignment => ({
    id, // PRONOTE change cet identifiant à chaque connexion
    subject: { id: 'S', name: 'HISTOIRE-GEOGRAPHIE', inGroups: false },
    description: '<div>Apprendre la le&ccedil;on<br>p.&nbsp;42</div>',
    backgroundColor: '#fff', done: false, deadline: new Date(2026, 11, 8),
    attachments: [{ kind: AttachmentKind.File, name: 'carte.pdf', url: 'https://exemple.test/f', id: 'A' }],
    difficulty: 0, length: 20, themes: [], return: { kind: 0, canUpload: false } as Assignment['return'],
  });
  const [first] = mapHomework([make('123#session-1')]);
  const [second] = mapHomework([make('987#session-2')]);
  assert.equal(first.id, second.id);
  assert.equal(first.subject, 'Histoire-géographie');
  assert.equal(first.text, 'Apprendre la leçon\np. 42');
  assert.equal(first.due, '2026-12-08');
  assert.equal(first.minutes, 20);
  assert.deepEqual(first.attachments, [{ name: 'carte.pdf', url: 'https://exemple.test/f', kind: 'file' }]);
});

test('les notes gardent leur barème d’origine et les moyennes ne sont jamais inventées', () => {
  const value = (points: number) => ({ kind: GradeKind.Grade, points });
  const subject = { id: 'S', name: 'ANGLAIS LV1', inGroups: false };
  const overview: GradesOverview = {
    grades: [
      { id: 'G1', value: value(8), outOf: value(10), defaultOutOf: value(20), date: new Date(2026, 11, 2), subject,
        average: value(6.9), max: value(10), min: value(3), coefficient: 1, comment: 'Vocabulary test', isBonus: false, isOptional: false, isOutOf20: false },
      { id: 'G2', value: { kind: GradeKind.Absent, points: NaN }, outOf: value(20), date: new Date(2026, 10, 20), subject,
        coefficient: 2, comment: '', isBonus: false, isOptional: false, isOutOf20: false },
    ],
    subjectsAverages: [{ subject, backgroundColor: '#000', student: value(16), class_average: value(13.8), outOf: value(20) },
      { subject: { id: 'T', name: 'TECHNOLOGIE', inGroups: false }, backgroundColor: '#000', student: { kind: GradeKind.Grade, points: NaN } }],
    overallAverage: undefined,
    classAverage: value(12.4),
  };
  const report = mapGradesReport('Trimestre 2', overview);
  assert.deepEqual(report.grades[0].mark, { type: 'value', value: 8 });
  assert.equal(report.grades[0].outOf, 10);
  assert.equal(report.grades[0].title, 'Vocabulary test');
  assert.equal(report.grades[0].day, '2026-12-02');
  assert.equal(report.grades[0].classAverage, 6.9);
  assert.deepEqual(report.grades[1].mark, { type: 'status', short: 'Abs', long: 'Absent' });
  assert.equal(report.subjects[0].student, 16);
  assert.equal(report.subjects[1].student, undefined); // moyenne non publiée
  assert.equal(report.overall, undefined);              // pas de moyenne générale fournie → rien
  assert.equal(report.classOverall, 12.4);
  assert.equal(numberOf(undefined), undefined);
});

test('les périodes de l’onglet Notes', () => {
  const period = (name: string, month: number) => ({ id: name, name, kind: 1, startDate: new Date(2026, month, 1), endDate: new Date(2026, month + 2, 28) });
  const t1 = period('Trimestre 1', 8);
  const t2 = period('Trimestre 2', 11);
  const tab = { location: 198, periods: [t1, t2], defaultPeriod: t2 } as unknown as Tab;
  const info = mapPeriods(tab);
  assert.equal(info.available, true);
  assert.deepEqual(info.periods.map((p) => p.key), ['Trimestre 1', 'Trimestre 2']);
  assert.equal(info.defaultKey, 'Trimestre 2');
  assert.deepEqual(mapPeriods(undefined), { available: false, periods: [] }); // établissement sans notes
});

test('nom de l’élève', () => {
  assert.deepEqual(splitName('DUPONT Léa'), { first: 'Léa', last: 'DUPONT' });
  assert.deepEqual(splitName('DE LA FONTAINE Jean-Baptiste'), { first: 'Jean-Baptiste', last: 'DE LA FONTAINE' });
  assert.deepEqual(splitName('Camille'), { first: 'Camille', last: '' });
});

test('QR code PRONOTE : seul un QR code d’Espace Élèves est accepté', () => {
  const qr = (page: string) => JSON.stringify({ avecPageConnexion: false, jeton: 'ABCDEF', login: '123456', url: `https://0123456a.index-education.net/pronote/${page}` });
  assert.deepEqual(parseQrCode(qr('mobile.eleve.html')), { url: 'https://0123456a.index-education.net/pronote/mobile.eleve.html', login: '123456', jeton: 'ABCDEF' });
  const problem = (text: string) => { try { parseQrCode(text); return 'ok'; } catch (e) { return (e as LinkError).problem; } };
  assert.equal(problem(qr('mobile.parent.html')), 'not-student');
  assert.equal(problem('https://exemple.test'), 'bad-qr');
  assert.equal(problem('{"url":"http://x/mobile.eleve.html","login":"a","jeton":"b"}'), 'bad-qr'); // pas en https
  assert.equal(problem('{"url":"https://x.fr/autre.html","login":"a","jeton":"b"}'), 'bad-qr');
});

test('adresse du portail : nettoyée, https obligatoire', () => {
  assert.equal(normalizePortalUrl('0123456a.index-education.net/pronote/eleve.html?login=true'), 'https://0123456a.index-education.net/pronote');
  assert.equal(normalizePortalUrl(' https://0123456A.index-education.net/pronote/ '), 'https://0123456a.index-education.net/pronote');
  assert.equal(normalizePortalUrl('https://demo.index-education.net/pronote/mobile.eleve.html'), 'https://demo.index-education.net/pronote');
  for (const bad of ['', 'pas une adresse', 'http://0123456a.index-education.net/pronote', 'ftp://x.fr']) {
    assert.throws(() => normalizePortalUrl(bad), LinkError, bad);
  }
});

test('les erreurs de PRONOTE sont rangées dans des familles affichables', () => {
  assert.equal(classifyPronoteError(new BadCredentialsError()), 'session');
  assert.equal(classifyPronoteError(new SuspendedIPError()), 'unavailable');
  assert.equal(classifyPronoteError(new BusyPageError()), 'unavailable');
  assert.equal(classifyPronoteError(new DataError('offline')), 'offline');
  assert.equal(classifyPronoteError(new TypeError('Network request failed')), 'offline');
  assert.equal(isSessionExpired(new SessionExpiredError()), true);
  assert.equal(linkProblemOf(new BadCredentialsError()), 'credentials');
  assert.equal(linkProblemOf(new SuspendedIPError()), 'blocked');
  assert.equal(linkProblemOf(new DataError('offline')), 'offline');
  assert.equal(linkProblemOf(new LinkError('setup')), 'setup');
  for (const p of ['offline', 'credentials', 'bad-pin', 'blocked', 'unavailable', 'denied', 'setup', 'not-student', 'bad-qr', 'bad-url', 'not-pronote', 'unknown'] as const) {
    assert.ok(linkProblemMessage(p).length > 30);
    assert.ok(linkProblemMessage(p, 'page').length > 30);
  }
});

test('lecture des informations publiques d’un portail (avec ENT, sans ENT, pas un PRONOTE)', async () => {
  const { readPortal } = await import('../src/data/pronote/portal');
  const answer = (body: unknown) => async (request: { url: URL }) => {
    assert.match(request.url.href, /^https:\/\/0123456a\.index-education\.net\/pronote\/infoMobileApp\.json\?id=/i);
    return { status: 200, content: typeof body === 'string' ? body : JSON.stringify(body), headers: {} };
  };
  const base = { version: [2026, 2, 5], date: '2026-12-06T10:00:00.000Z', nomEtab: 'COLLEGE DES TESTS',
    espaces: [{ nom: 'Espace Élèves', URL: 'mobile.eleve.html' }, { nom: 'Espace Parents', URL: 'mobile.parent.html' }] };

  const withEnt = await readPortal('0123456a.index-education.net/pronote/eleve.html',
    answer({ ...base, CAS: { actif: true, casURL: 'https://ent.exemple.fr/cas/login', jetonCAS: 'abc' } }));
  assert.deepEqual(withEnt, { url: 'https://0123456a.index-education.net/pronote', school: 'COLLEGE DES TESTS',
    usesEnt: true, entHost: 'ent.exemple.fr', hasStudentSpace: true });

  const direct = await readPortal('https://0123456a.index-education.net/pronote/', answer({ ...base, CAS: { actif: false } }));
  assert.equal(direct.usesEnt, false);
  assert.equal(direct.entHost, undefined);

  await assert.rejects(readPortal('https://0123456a.index-education.net/pronote/', answer('<html>404</html>')),
    (e: unknown) => e instanceof LinkError && e.problem === 'not-pronote');
  await assert.rejects(readPortal('https://0123456a.index-education.net/pronote/', async () => { throw new DataError('offline'); }),
    (e: unknown) => e instanceof DataError && e.kind === 'offline');
});

test('la fonction réseau : en-tête d’application mobile, corps transmis, panne signalée comme « hors connexion »', async () => {
  const http = await import('node:http');
  const { pronoteFetcher } = await import('../src/data/pronote/fetcher');
  const seen: { method?: string; agent?: string; type?: string; body: string }[] = [];
  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', () => {
      seen.push({ method: req.method, agent: req.headers['user-agent'], type: req.headers['content-type'], body });
      res.writeHead(200, { 'content-type': 'text/plain' });
      res.end('bonjour');
    });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as { port: number };
  try {
    const get = await pronoteFetcher({ url: new URL(`http://127.0.0.1:${port}/a`) });
    assert.equal(get.status, 200);
    assert.equal(get.content, 'bonjour');
    const post = await pronoteFetcher({ url: new URL(`http://127.0.0.1:${port}/b`), method: 'POST', content: '{"x":1}',
      headers: { 'Content-Type': 'application/json', 'User-Agent': 'autre' } });
    assert.equal(post.status, 200);
    assert.equal(seen[0].method, 'GET');
    assert.match(seen[0].agent ?? '', /PRONOTE Mobile APP/);
    assert.equal(seen[1].method, 'POST');
    assert.equal(seen[1].body, '{"x":1}');
    assert.equal(seen[1].type, 'application/json');
    assert.match(seen[1].agent ?? '', /PRONOTE Mobile APP/);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
  // Plus personne n'écoute sur ce port : c'est une panne de réseau.
  await assert.rejects(pronoteFetcher({ url: new URL(`http://127.0.0.1:${port}/c`) }),
    (e: unknown) => e instanceof DataError && e.kind === 'offline');
});
