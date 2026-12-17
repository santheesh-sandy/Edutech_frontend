// Online payment (CCAvenue) switched off (CFG.onlinePay = false), "Payment failed" after coming back from CCAvenue,
// Admin → Skill scores, and a .zip course material the learner downloads. No network: all stubs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadSite, sleep } from './helpers.mjs';

const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const EM = 'r@test.in';
const LEARN = { sf_sess: JSON.stringify({ email: EM, name: 'R Learner', role: 's' }), sf_users: JSON.stringify({ [EM]: { n: 'R Learner', h: '', p: 'email', ph: '9876543210' } }) };

test('online payment off: checkout offers only Scan QR, the fee form only "I already paid"', async () => {
  const s = await loadSite({ storage: LEARN, onlinePay: false }); const w = s.w;
  assert.equal(w.onlinePayOn(), false);
  delete w.CFG.onlinePay; assert.equal(w.onlinePayOn(), false, 'CCAvenue is hidden unless CFG.onlinePay = true');
  assert.doesNotMatch(fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8'), /onlinePay\s*:\s*true/, 'the site does not switch it on');
  w.CFG.upi.id = 'ingage@axis';
  const c = w.cxVis().find((x) => !x.soon);
  w.sylContinue(c.i); await sleep(20);
  assert.deepEqual([...w.document.querySelectorAll('#ckb .pmt button')].map(text), ['🔳Scan QR']);
  assert.doesNotMatch(text(w.$('ckb')), /CCAvenue/);

  w.location.hash = '#register'; await sleep(60);
  assert.equal(w.document.querySelectorAll('#rgf input[name="rg_m"]').length, 0, 'no "Pay online now" choice');
  assert.match(text(w.$('rg_b')), /Submit payment details/);
  assert.deepEqual(s.errors, []);
});

test('coming back from CCAvenue without paying says "Payment failed"; a paid order says nothing', async () => {
  const s = await loadSite({ storage: LEARN, api: { url: 'https://api.test', key: 'k' } }); const w = s.w;
  const shown = []; w.Swal.fire = (o) => { shown.push(o); return Promise.resolve({}); };
  const run = async (status) => {
    w.fetch = () => Promise.resolve({ ok: true, json: () => Promise.resolve({ status }) });
    w.sessionStorage.setItem('sf_ccav_order', JSON.stringify({ id: 'INGTEST123', at: Date.now() }));
    w.payCameBack(); await sleep(30);
    assert.equal(w.sessionStorage.getItem('sf_ccav_order'), null, 'asked only once');
  };
  await run('paid');
  assert.equal(shown.length, 0);
  await run('pending');
  assert.equal(shown.length, 1);
  assert.equal(shown[0].title, 'Payment failed');
});

test('Admin → Skill scores lists each learner\'s latest assessment with the score by area', async () => {
  const s = await loadSite({ storage: LEARN }); const w = s.w;
  const A = (email, pct, at) => ({ email, createdAt: at, overallPercent: pct, overallLevel: pct > 70 ? 'Advanced' : 'Beginner', recommendedPackage: 'silver',
    personal: { fullName: email.split('@')[0], institution: 'Anna University', city: 'Chennai' }, recommendedCourses: [{ courseNumber: 1 }],
    scores: [{ area: 'networking', title: 'Networking', percent: pct, correct: 4, total: 5, selfRating: 3 }] });
  w.sbGet = (cb) => cb({ admin: (what) => { assert.equal(what, 'skills-packages'); return Promise.resolve({ data: { assessments: [A('ram@x.in', 82, '2026-12-10'), A('ram@x.in', 40, '2026-12-01'), A('priya@x.in', 35, '2026-12-05')],
    subscriptions: [{ email: 'ram@x.in', status: 'active', packageName: 'Silver' }] } }); } });
  w.location.hash = '#admin'; w.AT = 'sk';
  assert.match(w.adSkills(), /Loading/);
  await sleep(20);
  const box = w.document.createElement('div'); box.innerHTML = w.adSkills();
  const rows = [...box.querySelectorAll('#adskt tr')].map(text);
  assert.equal(rows.length, 2, 'one row per learner (the newest assessment)');
  assert.match(rows[0], /ram.*82%.*Advanced.*Networking: 82%.*4\/5 right.*Silver.*Bought: Silver/);
  w.adSkillsQ('priya');
  assert.match(text(box.querySelector('#adskt')) || w.adSkills(), /priya/);
  assert.deepEqual(s.errors, []);
});

test('a .zip course material is downloaded, not opened in the page', async () => {
  const s = await loadSite({ storage: LEARN }); const w = s.w;
  const c = w.cxVis().find((x) => !x.soon), orig = w.cf;
  w.cf = (i) => (+i === +c.i ? Object.assign({}, orig(i), { mat: [{ t: 'Lab files', url: 'https://cdn.test/lab-files.zip' }] }) : orig(i));
  const el = w.document.createElement('details'); el.innerHTML = '<summary>Lab files</summary><div class="matb"></div>'; el.open = true; w.document.body.appendChild(el);
  w.matOpen(el, c.i, 0);
  const a = el.querySelector('.matb a[download]');
  assert.ok(a, 'a download button');
  assert.equal(a.getAttribute('href'), 'https://cdn.test/lab-files.zip');
  assert.equal(el.querySelector('.matb iframe'), null);
});
