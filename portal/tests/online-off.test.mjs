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

test('Admin → Learners is one page: each learner once, with the skill assessment and MIRP; no Skill scores or MIRP pages', async () => {
  const s = await loadSite({ storage: LEARN }); const w = s.w, doc = w.document;
  const A = (email, pct, at, x = {}) => ({ email, createdAt: at, overallPercent: pct, overallLevel: pct > 70 ? 'Advanced' : 'Beginner', recommendedPackage: 'silver',
    personal: { fullName: email.split('@')[0] }, profile: { mirpInterest: 'Not interested' }, scores: [{ area: 'networking', title: 'Networking', percent: pct }], ...x });
  w.sbOn = () => true;
  w.sbGet = (cb) => cb({ admin: () => Promise.resolve({ data: { subscriptions: [], assessments: [A(EM, 82, '2026-12-10'), A(EM, 40, '2026-12-01'),
    A('mira@x.in', null, '2026-12-12', { method: 'mirp', overallLevel: '', scores: [], profile: { mirpInterest: 'Interested' }, mirp: [{ code: 'mirpRole', text: 'Which job?', answer: 'Maintenance' }] })] } }) });
  w.US = { email: 'admin@ingage.in', name: 'Admin', role: 'a' }; w.upd();
  w.AT = 'sk'; w.location.hash = '#admin'; await sleep(80);
  assert.equal(w.AT, 'ln', 'an old link to Skill scores opens Learners');
  const menu = text(doc.querySelector('.ads') || doc.querySelector('#adb'));
  assert.doesNotMatch(menu, /Skill scores|🏭 MIRP|\bMIRP\b(?! ·)/);
  await sleep(20); w.adRender(); await sleep(10);
  const rows = () => [...doc.querySelectorAll('#adlt tr')].map(text);
  assert.equal(rows().filter((r) => r.includes(EM)).length, 1, 'one row per learner, the newest assessment');
  assert.match(rows().find((r) => r.includes(EM)), /82%.*Advanced/);
  assert.match(rows().find((r) => r.includes('mira@x.in')), /MIRP route.*Interested.*Maintenance/, 'a learner who only took the assessment is listed too');
  assert.match(text(doc.querySelector('#adb')), /Took the skill assessment \(2\).*Interested in MIRP \(1\).*Enrolled in MIRP \(0\)/);
  w.adPeopleF('mirpi'); await sleep(10);
  assert.deepEqual(rows().map((r) => r.includes('mira@x.in')), [true]);
  let csv; w.csvDl = (name, r) => { csv = [name, r]; };
  w.adPeopleCsv();
  assert.equal(csv[0], 'learners.csv');
  assert.deepEqual(JSON.parse(JSON.stringify([csv[1][1][1], csv[1][1][9], csv[1][1][12], csv[1][1][14]])), ['mira@x.in', 'MIRP', 'Interested', 'Maintenance']);
  // the courses cell is short: a count and % done; each course is folded under "Courses"
  const lines = [['Course A', 8, 149], ['Course B', 0, 120], ['Course C', 1, 160], ['Course D', 0, 37], ['Course E', 0, 2]].map(([t, d, n]) => ({ t, d, n }));
  const orig = w.adLearnRows; w.adLearnRows = () => [{ n: 'Long', e: 'long@x.in', o: '', p: 'Email', st: 'Enrolled', pr: 'x', cs: lines, sc: '—' }];
  w.adPeopleF('all'); await sleep(10);
  const cell = w.$('adlt').querySelector('tr td:nth-child(2)');
  assert.match(text(cell), /^✅ Enrolled\s*5 courses · 2% done\s*Courses\s*Course A 5%\s*Course B 0%/);
  assert.equal(cell.querySelector('details').open, false, 'the list is folded');
  w.adLearnRows = orig;
  w.adSearch('nobody'); assert.match(text(w.$('adlt')), /No learners found/);
  assert.deepEqual(s.errors, []);
});

test('a course given free shows Free (not its price) to that learner; a package course shows Included; others keep the price', async () => {
  const s = await loadSite({ storage: LEARN }); const w = s.w;
  const [a, b, c] = w.cxVis().filter((x) => !x.soon && +x.f > 0);
  w.localStorage.setItem('sf_enr', JSON.stringify({ [EM]: { [a.i]: { amt: 0, pm: 'Free access (Admin)', date: '21/12/2026', done: [] }, [b.i]: { amt: 0, pm: 'Package · Silver', date: '21/12/2026', done: [] } } }));
  w.US = { email: EM, name: 'R Learner', role: 's' };
  const card = (x) => { const d = w.document.createElement('div'); d.innerHTML = w.card(x); return text(d.querySelector('.lxp .cfee')); };
  assert.match(card(a), /^Free ₹[\d,]+ · yours$/);
  assert.match(card(b), /^Included in your package/);
  assert.match(card(c), /^₹[\d,]+ incl\. GST$/);
  assert.equal(w.myFree(c), '');
  w.US = null;
  assert.match(card(a), /incl\. GST/, 'signed out: the price');
});

test('Contact: the message is sent to the server (saved in MongoDB), checked first; a server error is shown', async () => {
  const s = await loadSite({ url: 'https://site.test/#contact' }); const w = s.w, sent = [];
  let answer = { data: { id: 'f1' } };
  w.sbOn = () => true;
  w.sbGet = (cb) => cb({ forms: { send: (b) => { sent.push(b); return Promise.resolve(answer); } } });
  const btn = w.document.querySelector('#contact button.btn');
  assert.match(btn.getAttribute('onclick'), /ctSend/);
  btn.click(); await sleep(10);
  assert.equal(text(w.$('cok')), 'Please enter your name.'); assert.equal(sent.length, 0);
  w.$('cn').value = 'Asha'; w.$('ce').value = 'not-an-email'; w.$('cm').value = 'Hi'; btn.click(); await sleep(10);
  assert.equal(text(w.$('cok')), 'Please enter a valid email address.');
  w.$('ce').value = 'asha@test.in'; btn.click(); await sleep(20);
  assert.deepEqual(JSON.parse(JSON.stringify(sent[0])), { type: 'contact', subject: 'Contact – Asha', page: '/#contact', fields: { Name: 'Asha', Email: 'asha@test.in', Message: 'Hi' } });
  assert.match(text(w.$('cok')), /Thanks!/); assert.equal(w.$('cn').value, '', 'the form is cleared');
  answer = { error: { message: 'Too many submissions. Please try again in a few minutes.' } };
  w.$('cn').value = 'Asha'; w.$('ce').value = 'asha@test.in'; w.$('cm').value = 'Again'; btn.click(); await sleep(20);
  assert.equal(text(w.$('cok')), 'Too many submissions. Please try again in a few minutes.'); assert.equal(w.$('cm').value, 'Again', 'kept to try again');
  assert.deepEqual(s.errors, []);
});
