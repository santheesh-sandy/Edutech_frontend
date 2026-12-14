// A signed-in person gets the dashboard of their own role; a login the server no longer accepts asks to log in again
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSite, sleep } from './helpers.mjs';

const email = 'r@test.in', api = { url: 'https://api.test', key: 'k' };
const sess = (role) => ({ sf_sess: JSON.stringify({ email, name: 'Ravi', role }) });
const login = (secs, isStaff = false) => ({ 'ingage-auth': JSON.stringify({ token_type: 'cookie', expires_at: Math.floor(Date.now() / 1000) + secs, user: { id: 'u1', email, isStaff, user_metadata: {} } }) });
const answer = (status, j) => ({ ok: status < 400, status, text: async () => JSON.stringify(j), json: async () => j });

test('a learner who opens #admin gets My Learning; staff who open #learn get Admin', async () => {
  for (const [role, asked, want] of [['s', '#admin', '#learn'], ['a', '#learn', '#admin'], ['s', '#learn', '#learn'], ['a', '#admin', '#admin'], ['s', '#courses', '#courses']]) {
    const s = await loadSite({ url: 'https://site.test/' + asked, storage: sess(role) });
    await sleep(60);
    assert.equal(s.w.location.hash, want, role + ' ' + asked);
    assert.ok(!s.w.$('lo').classList.contains('on'), 'no log in form for a signed-in person');
    s.w.location.hash = asked; await sleep(60); // the same from inside the portal
    assert.equal(s.w.location.hash, want, role + ' ' + asked + ' inside');
    assert.deepEqual(s.errors, []);
  }
});

test('a visitor still gets the log in form', async () => {
  for (const h of ['#learn', '#admin']) {
    const s = await loadSite({ url: 'https://site.test/' + h }); await sleep(40);
    assert.equal(s.w.location.hash, '#landing'); assert.ok(s.w.$('lo').classList.contains('on'));
  }
});

async function withServer(secs, state) {
  const asked = [];
  const net = async (u, o) => {
    asked.push((o.method || 'GET') + ' ' + u.replace(api.url, ''));
    if (u.endsWith('/refresh-session')) {
      if (state.offline) throw new Error('offline');
      if (!state.renew) return answer(401, { message: 'Invalid Refresh Token' });
      state.valid = true; return answer(200, { expiresIn: 3600, expiresAt: Math.floor(Date.now() / 1000) + 3600, user: { id: 'u1', email, isStaff: false, details: {} } });
    }
    if (state.offline) throw new Error('offline');
    if (u.endsWith('/learner-dashboard')) return state.valid ? answer(200, { data: { profile: null, progress: null, payments: [], student: null } }) : answer(401, { message: 'Sign in required' });
    return answer(200, u.includes('course-catalog') ? [] : { data: [] });
  };
  const s = await loadSite({ url: 'https://site.test/#learn', storage: { ...sess('s'), ...login(secs) }, api, net });
  await sleep(250);
  return { s, asked };
}

test('login ended on the server: the learner is logged out and asked to log in again', async () => {
  for (const secs of [-60, 3000]) { // token run out / refused although it looked fine
    const { s } = await withServer(secs, {});
    assert.equal(s.w.US, null); assert.equal(JSON.parse(s.w.localStorage.getItem('sf_sess')), null);
    assert.ok(s.w.$('lo').classList.contains('on')); assert.match(s.w.$('lnote').textContent, /login has ended/);
  }
});

test('a token the server refuses is renewed once and the dashboard stays', async () => {
  const { s, asked } = await withServer(3000, { renew: true });
  assert.equal(s.w.US.email, email); assert.equal(s.w.location.hash, '#learn');
  assert.equal(asked.filter((x) => x.endsWith('/refresh-session')).length, 1);
  assert.equal(asked.filter((x) => x.endsWith('/learner-dashboard')).length, 2);
});

test('no connection never logs anyone out', async () => {
  const { s } = await withServer(-60, { offline: true });
  assert.equal(s.w.US.email, email); assert.equal(s.w.location.hash, '#learn');
});

test('a normal log out shows no "login has ended" note', async () => {
  const { s } = await withServer(3000, { valid: true });
  s.w.doLogout(); await sleep(60);
  assert.equal(s.w.US, null); assert.ok(!/has ended/.test(s.w.$('lnote').textContent));
  assert.equal(s.w.location.hash, '#landing');
});
