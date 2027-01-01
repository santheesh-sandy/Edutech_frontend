// Dashboard → Ambassador (ambassador-tab.js): the ambassador account inside the student dashboard, with the student login.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSite, sleep } from './helpers.mjs';
import { keepReferral, referralMessage } from '../../src/utils/referral.js';

const EMAIL = 'learner@test.in';
const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const NILA = { ambassadorType: 'student', status: 'active', fullName: 'Nila K', email: EMAIL, college: 'Anna University', referralCode: 'SA-ABC234' };
const MEMBERS = { totals: { members: 2, learning: 1, completed: 0, averageProgress: 40 }, members: [
  { fullName: 'Ravi <img src=x>', joinedOn: '2026-12-01T00:00:00Z', status: 'learning', progressPercent: 40, courses: [{ courseTitle: 'Cyber Security', progressPercent: 40 }] },
  { fullName: 'Bela', joinedOn: '2026-12-02T00:00:00Z', status: 'joined', progressPercent: 0, courses: [] }] };
const good = (data) => ({ data: { data }, error: null });
const bad = (code, message) => ({ data: null, error: { code, message } });

async function site({ open, join = () => good({ ...NILA, status: 'pending', referralCode: null }), badge = null, courses = [1], next } = {}) {
  const enr = Object.fromEntries(courses.map((c) => [c, { txn: 'T', inv: 'I', date: '19/11/2026', amt: 4999, list: 4999, pm: 'UPI', done: [] }]));
  const s = await loadSite({ url: 'https://site.test/#home', storage: { sf_enr: JSON.stringify({ [EMAIL]: enr }) }, session: next ? { sf_next_tab: JSON.stringify({ ...next, at: Date.now() }) } : {} });
  const w = s.w, calls = [];
  const on = (name, f) => (b) => { calls.push([name, b]); return Promise.resolve(f(b)); };
  w.US = { email: EMAIL, name: 'Nila K', role: 's' }; w.upd();
  w.CLOUD = { ...w.CLOUD, user: { email: EMAIL }, ambassador: badge, loaded: true, student: null };
  w.sbOn = () => true;
  w.sbGet = (cb) => cb({ ambassador: { open: on('open', open), join: on('join', join), members: on('members', () => good(MEMBERS)) } });
  w.location.hash = '#learn'; await sleep(80);
  return { ...s, calls, menu: () => [...w.document.querySelectorAll('.sdt button')].map(text), page: () => w.$('ambx'), names: () => calls.map((c) => c[0]) };
}

test('an ambassador opens it in the dashboard: no other page, no second login, link and members', async () => {
  const s = await site({ open: () => good(NILA), badge: { ambassadorType: 'student', status: 'active' } }), w = s.w;
  assert.match(text(w.document.querySelector('.ambh')), /Student Ambassador.*Open/, 'a card on the Dashboard page');
  assert.deepEqual(s.calls, [], 'nothing is asked for before the page is opened');
  w.document.querySelector('.ambh button').click(); await sleep(60);
  assert.equal(w.location.hash, '#learn'); assert.ok(s.menu().includes('My Courses (1)'), 'the same dashboard');
  assert.deepEqual(s.names(), ['open', 'members']);
  assert.match(text(w.$('amblink')), /\/courses\?ref=SA-ABC234$/);
  assert.deepEqual([...s.page().querySelectorAll('.sdk b')].map(text), ['2', '1', '0', '40%']);
  assert.equal(s.page().querySelector('td img'), null, 'names never run as HTML');
  assert.ok(s.page().querySelector('td[data-l=Joined][data-keep]'), 'the website does not hide this date (public/lms/embed.js)');
  w.ambSet('q', 'cyber'); assert.equal(w.document.querySelectorAll('.ambt tbody tr').length, 1);
  w.ambSet('q', ''); w.ambSet('st', 'joined'); assert.match(text(w.$('ambl')), /Bela/); assert.doesNotMatch(text(w.$('ambl')), /Ravi/);
  w.sdTab('mine'); w.sdTab('amb'); await sleep(30);
  assert.deepEqual(s.names(), ['open', 'members'], 'asked for once');
  assert.deepEqual(s.errors, []);
});

test('an ambassador without a course has it in the menu; another student does not', async () => {
  assert.ok((await site({ open: () => good(NILA), courses: [], badge: { ambassadorType: 'student', status: 'active' } })).menu().includes('Ambassador'));
  assert.ok(!(await site({ open: () => good(NILA), courses: [] })).menu().includes('Ambassador'));
});

test('asked for on the website: opens on it, the form sends a request with the student login', async () => {
  const s = await site({ courses: [], next: { t: 'amb', kind: 'faculty' }, open: () => good({ join: { email: EMAIL, fullName: 'Nila K', phone: '9876543210', college: '', joinToken: 'tok' } }) }), w = s.w;
  await sleep(40);
  assert.equal(w.$('amb_k').value, 'faculty'); assert.equal(w.$('amb_n').value, 'Nila K');
  const send = () => w.document.querySelector('.ambf form').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
  send(); assert.match(text(s.page().querySelector('[role=alert]')), /college/); assert.deepEqual(s.names(), ['open']);
  w.$('amb_c').value = 'PSG'; w.$('amb_d').value = 'CSE'; send(); await sleep(60);
  assert.deepEqual({ ...s.calls[1][1] }, { ambassadorType: 'faculty', fullName: 'Nila K', phone: '9876543210', college: 'PSG', department: 'CSE', joinToken: 'tok' });
  assert.match(text(s.page()), /Your request is with InGage/); assert.ok(s.menu().includes('Ambassador'));
  assert.deepEqual(s.errors, []);
});

test('an account of a password: connected once inside the dashboard', async () => {
  const s = await site({ open: (b) => (!b ? bad('email_not_proven', 'x') : b.password == 'Right123' ? good(NILA) : bad('invalid_credentials', 'The email or password is not right.')) }), w = s.w;
  w.sdTab('amb'); await sleep(40);
  assert.equal(w.$('amb_e').value, EMAIL);
  const send = async (pw) => { w.$('amb_w').value = pw; w.document.querySelector('.ambf form').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true })); await sleep(60); };
  await send('nope'); assert.match(text(s.page()), /not right/); assert.equal(w.$('amb_e').value, EMAIL);
  await send('Right123'); assert.match(text(s.page()), /Your referral link/);
  assert.deepEqual(s.errors, []);
});

test('the WhatsApp invitation has the same words as the website page', async () => {
  const s = await site({ open: () => good(NILA) });
  globalThis.window = { location: { origin: 'https://www.ingageedutech.com' } };
  try { for (const a of [NILA, { ...NILA, ambassadorType: 'faculty', college: '' }]) assert.equal(s.w.ambInvite(a), referralMessage(a)); } finally { delete globalThis.window; }
  s.w.sdTab('amb'); await sleep(40);
  const sent = new URL(s.w.document.querySelector('#ambx a[href*="whatsapp"]').href);
  assert.equal(sent.host, 'api.whatsapp.com', 'wa.me breaks emojis'); assert.match(sent.searchParams.get('text'), new RegExp("^🎯 .*I'm " + NILA.fullName + ', Student Ambassador of InGage EduTech', 's'));
});

test('a link with the code of a student, faculty member or coordinator is remembered; other codes are not', () => {
  const kept = (ref) => { globalThis.window = { location: { href: 'https://site.test/courses?ref=' + ref }, history: { replaceState() {} } }; globalThis.document = { cookie: '' }; try { keepReferral(); return document.cookie; } finally { delete globalThis.window; delete globalThis.document; } };
  for (const code of ['SA-ABC234', 'FA-ABC234', 'CA-6YDQPS']) assert.match(kept(code), new RegExp('^ig_ref=' + code + ';'));
  for (const code of ['XA-ABC234', 'CA-1', '']) assert.equal(kept(code), '');
});
