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
  assert.match(fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8'), /var CFG=\{api:[^\n]*,onlinePay:true\//, 'the live site switches CCAvenue on');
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
    A('mira@x.in', null, '2026-12-12', { method: 'mirp', overallLevel: '', scores: [], personal: { fullName: 'mira', institution: 'PSG College', phone: '9876543210', city: 'Coimbatore' }, profile: { mirpInterest: 'Interested' }, mirp: [{ code: 'mirpRole', text: 'Which job?', answer: 'Maintenance' }] })] } }) });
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
  assert.match(rows().find((r) => r.includes('mira@x.in')), /📞 9876543210.*🏫 PSG College, Coimbatore/, 'phone and college in the table');
  assert.match(text(doc.querySelector('#adb')), /Took the skill assessment \(2\).*Interested in MIRP \(1\).*Enrolled in MIRP \(0\)/);
  w.adPeopleF('mirpi'); await sleep(10);
  assert.deepEqual(rows().map((r) => r.includes('mira@x.in')), [true]);
  let csv; w.csvDl = (name, r) => { csv = [name, r]; };
  w.adPeopleCsv();
  assert.equal(csv[0], 'learners.csv');
  assert.deepEqual(JSON.parse(JSON.stringify([csv[1][1][1], csv[1][1][2], csv[1][1][3], csv[1][1][11], csv[1][1][14], csv[1][1][16]])), ['mira@x.in', '9876543210', 'PSG College', 'MIRP', 'Interested', 'Maintenance']);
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

test('online payment on: course checkout, Fee Payment and packages offer UPI, Card (debit/credit) and Net banking, sent to the server', async () => {
  const s = await loadSite({ storage: LEARN, onlinePay: true }); const w = s.w, sent = [];
  w.payCheckout = (o, cb) => { sent.push(o.method); cb('cancelled'); };
  // course checkout
  const c = w.cxVis().find((x) => !x.soon && +x.f > 0);
  w.sylContinue(c.i); await sleep(20);
  assert.deepEqual([...w.document.querySelectorAll('#ckb .pmt button')].map(text).filter((t) => !/QR/.test(t)), ['📱UPI', '💳Card', '🏦Net banking']);
  w.pm('card'); await sleep(10);
  assert.match(text(w.$('ckb')), /Debit card.*Credit card.*never see or store your card/);
  // the picker shared by Fee Payment and packages
  const box = w.document.createElement('div'); box.innerHTML = w.payPickHtml('tp'); w.document.body.appendChild(box);
  assert.deepEqual([...box.querySelectorAll('.ppo b')].map(text), ['UPI', 'Card', 'Net banking']);
  assert.equal(w.payPickVal('tp'), 'upi');
  assert.equal(box.querySelector('#tp_ct').hidden, true, 'debit/credit only under Card');
  box.querySelector('input[value="card"]').checked = true; w.payPickCard('tp');
  assert.equal(box.querySelector('#tp_ct').hidden, false); assert.equal(w.payPickVal('tp'), 'debit');
  box.querySelector('input[name="tp_c"][value="credit"]').checked = true; assert.equal(w.payPickVal('tp'), 'credit');
  box.querySelector('input[value="netbanking"]').checked = true; assert.equal(w.payPickVal('tp'), 'netbanking');
  assert.deepEqual(s.errors, []);
});

test('Admin → a learner\'s Details: contact, college, education, packages and the forms they sent', async () => {
  const s = await loadSite({ storage: LEARN }); const w = s.w;
  let html = '';
  w.sw = (o) => { html = o.html; const c = w.document.createElement('div'); c.className = 'swal2-html-container'; w.document.body.appendChild(c); return Promise.resolve({}); };
  w.sbOn = () => true;
  w.sbGet = (cb) => cb({ admin: (what, q, done) => Promise.resolve({ data: { learner: { email: 'enr@x.in', fullName: 'Enr' }, isLinked: true, enrollments: [], quizzes: [], certificates: [],
    profile: { fullName: 'Enr K', phone: '9876500000', college: 'PSG College', qualification: 'B.E.', passingYear: '2026', city: 'Coimbatore', signInMethod: 'google' },
    packages: [{ packageName: 'Silver', status: 'active', amountPaid: 4999, paymentMethod: 'UPI', createdAt: '2026-12-01' }],
    forms: [{ type: 'registration', status: 'verified', createdAt: '2026-12-02', details: { college: 'PSG College of Tech', course: 'IoT', amount: 499, txn: 'T1' } }] } }) });
  w.adLearnerDetail('enr@x.in'); await sleep(30);
  const box = w.document.querySelector('.swal2-html-container');
  const t = box.textContent.replace(/\s+/g, ' ');
  assert.match(t, /Details.*Phone ?9876500000.*College ?PSG College.*Qualification ?B\.E\. \(2026\).*Signed in with ?google/);
  assert.match(t, /Packages \(1\).*Silver.*active.*₹4,999.*UPI/);
  assert.match(t, /Forms sent \(1\).*Fee Payment \/ registration.*College ?PSG College of Tech.*Transaction ID ?T1/);
  assert.deepEqual(s.errors, []);
});

test('a staff account signed in with Google (isStaff from the server) opens Admin, never the student skill assessment', async () => {
  const s = await loadSite({}); const w = s.w;
  w.sbUser({ id: 'u1', email: 'Boss@Ingage.in', isStaff: true, role: 'admin', user_metadata: { full_name: 'Boss' }, app_metadata: { provider: 'google' } }, true);
  assert.deepEqual([w.US.email, w.US.role], ['boss@ingage.in', 'a']);
  assert.equal(w.CLOUD.staff, true);
  const l = await loadSite({});
  l.w.sbUser({ id: 'u2', email: 'learner@x.in', isStaff: false, user_metadata: { full_name: 'L' }, app_metadata: { provider: 'google' } }, true);
  assert.deepEqual([l.w.US.email, l.w.US.role], ['learner@x.in', 's'], 'a learner stays a learner');
  // an assessment that opened before the role was known closes for staff, and on #admin
  w.spStart && w.spGate(false);
  assert.equal(w.document.getElementById('spgate'), null);
  assert.deepEqual(s.errors, []);
});


test('live site: no Scan QR anywhere; checkout and Fee Payment pay on CCAvenue (UPI, card, net banking)', async () => {
  assert.doesNotMatch(fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8'), /qrPay\s*:\s*true/, 'the live index does not switch Scan QR on');
  const s = await loadSite({ storage: LEARN, qrPay: false }); const w = s.w;
  w.CFG.upi.id = 'ingage@axis'; // even with a UPI ID set
  assert.equal(w.qrOn(), false); assert.equal(w.qrPic(), '');
  const c = w.cxVis().find((x) => !x.soon);
  w.sylContinue(c.i); await sleep(20);
  assert.deepEqual([...w.document.querySelectorAll('#ckb .pmt button')].map(text), ['📱UPI', '💳Card', '🏦Net banking']);
  w.location.hash = '#register'; await sleep(60);
  const d = w.document;
  assert.equal(d.querySelector('#rgf input[name="rg_m"][value="qr"]'), null, 'no "I already paid" choice');
  assert.equal(d.querySelector('#rgf .rgqr'), null, 'no QR picture');
  // the Fee Payment page in the course checkout look: details + payment method | your order
  assert.ok(d.querySelector('#register .rgck .rgord'), 'checkout layout');
  assert.equal(d.querySelector('#register .crx-side'), null, 'no old side panel');
  assert.deepEqual([...d.querySelectorAll('#rg_pmt button')].map(text), ['📱UPI', '💳Card', '🏦Net banking']);
  w.hubPm('card'); assert.ok(d.querySelector('#rg_pmn input[name="rg_ct"][value="credit"]'), 'debit / credit choice');
  const sel = d.getElementById('rg_c'); const opt = [...sel.options].find((o) => o.value && o.parentNode.label === 'InGage courses');
  sel.value = opt.value; w.hubFee();
  assert.match(text(d.getElementById('rg_ot')), new RegExp(opt.value.replace(/[()]/g, '.')));
  assert.match(text(d.getElementById('rg_sum')), /Course fee.*Taxable value.*Includes GST @ 18%.*Due today/);
  assert.match(text(w.$('rg_b')), /^Pay ₹[\d,]+ securely →$/);
  // Pay without the terms ticked: asked to agree first, nothing sent
  let asked = ''; w.sw = (o) => { asked = o.title; }; let sent = 0; w.payCheckout = () => { sent++; };
  ['rg_n', 'rg_p', 'rg_co', 'rg_e'].forEach((id, i) => { d.getElementById(id).value = ['Mira K', '9876543210', 'PSG College', 'mira@x.in'][i]; });
  w.hubRegister(w.$('rg_b'));
  assert.match(asked, /Terms/); assert.equal(sent, 0);
  let body = null; w.payCheckout = (o) => { body = o; };
  d.getElementById('rg_tc').checked = true; w.hubPm('nb'); w.hubRegister(w.$('rg_b'));
  assert.equal(body.method, 'netbanking'); assert.equal(body.registration.college, 'PSG College');
  assert.deepEqual(s.errors, []);
});
