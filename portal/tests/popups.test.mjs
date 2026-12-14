// SweetAlert popups for sign-in / sign-up messages and the public forms, and the picture on the InGage + Google
// program card in My courses. No backend here: everything stays in the test browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadSite, sleep } from './helpers.mjs';

const spy = (w) => { const calls = []; w.Swal.fire = (o) => { calls.push(o); return Promise.resolve({ isConfirmed: true }); }; return calls; };

test('sign-in / sign-up errors open a popup and keep the red line in the form', async () => {
  const s = await loadSite(); const w = s.w, calls = spy(w);
  w.err('Incorrect email or password.');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].icon, 'error');
  assert.match(calls[0].html, /Incorrect email or password/);
  assert.equal(w.$('er').style.display, 'flex', 'the inline message stays');
  w.err('Please enter a valid email address.');
  assert.equal(calls[1].icon, 'warning', 'missing or wrong input is a warning');
  w.err('');
  assert.equal(calls.length, 2, 'clearing the message opens nothing');
  assert.equal(w.$('er').style.display, 'none');
});

test('sign-in success notes (confirmation email, password reset) open a popup too', async () => {
  const s = await loadSite(); const w = s.w, calls = spy(w);
  w.okMsg('lnote', '✅ Account created. We sent a confirmation link to <b>a@b.in</b>.');
  assert.equal(calls[0].icon, 'success');
  assert.equal(calls[0].title, 'Done');
  assert.doesNotMatch(calls[0].html, /^✅/);
  w.okMsg('fpm', '📧 If an account exists for <b>a@b.in</b>, a reset link is on its way.');
  assert.equal(calls[1].title, 'Check your email');
});

test('the code that builds the forms shows a success popup after each submit', () => {
  const hub = readFileSync(new URL('../public/hub-forms.js', import.meta.url), 'utf8');
  const reg = readFileSync(new URL('../public/career-hub.js', import.meta.url), 'utf8');
  assert.match(hub, /Registration submitted/);
  assert.match(hub, /Assessment submitted/);
  assert.match(hub, /Please answer every required question[\s\S]*crNext|crNext[\s\S]*Please answer every required question/);
  assert.match(reg, /Payment details submitted/);
});

test('My courses: the InGage + Google program card shows the program picture', async () => {
  const s = await loadSite({ url: 'https://site.test/#home' }); const w = s.w;
  w.US = { email: 'learner@test.in', name: 'Test Learner', role: 's' }; w.upd();
  w.hubMyStudent = (cb) => cb({ course: 'Google Generative AI Program', status: 'Enrolled', code: 'ING-000001' });
  w.location.hash = '#learn'; await sleep(80);
  w.sdTab('mine'); await sleep(80);
  const img = w.document.querySelector('.sdgpc .im img');
  assert.ok(img, 'a picture on the card');
  assert.match(img.getAttribute('src'), /\/assets\/courses\/gcp-genai\.jpg$/);
  assert.ok(w.document.querySelector('.sdgpc .im svg'), 'the globe stays underneath when the picture cannot load');
});
