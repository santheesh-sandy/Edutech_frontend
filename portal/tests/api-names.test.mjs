// public/api-names.js: the API's field names (full, clear names) ↔ the portal's own short names.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { API_NAMES as N, apiRows, loadSite, sleep } from './helpers.mjs';
import { BACKEND_DIR } from '../server/backend-dir.mjs';

const plain = (x) => JSON.parse(JSON.stringify(x));
// one full row of every table, in the portal's names
const ROWS = {
  profiles: { id: 'u1', email: 'a@b.c', full_name: 'Asha', phone: '9', avatar: null, situation: 'college', goal: 'Job', hours_per_week: 5, college: 'PSG', city: 'Salem', education: 'BE', resume_path: 'u1/cv.pdf', resume_name: 'cv.pdf', resume_fields: { nm: 'Asha', sk: 'AWS', role: 'Dev' }, updated_at: 't' },
  learner_state: { user_id: 'u1', updated_at: 't', enrollments: { 2: { txn: 'T1', inv: 'I1', date: '1/2/2026', amt: 499, list: 999, cp: 'X', pm: 'UPI', done: ['l1'], t: 'PCB', cap: 'c1', reg: 1, bill: { name: 'A', addr: 'St 1', city: 'C', pin: '600001', co: 'Co', gstin: 'G' } } },
    lms: { apps: { j1: 1 }, appSt: { j1: 'sent' }, posts: [{ n: 'A', t: 'Hi', d: 'x' }], resume: { nm: 'A', em: 'a@b.c' }, lq: { c2m0: { s: 4, a: [1, 2] } }, mcq: { s: 9, a: [0] }, joined: true, other: 1 } },
  staff: { user_id: 'u1', role: 'admin', created_at: 't' },
  doubts: { id: 4, user_id: 'u1', question: 'Q', course: 'IoT', source: 'chat', created_at: 't', answer: 'A', answered_by: 'u2', answered_at: 't' },
  site_courses: { id: 101, deleted: false, builtin: false, updated_at: 't', updated_by: 'u2', data: { t: 'Cloud', d: 'IT', e: '☁️', img: 'x', s: 'Sum', h: 30, f: 999, mode: 'Online', soon: 0, hid: 0, k: ['AWS'], l: ['a'], o: ['b'], jr: ['Dev'], ind: ['IT'], pre: 'None', jobs: [1], cx: 1, mediaBase: 'm/', slug: 'cloud',
    sal: [['Dev', 3, 6]], caps: [{ id: 'k1', e: '🛠', t: 'Cap', mods: [0], out: ['o'], brief: 'b', tools: ['t'], steps: ['s'] }],
    cur: [{ u: 'm1', t: 'Start', ls: [{ u: 'l1', ty: 'video', t: 'Intro', du: '5 min', url: 'v.mp4', tx: '', alt: 'w' }], qs: [{ q: 'Q?', o: ['a', 'b'], a: 1, locked: true }] }] } },
  student_records: { code: 'ING-000001', status: 'active', name: 'A', email: 'a@b.c', phone: '9', college: 'PSG', city: 'Salem', batch: 'B1', login: 'email', origin: 'Fee payment', note: 'n', courses: ['IoT'], fees: { IoT: 499 }, created_at: 't', updated_at: 't' },
  college_registrations: { code: 'CR-2026-00001', status: 'new', college: 'PSG', rep: 'Dr. M', email: 'c@b.c', phone: '9', institutionType: 'University', students: '251 – 500', interest: 'IoT', location: 'Salem', designation: 'HoD', departments: 'CSE', year: '3', webinar: 't', note: 'n', created_at: 't', updated_at: 't' },
  course_batches: { code: 'BAT-0001', status: 'open', batch: 'B1', course: 'IoT', trainer: 'T', starts: 't', tz: 'IST', capacity: 50, note: 'n', created_at: 't', updated_at: 't' },
};
const SHORT = /"([a-z]{1,3}|[a-z]+(_[a-z]+)+)":/g;
const CLEAR = new Set(['id', 'fee']);
const unclear = (o) => [...JSON.stringify(o).matchAll(SHORT)].map((m) => m[1]).filter((k) => !CLEAR.has(k));

for (const [table, row] of Object.entries(ROWS)) {
  test(`${table}: clear names in the API, the same row back in the portal`, () => {
    const api = apiRows(table, [row])[0];
    assert.deepEqual(unclear(api), [], 'no short or snake_case name is sent');
    assert.deepEqual(plain(N.rows(table, api)), row);
    assert.deepEqual(plain(N.rows(table, [api])), [row]);
  });
}

test('the jobs and hackathons rows are translated too', () => {
  for (const data of [{ kind: 'jobs', jobs: [['Intern', 'Remote', 'Text']], jr: { 2: [0] } }, { kind: 'hackathons', list: [{ t: 'Hack', d: '2026-01-01', mode: 'Online', team: '4', prize: '₹1', link: 'l', rules: 'r', sample: true }] }]) {
    const api = apiRows('site_courses', [{ id: 999999, data }])[0];
    assert.ok(api.content.listType); assert.deepEqual(unclear(api), []);
    assert.deepEqual(plain(N.rows('site_courses', api)).data, data);
  }
});

test('one field is translated; empty billing boxes are left out; a missing row stays missing', () => {
  assert.deepEqual(['id', 'answer', 'created_at', 'question'].map((x) => N.field('doubts', x)), ['questionNumber', 'answerText', 'askedAt', 'question']);
  assert.deepEqual(plain(N.billing({ name: 'A', city: 'Salem', co: '', gstin: '' })), { name: 'A', city: 'Salem' });
  assert.equal(N.rows('profiles', null), null);
  assert.deepEqual(plain(N.rows('learner_state', { enrollments: [] })), { enrollments: {} });
});

const tables = join(BACKEND_DIR, 'src/models/tables.js');
test('every name used for a table is a column of the backend', { skip: !existsSync(tables) }, async () => {
  const { TABLES } = await import(pathToFileURL(tables).href);
  for (const [table, row] of Object.entries(ROWS)) {
    const cols = TABLES[table].columns, names = Array.isArray(cols) ? cols : Object.keys(cols);
    for (const k of Object.keys(apiRows(table, [row])[0])) assert.ok(names.includes(k), `${table}.${k}`);
  }
});

test('api-client: a signed-in account and its rows reach the pages with the portal\'s names', async () => {
  const sent = [], asked = [];
  const user = { id: 'u1', email: 'a@b.c', details: { fullName: 'Asha', phone: '9' }, signInMethod: 'google', linkedAccounts: ['google', 'email'] };
  const json = (j) => ({ ok: true, status: 200, headers: new Map(), json: async () => j, text: async () => JSON.stringify(j) });
  const s = await loadSite({ api: { url: 'https://api.test', key: 'k' }, net: async (u, o) => {
    asked.push([o.method, u.replace('https://api.test', ''), o.body ? JSON.parse(o.body) : undefined]);
    if (o.body && /\/(auth|rest)\/v1\//.test(u)) sent.push([u.replace('https://api.test', ''), JSON.parse(o.body)]);
    if (u.endsWith('/auth/v1/login')) return json({ expiresIn: 3600, expiresAt: Math.floor(Date.now() / 1000) + 3600, user });
    if (/\/rest\/v1\/mentor-questions/.test(u)) return json({ data: [{ questionNumber: 3, answerText: 'Yes' }] });
    if (/\/rest\/v1\//.test(u)) return json(/course-catalog/.test(u) ? [] : { data: null });
    return null;
  } });
  const c = await new Promise((r) => s.w.sbGet(r));
  const r = await c.auth.signInWithPassword({ email: 'a@b.c', password: 'Passw0rd1' });
  assert.equal(r.error, null);
  assert.equal(r.data.user.user_metadata.full_name, 'Asha');
  assert.equal(r.data.user.app_metadata.provider, 'google');
  assert.deepEqual(plain(r.data.user.identities), [{ provider: 'google' }, { provider: 'email' }]);
  const d = await c.from('doubts').select('id,answer').eq('user_id', 'u1').order('created_at', { ascending: false });
  assert.deepEqual(plain(d.data), [{ id: 3, answer: 'Yes' }]);
  await sleep(60);
  for (const [u, b] of sent) assert.deepEqual(unclear(b), [], u + ' ' + JSON.stringify(b));
  assert.ok(asked.some(([m, u, b]) => m === 'GET' && u === '/rest/v1/mentor-questions?mine=true&fields=questionNumber,answerText&sort=-askedAt' && !b));

  // every change sends only the data itself
  asked.length = 0;
  await c.from('student_records').insert([{ name: 'Asha', email: 'a@b.c', courses: ['IoT'], fees: { IoT: 499 } }]);
  await c.from('college_registrations').upsert([{ code: 'CR-1', status: 'done', rep: 'Dr. M' }]);
  await c.from('course_batches').delete().in('code', ['BAT-1']);
  await c.from('learner_state').upsert({ enrollments: {}, lms: {} });
  await c.from('student_records').select().eq('email', 'A@b.c').limit(1);
  await c.from('college_registrations').select().order('created_at', { ascending: false }).range(1000, 1999);
  await c.eraseAccounts(['x@b.c']);
  await c.from('site_courses').select().in('id', [2, 7]);
  await c.from('doubts').delete().in('id', [3, 4]);
  await c.rpc('hub_accounts'); await c.rpc('hub_password_set');
  assert.deepEqual(plain(asked.map((x) => x.filter((y) => y !== undefined))), [
    ['POST', '/rest/v1/student-records', [{ fullName: 'Asha', email: 'a@b.c', courses: ['IoT'], coursePayments: [{ courseTitle: 'IoT', amount: 499 }] }]],
    ['PUT', '/rest/v1/college-registrations', [{ registrationNumber: 'CR-1', status: 'done', contactPersonName: 'Dr. M' }]],
    ['DELETE', '/rest/v1/course-batches', { ids: ['BAT-1'] }],
    ['PUT', '/rest/v1/learning-progress', { enrollments: [], lmsData: {} }],
    ['GET', '/rest/v1/student-records?mine=true&limit=1'],
    ['GET', '/rest/v1/college-registrations?sort=-createdAt&offset=1000&limit=1000'],
    ['DELETE', '/rest/v1/login-accounts', { emails: ['x@b.c'] }],
    ['GET', '/rest/v1/course-catalog?courseNumber=2,7'],
    ['DELETE', '/rest/v1/mentor-questions', { ids: [3, 4] }],
    ['GET', '/rest/v1/login-accounts'],
    ['POST', '/rest/v1/confirm-password-setup'],
  ]);
});

test('sign-up sends plain details: name, phone and the answers given, nothing wrapped', async () => {
  const sent = [];
  const net = async (u, o) => { if (u.endsWith('/auth/v1/signup')) sent.push(JSON.parse(o.body)); const j = u.includes('course-catalog') ? [] : { user: { id: 'u1', email: 'p@test.in', details: {} }, session: null, needsLogin: true }; return { ok: true, status: 200, json: async () => j, text: async () => JSON.stringify(j) }; };
  const s = await loadSite({ api: { url: 'https://api.test', key: 'k' }, net });
  Object.entries({ sn: 'Priya Raman', se: 'p@test.in', sph: '9876543210', sp: 'secret123', sp2: 'secret123' }).forEach(([k, v]) => { s.w.$(k).value = v; });
  s.w.$('stc').checked = true; s.w.signupProfile = () => ({ situation: 'college', goal: 'Job' });
  s.w.signup(); await sleep(150);
  assert.deepEqual(sent[0].details, { fullName: 'Priya Raman', phone: '9876543210', currentSituation: 'college', careerGoal: 'Job' });
  assert.deepEqual(s.errors, []);
});

test('module quiz results and attempts use full quiz names in the API, and old saved names still read', () => {
  const lms = { lq: { m3q: { s: 4, a: [1] }, c6_m2q: { s: 5, a: [0] }, c1_m1q: { s: 2, a: [] }, other: { s: 1, a: [] } }, lqt: { m5q: 3, c13_m1q: 1 } };
  const api = apiRows('learner_state', [{ user_id: 'u1', lms }])[0].lmsData;
  assert.deepEqual(Object.keys(api.lessonQuizResults), ['course1_module3_quiz', 'course6_module2_quiz', 'c1_m1q', 'other']);
  assert.deepEqual(api.lessonQuizResults.course6_module2_quiz, { score: 5, answers: [0] });
  assert.deepEqual(plain(api.lessonQuizAttempts), { course1_module5_quiz: 3, course13_module1_quiz: 1 });
  assert.deepEqual(plain(N.rows('learner_state', { userId: 'u1', lmsData: api }).lms), lms);
  // records saved before the rename (m3q, c6_m2q) come back unchanged
  const old = N.rows('learner_state', { lmsData: { lessonQuizResults: { m3q: { score: 4, answers: [1] }, c6_m2q: { score: 5, answers: [0] } } } });
  assert.deepEqual(plain(old.lms.lq), { m3q: { s: 4, a: [1] }, c6_m2q: { s: 5, a: [0] } });
});
