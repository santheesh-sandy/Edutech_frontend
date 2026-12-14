// Social sign-in: Google is the only provider. Its settings (/auth/v1/login-options) are asked for when someone clicks it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSite, sleep } from './helpers.mjs';

const SB = { url: 'https://sb.test', key: 'anon-test' };
async function site(answer) {
  const calls = [];
  const s = await loadSite({ api: SB, net: async (u, o) => {
    if (!u.endsWith('/auth/v1/login-options')) return null;
    calls.push(u);
    assert.equal(o.headers.apikey, SB.key, 'sends the public anon key');
    return { ok: !!answer, status: answer ? 200 : 500, json: async () => answer || {}, text: async () => JSON.stringify(answer || {}) };
  } });
  return { ...s, calls };
}

test('opening log in and sign up shows only Google and asks the server nothing', async () => {
  const s = await site({ googleClientId: 'g1' });
  await sleep(50); s.w.showLogin(); s.w.step(3); s.w.step(1); s.w.adminLogin(); await sleep(30);
  const shown = [...s.w.document.querySelectorAll('.au-soc .sb')].filter((b) => b.style.display != 'none').map((b) => b.getAttribute('onclick'));
  assert.equal(shown.length, 2, 'one Google button in log in and one in sign up');
  assert.ok(shown.every((x) => /Google/.test(x)), 'only Google shown: ' + shown);
  assert.deepEqual(s.calls, []);
  assert.deepEqual(s.errors, []);
});

test('a click on Google asks once; while Google is off it shows a clear message', async () => {
  const s = await site({ googleClientId: null });
  await sleep(50); s.w.showLogin();
  s.w.social('Google'); await sleep(40);
  assert.match(s.w.$('er').textContent, /Google sign-in is being set up.*email/);
  s.w.social('Google'); await sleep(40);
  assert.equal(s.calls.length, 1, 'the answer is kept');
});

test('a click on Google opens Google with the client ID of the server', async () => {
  const s = await site({ googleClientId: 'client-1' });
  let opened = null;
  s.w.google = { accounts: { oauth2: { initTokenClient: (o) => { opened = o.client_id; return { requestAccessToken() {} }; } } } };
  const add = s.w.Node.prototype.appendChild; // Google's script "loads" at once
  s.w.Node.prototype.appendChild = function (n) { if (n.tagName === 'SCRIPT' && /accounts\.google/.test(n.src)) { setTimeout(() => n.onload && n.onload(), 0); return n; } return add.call(this, n); };
  await sleep(50); s.w.showLogin();
  s.w.social('Google'); await sleep(60);
  assert.equal(opened, 'client-1');
});

test('if the server cannot be read, Google can be tried again', async () => {
  const s = await site(null);
  await sleep(50); s.w.showLogin();
  s.w.social('Google'); await sleep(40); s.w.social('Google'); await sleep(40);
  assert.equal(s.calls.length, 2);
  assert.ok(s.w.$('er').textContent, 'a message is shown');
});
