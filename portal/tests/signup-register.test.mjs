// "Sign Up to Continue" on a website course page → sign up → Registration & payment with that course picked;
// QR-only payment picture, Admin login link, dashboards without the scroll-reveal, and the My courses cards.
// No backend here: accounts and data stay in the test browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadSite, sleep } from './helpers.mjs';

const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const EMAIL = 'learner@test.in';
const enr = (ci) => ({ [ci]: { txn: 'T' + ci, inv: 'ING/' + ci, date: '19/11/2026', amt: 4999, list: 4999, pm: 'UPI', done: [] } });

test('Sign Up to Continue: the sign-up opens on Registration & payment, and after sign-up the course is picked', async () => {
  const s = await loadSite({ url: 'https://site.test/#register' }); const w = s.w;
  await sleep(50);
  w.hubSignupFor('Generative AI (GEN AI)'); await sleep(50);
  assert.ok(w.$('lo').classList.contains('on'), 'the log in / sign up dialog is open');
  assert.notEqual(w.$('s3').style.display, 'none', 'on the Sign up step');
  assert.match(text(w.$('lnote')), /registration & payment for Generative AI \(GEN AI\)/);
  w.$('sn').value = 'Priya Raman'; w.$('se').value = 'priya@test.in'; w.$('sph').value = '9876543210';
  w.$('sp').value = 'secret123'; w.$('sp2').value = 'secret123'; w.$('stc').checked = true;
  w.signup(); await sleep(250);
  // a new account is not signed in: the login step opens with the email filled in
  assert.equal(w.US, null, 'not signed in after sign-up');
  assert.notEqual(w.$('s1').style.display, 'none', 'on the Log in step');
  assert.equal(w.$('le').value, 'priya@test.in');
  assert.match(text(w.$('lnote')), /Account created/);
  w.$('lp').value = 'secret123'; w.login(); await sleep(250);
  assert.equal(w.location.hash, '#register');
  const sel = w.$('rg_c');
  assert.ok(sel, 'the fee form');
  assert.equal(sel.value, 'Google Generative AI Program', 'the course is picked');
  assert.equal(w.$('rg_a').value, '499', 'and its fee filled in');
  assert.equal(w.$('rg_n').value, 'Priya Raman', 'name from the new account');
  assert.equal(w.sessionStorage.getItem('sf_regn'), null, 'nothing left waiting');
});

test('Sign Up to Continue when already signed in goes straight to Registration & payment', async () => {
  const s = await loadSite({ url: 'https://site.test/#home' }); const w = s.w;
  w.US = { email: EMAIL, name: 'Test Learner', role: 's' }; w.upd();
  w.hubSignupFor('Google Cloud Computing Foundation (GCCF)'); await sleep(80);
  assert.equal(w.location.hash, '#register');
  assert.ok(!w.$('lo').classList.contains('on'), 'no login dialog');
  assert.equal(w.$('rg_c').value, 'Google Cloud Computing Foundations (GCCF) Program', 'a course is picked');
});

test('course names from the website match the fee form options', async () => {
  const s = await loadSite(); const pick = s.w.hubPickCourse;
  const list = ['Google Cloud Computing Foundations', 'Google Generative AI Program', 'Google Data Analytics Certificate', 'Python Programming'];
  assert.equal(pick(list, 'Python Programming'), 'Python Programming');
  assert.equal(pick(list, 'google data analytics'), 'Google Data Analytics Certificate');
  assert.equal(pick(list, 'Google Cloud Computing Foundation (GCCF)'), 'Google Cloud Computing Foundations');
  assert.equal(pick(list, 'Underwater Basket Weaving'), '');
  assert.equal(pick(list, ''), '');
});

test('the login dialog links to "Admin login"; the payment picture is the QR only', async () => {
  const s = await loadSite(); const w = s.w;
  assert.equal(text(w.$('austaff')), 'Admin login');
  assert.doesNotMatch(w.document.body.innerHTML, /Staff sign-in<\/a>/);
  const jpg = readFileSync(new URL('../public/img/pay-qr.jpg', import.meta.url));
  // JPEG size from the SOF0 marker: the QR-only picture is (about) square
  let i = 2, wd = 0, ht = 0;
  while (i < jpg.length) { const m = jpg[i + 1], len = jpg.readUInt16BE(i + 2); if (m >= 0xc0 && m <= 0xc3) { ht = jpg.readUInt16BE(i + 5); wd = jpg.readUInt16BE(i + 7); break; } i += 2 + len; }
  assert.ok(wd > 300 && Math.abs(wd - ht) < 10, 'square QR picture, got ' + wd + 'x' + ht);
});

test('dashboards show their cards at once (no scroll-reveal) and use the site blue', async () => {
  const s = await loadSite(); const css = (s.w.$('dashlight') || {}).textContent || '';
  assert.match(css, /body\.dash-on \.rv\{opacity:1!important;transform:none!important/);
  assert.match(css, /#0b3272/); // the website navy
  assert.doesNotMatch(css, /#0e7a4f/);
});

test('My courses: full cards with category, status, next lesson, progress and a button', async () => {
  const s = await loadSite({ url: 'https://site.test/#home', storage: { sf_enr: JSON.stringify({ [EMAIL]: Object.assign({}, enr(1), enr(12)) }) } }); const w = s.w;
  w.US = { email: EMAIL, name: 'Test Learner', role: 's' }; w.upd();
  w.location.hash = '#learn'; await sleep(80);
  w.sdTab('mine'); await sleep(40);
  assert.match(text(w.document.querySelector('.sdmh')), /My coursess*2 enrolled · 0 in progress · 0 completed/);
  const cards = [...w.document.querySelectorAll('.sdmine .sdcm')];
  assert.equal(cards.length, 2);
  cards.forEach((c) => {
    assert.ok(c.querySelector('.im'), 'picture');
    assert.match(text(c.querySelector('.sdst')), /Not started/);
    assert.ok(text(c.querySelector('.sdcb small')), 'category');
    assert.match(text(c.querySelector('.sdnl')), /^Next · /);
    assert.match(text(c.querySelector('.sdcf')), /0 of \d+ lessons\s*Start/);
  });
  cards[1].click(); await sleep(40);
  assert.ok(w.document.querySelector('#lw .ug'), 'the card opens the lesson player');
});

test('My courses also shows the InGage + Google program from the student record', async () => {
  const hub = [{ id: 'st1', kind: 'student', deleted: false, status: 'active', data: { email: EMAIL, name: 'Test Learner', course: 'Google Generative AI Program', code: 'ING-0007', status: 'Payment verified' } }];
  const s = await loadSite({ url: 'https://site.test/#home', storage: { sf_hub: JSON.stringify(hub) } }); const w = s.w;
  w.US = { email: EMAIL, name: 'Test Learner', role: 's' }; w.upd();
  w.location.hash = '#learn'; await sleep(80);
  w.sdTab('mine'); await sleep(80);
  const g = w.document.querySelector('.sdgpc');
  assert.ok(g, 'the program card');
  assert.match(text(g), /InGage \+ Google program.*Google Generative AI Program.*ID · ING-0007/);
  assert.ok(g.querySelector('.sdcf .sdbtn'), 'the same footer as the course cards');
  assert.match(text(w.document.querySelector('.sdmh')), /1 enrolled/);
});

test('Admin: a reload keeps the open Career Hub page, with the sidebar, and nothing waits for scrolling', async () => {
  const s = await loadSite({ url: 'https://site.test/#admin', storage: { sf_sess: JSON.stringify({ email: 'admin@local', name: 'Admin', role: 'a' }) }, session: { sf_at: 'husr' } }); const w = s.w;
  await sleep(300);
  assert.equal(w.AT, 'husr');
  assert.ok(w.document.querySelector('#adb > .adl .ads'), 'sidebar');
  assert.deepEqual([...w.document.querySelectorAll('.ads .chip.on')].map(text), ['Users']);
  assert.equal(w.sessionStorage.getItem('sf_at'), 'husr');
  const learn = [...w.document.querySelectorAll('#adg_learn .chip')];
  assert.ok(learn.length >= 10 && learn.every((c) => c.querySelector('svg.dic')), 'Learning items use the same line icons as Career Hub');
  assert.equal(text(learn[0]), 'Overview', 'no emoji in the label');
});
