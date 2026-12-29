// Online payment (CCAvenue) switched off (CFG.onlinePay = false), "Payment failed" after coming back from CCAvenue,
// Admin → Learners and Payments, and a .zip course material the learner downloads. No network: all stubs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadSite, sleep } from './helpers.mjs';

const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const EM = 'r@test.in';
const LEARN = { sf_sess: JSON.stringify({ email: EM, name: 'R Learner', role: 's' }), sf_users: JSON.stringify({ [EM]: { n: 'R Learner', h: '', p: 'email', ph: '9876543210' } }) };

test('online payment off: the checkout and the fee form say so with the WhatsApp number, no QR', async () => {
  const s = await loadSite({ storage: LEARN, onlinePay: false }); const w = s.w;
  assert.equal(w.onlinePayOn(), false);
  delete w.CFG.onlinePay; assert.equal(w.onlinePayOn(), false, 'CCAvenue is hidden unless CFG.onlinePay = true');
  assert.match(fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8'), /var CFG=\{api:[^\n]*,onlinePay:true\//, 'the live site switches CCAvenue on');
  const c = w.cxVis().find((x) => !x.soon);
  w.sylContinue(c.i); await sleep(20);
  assert.match(text(w.$('ckb')), /Online payment is not available right now.*WhatsApp 99416 56492/);
  assert.doesNotMatch(text(w.$('ckb')), /Scan QR/);

  w.location.hash = '#register'; await sleep(60);
  let said = ''; w.sw = (o) => { said = o.title + ' ' + o.text; };
  const sel = w.$('rg_c'); sel.value = c.t; w.hubFee();
  Object.entries({ rg_f: 'Mira', rg_l: 'K', rg_p: '9876543210', rg_e: 'mira@x.in', rg_ad: '1 Main Street', rg_z: '600001' }).forEach(([k, v]) => { if (!w.$(k).readOnly) w.$(k).value = v; }); w.placeSet('rg_s', 'rg_cy', 'Tamil Nadu', 'Chennai');
  w.hubRegister(w.$('rg_b'));
  assert.match(said, /not available right now.*99416 56492/);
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
  assert.match(rows().find((r) => r.includes('mira@x.in')), /PSG College.*Coimbatore.*No course yet.*MIRP route.*Interested/, 'a learner who only took the assessment is listed too');
  assert.equal(doc.querySelectorAll('#adlt details, #adlt .hbdel').length, 0, 'the list is one short line per learner');
  // a click opens the learner on a page of their own
  [...doc.querySelectorAll('#adlt tr')].find((r) => r.dataset.e == 'mira@x.in').click(); await sleep(20);
  assert.equal(doc.querySelector('#adlt'), null, 'the list makes room for the learner');
  assert.match(text(doc.querySelector('.lrp')), /mira.*9876543210.*PSG College.*Edit.*Delete.*Details.*Courses.*Skill assessment.*Payments/);
  w.adLearnerTab('skill'); await sleep(10);
  assert.match(text(doc.querySelector('.lrp')), /MIRP route.*MIRP interest ?Interested.*Which job\? ?Maintenance/);
  assert.equal(doc.querySelector('.lrpx').getAttribute('aria-label'), 'Close');
  doc.querySelector('.lrpx').click(); await sleep(10);
  assert.equal(rows().length, 2, 'back to all learners');
  assert.match(text(doc.querySelector('.adnums')), /Total learners ?2.*Learning ?0.*Completed ?0.*No course yet ?2.*MIRP interested ?1.*Testing ?0/);
  // status and the Filters panel
  w.adPeopleSet('f', 'learn'); assert.match(rows().join(), /No learner matches/); w.adPeopleSet('f', 'all');
  w.adPeopleSet('open', true); assert.equal(doc.querySelectorAll('.adflt select').length, 3);
  w.adPeopleSet('lv', 'Advanced'); assert.deepEqual(rows().map((r) => r.includes(EM)), [true]);
  w.adPeopleSet('col', 'PSG College'); assert.match(rows().join(), /No learner matches/);
  [...doc.querySelectorAll('.adflt button')].find((b) => /Clear/.test(b.textContent)).click(); assert.equal(rows().length, 2);
  // the last to register comes first, whatever the order they arrive in
  const order = () => [...doc.querySelectorAll('#adlt tr')].map((r) => r.dataset.e);
  const reg = (mine, old) => { const u = w.ld('sf_users', {}); u[EM] = { ...u[EM], reg: mine }; u['old@x.in'] = { n: 'Old', h: '', p: 'email', reg: old }; w.sv('sf_users', u); w.adRender(); };
  reg('2026-12-24T06:00:00Z', '2026-12-01T06:00:00Z'); assert.deepEqual(order(), [EM, 'mira@x.in', 'old@x.in']);
  reg('2026-12-02T06:00:00Z', '2026-12-23T06:00:00Z'); assert.deepEqual(order(), ['old@x.in', 'mira@x.in', EM]);
  { const u = w.ld('sf_users', {}); delete u['old@x.in']; w.sv('sf_users', u); w.adRender(); }
  // sort by name, both ways
  const first = () => doc.querySelector('#adlt tr').dataset.e;
  w.adPeopleSort('n'); const a1 = first(); w.adPeopleSort('n'); assert.notEqual(first(), a1);
  // the ⋯ menu of a row does not open the learner; View details does
  doc.querySelector('#adlt tr .addt').click(); assert.ok(doc.querySelector('#adlt'));
  assert.deepEqual([...doc.querySelectorAll('#admenu button')].map(text), ['View details', 'Edit', 'Delete']);
  doc.querySelector('#admenu button').click(); assert.ok(doc.querySelector('.lrp')); assert.equal(doc.querySelector('#admenu'), null);
  doc.querySelector('.lrpx').click();
  // ticked learners: exported on their own
  let picked; w.csvDl = (n, r) => { picked = r; };
  doc.querySelector('#adlt tr[data-e="mira@x.in"] input').click();
  assert.match(text(doc.querySelector('.adsel')), /1 selected/); assert.ok(doc.querySelector('#adlt'), 'a tick does not open the learner');
  w.adPeopleCsv(true); assert.deepEqual([picked.length, picked[1][2]], [2, 'mira@x.in']);
  w.adPeopleTick(); assert.equal(doc.querySelector('.adsel'), null);
  w.adPeopleF('mirpi'); await sleep(10);
  assert.deepEqual(rows().map((r) => r.includes('mira@x.in')), [true]);
  let csv; w.csvDl = (name, r) => { csv = [name, r]; };
  w.adPeopleCsv();
  assert.equal(csv[0], 'learners.csv');
  assert.deepEqual(JSON.parse(JSON.stringify(['Email', 'Phone', 'College', 'Assessment route', 'MIRP interest', 'Job interest'].map((h) => csv[1][1][csv[1][0].indexOf(h)]))), ['mira@x.in', '9876543210', 'PSG College', 'MIRP', 'Interested', 'Maintenance']);
  // the courses cell is short: a count and % done
  const lines = [['Course A', 8, 149], ['Course B', 0, 120], ['Course C', 1, 160], ['Course D', 0, 37], ['Course E', 0, 2]].map(([t, d, n]) => ({ t, d, n }));
  const orig = w.adLearnRows; w.adLearnRows = () => [{ n: 'Long', e: 'long@x.in', o: '', p: 'Email', st: 'Enrolled', pr: 'x', cs: lines, sc: '—' }];
  w.adPeopleF('all'); await sleep(10);
  const cell = w.$('adlt').querySelector('tr[data-e="long@x.in"] td:nth-child(4)');
  assert.match(text(cell), /^5 courses\s*2%$/);
  // 10 on a page, numbered pages
  w.adLearnRows = () => Array.from({ length: 95 }, (_, i) => ({ n: 'P' + i, e: 'p' + i + '@x.in', o: '', p: 'Email', st: '', pr: '', cs: [], sc: '—' }));
  w.adPeopleF('all'); await sleep(10);
  assert.equal(rows().length, 10); assert.match(text(doc.querySelector('.adpg')), /Showing 1–10 of 97.*1 ?2 ?… ?10/);
  w.adPeoplePg(9); assert.match(text(doc.querySelector('.adpg')), /Showing 91–97 of 97/); assert.equal(rows().length, 7);
  w.adLearnRows = orig;
  w.adSearch('nobody'); assert.match(text(w.$('adlt')), /No learner matches/);
  assert.deepEqual(s.errors, []);
});

test('a paid course given free by Admin still shows its price; only a fee-0 course shows Free; a package course shows Included', async () => {
  const s = await loadSite({ storage: LEARN }); const w = s.w;
  const [a, b, c] = w.cxVis().filter((x) => !x.soon && +x.f > 0);
  w.localStorage.setItem('sf_enr', JSON.stringify({ [EM]: { [a.i]: { amt: 0, pm: 'Free access (Admin)', date: '21/12/2026', done: [] }, [b.i]: { amt: 0, pm: 'Package · Silver', date: '21/12/2026', done: [] } } }));
  w.US = { email: EM, name: 'R Learner', role: 's' };
  const card = (x) => { const d = w.document.createElement('div'); d.innerHTML = w.card(x); return text(d.querySelector('.lxp .cfee')); };
  assert.match(card(a), /^₹[\d,]+ incl\. GST$/);
  assert.doesNotMatch(w.cvHtml(a.i), /🎁/, 'course page: the price too');
  assert.equal(card(Object.assign({}, a, { f: 0 })), 'Free');
  assert.match(card(b), /^Included in your package/);
  assert.match(card(c), /^₹[\d,]+ incl\. GST$/);
  assert.equal(w.myFree(c), '');
  w.US = null;
  assert.match(card(a), /incl\. GST/, 'signed out: the price');
});

test('Admin → Learners: an account with only courses given by Admin is under Testing, not in the learner numbers', async () => {
  const s = await loadSite({ storage: LEARN }); const w = s.w, doc = w.document;
  w.US = { email: 'admin@ingage.in', name: 'Admin', role: 'a' }; w.upd(); w.AT = 'ln'; w.location.hash = '#admin'; await sleep(80);
  const c = w.cxVis().filter((x) => !x.soon && +x.f > 0), given = { amt: 0, pm: 'Free access (Admin)', date: '21/12/2026', done: [] }, paid = { amt: 500, pm: 'UPI', date: '21/12/2026', done: [] };
  const us = {}; ['tester', 'buyer', 'both', 'fresh'].forEach((n) => { us[n + '@x.in'] = { n, h: '' }; });
  w.localStorage.setItem('sf_users', JSON.stringify(us));
  w.localStorage.setItem('sf_enr', JSON.stringify({ 'tester@x.in': { [c[0].i]: given, [c[1].i]: given }, 'buyer@x.in': { [c[0].i]: paid }, 'both@x.in': { [c[0].i]: paid, [c[1].i]: given } }));
  w.eval("AT='ln'"); w.adRender(); await sleep(10);
  const mails = () => [...doc.querySelectorAll('#adlt tr[data-e]')].map((r) => r.dataset.e).sort();
  assert.match(text(doc.querySelector('.adnums')), /Total learners ?3.*Learning ?2.*Completed ?0.*No course yet ?1.*MIRP interested ?0.*Testing ?1/);
  assert.deepEqual(mails(), ['both@x.in', 'buyer@x.in', 'fresh@x.in']);
  doc.querySelector('.adnum.test').click(); await sleep(10);
  assert.deepEqual(mails(), ['tester@x.in']); assert.equal(text(doc.querySelector('#adlt .adst')), 'Testing');
  w.adPeopleF('all'); w.adSearch('tester'); assert.deepEqual(mails(), ['tester@x.in'], 'a search still finds it'); w.adSearch('');
  w.adLearnerDetail('tester@x.in'); await sleep(10); assert.match(text(doc.querySelector('.lrpn')), /tester ?Testing/);
  assert.equal(w.adData().stu, 3);
  assert.deepEqual(s.errors, []);
});

test('a package payment: the invoice and Admin → Payments show what was paid, once for all its courses, never ₹0', async () => {
  const s = await loadSite({ storage: LEARN }); const w = s.w;
  const [a, b, c] = w.cxVis().filter((x) => !x.soon && +x.f > 0);
  const pk = { inv: 'ING/2026-27/1007', txn: 'T7', amt: 2499, list: 4999, cp: 'MIRPDECLAUNCH', packageCode: 'silver', packageName: 'Silver', pm: 'Package · Silver', date: '22/12/2026', done: [], bill: { name: 'Prabha K', phone: '9000000000', addr: '4 Main St', city: 'Madurai', state: 'Tamil Nadu', pin: '625008' } };
  w.localStorage.setItem('sf_enr', JSON.stringify({ [EM]: { [a.i]: pk, [b.i]: pk, [c.i]: { inv: 'ING/2026-27/1008', amt: 500, list: 500, pm: 'UPI', date: '22/12/2026', done: [] } } }));
  let html = ''; w.open = () => ({ document: { write: (h) => { html += h; }, close() {} }, focus() {}, print() {} });
  w.rcpt(EM, a.i);
  const d = w.document.createElement('div'); d.innerHTML = html.replace(/^[\s\S]*<body[^>]*>/, ''); const t = text(d);
  assert.match(t, /Billed to ?Prabha K.*9000000000.*4 Main St, Madurai, Tamil Nadu, 625008/);
  assert.ok(t.includes('Silver package: ') && t.includes(a.t) && t.includes(b.t) && !t.includes(c.t), t);
  assert.match(t, /List price ?₹4,999\.00 ?Discount \(MIRPDECLAUNCH\) ?− ₹2,500\.00 ?Taxable value ?₹2,117\.80 ?CGST @ 9% ?₹190\.60 ?SGST @ 9% ?₹190\.60 ?Total paid ?₹2,499\.00/);
  w.CLOUD.feePays = [{ orderNumber: 'P9', email: 'new@x.in', courseTitle: 'Gold package', amount: 6999, invoiceNumber: 'ING/2026-27/1009', paymentMethod: 'CCAvenue · UPI', isPackage: true, paidAt: '2026-12-22' }];
  const pays = w.adPays();
  assert.deepEqual([...pays.map((p) => +p.x.amt)].sort(), [2499, 500, 6999].sort(), 'one payment for the two courses of the package');
  assert.equal(w.adData().rev, 9998); assert.equal(w.adData().all.length, 4);
  // a course given by Admin: the learner has it, Admin does not count it as an enrolment or a payment
  const count = () => { w.eval("AT='ov'"); w.adRender(); return [...w.document.querySelectorAll('#adb .card')].map(text).find((x) => /Enrollments$/.test(x)); };
  if (!w.document.getElementById('adb')) w.document.body.insertAdjacentHTML('beforeend', '<div id="adb"></div>');
  assert.equal(count(), '4Enrollments');
  const en = JSON.parse(w.localStorage.getItem('sf_enr')); en['given@x.in'] = { [a.i]: { amt: 0, pm: 'Free access (Admin)', date: '22/12/2026', done: [] } };
  w.localStorage.setItem('sf_enr', JSON.stringify(en));
  assert.equal(count(), '4Enrollments'); assert.equal(w.adData().all.length, 5); assert.equal(w.adPays().length, 3);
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

test('online payment on: the course checkout offers UPI, Card (debit/credit) and Net banking', async () => {
  const s = await loadSite({ storage: LEARN, onlinePay: true }); const w = s.w;
  // course checkout
  const c = w.cxVis().find((x) => !x.soon && +x.f > 0);
  w.sylContinue(c.i); await sleep(20);
  assert.deepEqual([...w.document.querySelectorAll('#ckb .pmt button')].map(text), ['📱UPI', '💳Card', '🏦Net banking']);
  w.pm('card'); await sleep(10);
  assert.match(text(w.$('ckb')), /Debit card.*Credit card.*never see or store your card/);
  assert.deepEqual(s.errors, []);
});

test('Admin → a learner\'s Details: contact, college, education, packages and the forms they sent', async () => {
  const s = await loadSite({ storage: LEARN }); const w = s.w;
  w.US = { email: 'admin@ingage.in', name: 'Admin', role: 'a' }; w.upd(); w.location.hash = '#admin'; await sleep(60);
  w.sbOn = () => true;
  w.sbGet = (cb) => cb({ admin: (what, q, done) => Promise.resolve({ data: { learner: { email: 'enr@x.in', fullName: 'Enr' }, isLinked: true, enrollments: [], quizzes: [], certificates: [],
    profile: { fullName: 'Enr K', phone: '9876500000', college: 'PSG College', qualification: 'B.E.', passingYear: '2026', city: 'Coimbatore', signInMethod: 'google', photo: 'data:image/jpeg;base64,/9j/4AAQ', hoursPerWeek: '6', updatedAt: '2026-12-22' },
    packages: [{ packageName: 'Silver', status: 'active', amountPaid: 4999, paymentMethod: 'UPI', createdAt: '2026-12-01' }],
    forms: [{ type: 'fee-payment', isOpened: true, createdAt: '2026-12-02', details: { college: 'PSG College of Tech', course: 'IoT', amount: 499, transactionId: 'T1' } }] } }) });
  const row = { n: 'Enr', e: 'enr@x.in', s: 'learn', cs: [] };
  const show = async (tab) => { w.adLearnerTab(tab); w.adLearnerPage(row, 'Learning', ''); await sleep(20); const b = w.document.createElement('div'); b.innerHTML = w.adLearnerPage(row, 'Learning', ''); return b.textContent.replace(/\s+/g, ' '); };
  w.AT = 'ln'; w.adLearnerOpen('enr@x.in');
  let t = await show('about');
  assert.match(t, /Details.*Phone ?9876500000.*College ?PSG College.*Qualification ?B\.E\. \(2026\).*Signs in with ?google/);
  assert.match(t, /Hours per week ?6.*Profile updated/);
  assert.match(w.adLearnerPage(row, 'Learning', ''), /<img class="lrpav" src="data:image\/jpeg;base64,\/9j\/4AAQ"/, 'the photo the learner added');
  t = await show('pay');
  assert.match(t, /Packages \(1\).*Silver.*₹4,999.*active.*UPI/);
  assert.match(t, /Fee Payment form \(1\).*IoT.*Course opened.*College ?PSG College of Tech.*Transaction ID ?T1/);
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
  assert.doesNotMatch(fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8'), /Scan QR|qr-pay|qrPay/);
  const s = await loadSite({ storage: LEARN }); const w = s.w;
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
  assert.equal(w.$('rg_co'), null, 'the college of a signed-in learner is in their profile'); assert.ok(w.$('rg_e').readOnly && w.$('rg_e').closest('[data-keep]'), 'the site keeps the e-mail visible here');
  ['rg_f', 'rg_l', 'rg_p'].forEach((id, i) => { d.getElementById(id).value = ['Mira', 'K', '9876543210'][i]; });
  w.sw = (o) => { asked = o.title + ' ' + (o.text || ''); };
  w.hubRegister(w.$('rg_b')); assert.match(asked, /complete your address, state and city/, 'the billing address is needed, like in the course checkout');
  w.$('rg_ad').value = '1 Main Street'; w.placeSet('rg_s', 'rg_cy', 'Tamil Nadu', 'Chennai'); w.$('rg_z').value = '600001';
  w.$('rg_g').click(); assert.ok(w.$('rg_gn'), 'company and GSTIN boxes');
  w.hubRegister(w.$('rg_b')); assert.match(asked, /company or college name/);
  w.$('rg_gc').value = 'ABC Pvt Ltd'; w.$('rg_gn').value = '33abcde1234f1z5';
  w.hubRegister(w.$('rg_b'));
  assert.match(asked, /Terms/); assert.equal(sent, 0);
  let body = null; w.payCheckout = (o) => { body = o; };
  d.getElementById('rg_tc').checked = true; w.hubPm('nb'); w.hubRegister(w.$('rg_b'));
  assert.equal(body.method, 'netbanking'); assert.equal(body.registration.name, 'Mira K');
  assert.deepEqual([body.billing.city, body.billing.pin, body.billing.co, body.billing.gstin], ['Chennai', '600001', 'ABC Pvt Ltd', '33ABCDE1234F1Z5']);
  assert.deepEqual(s.errors, []);
});

test('Admin lists show 10 rows a page: MCQ results, doubts and payment errors', async () => {
  const s = await loadSite({}); const w = s.w, d = w.document;
  w.US = { email: 'admin@ingage.in', name: 'Admin', role: 'a' }; w.upd();
  w.localStorage.setItem('sf_lms', JSON.stringify({ 'a@x.in': { doubts: Array.from({ length: 23 }, (_, i) => ({ q: 'Question no ' + (i + 1), d: '1/1/2026' })) } }));
  w.AT = 'mcq'; w.location.hash = '#admin'; await sleep(80);
  const pg = () => text(d.querySelector('.hbpg')), rows = () => d.querySelectorAll('#adb .tw tbody tr').length;
  assert.equal(rows(), 10); assert.match(pg(), /Showing 1–10 of \d+← PreviousPage 1 of \d+Next →/);
  const first = text(d.querySelector('#adb .tw tbody tr'));
  w.adPgGo('t', 1); assert.match(pg(), /Page 2 of/); assert.notEqual(text(d.querySelector('#adb .tw tbody tr')), first);
  w.adPgGo('t', 99); assert.ok([...d.querySelectorAll('.hbpg button')].pop().disabled, 'Next is off on the last page');
  w.AT = 'dbt'; w.adRender(); assert.match(pg(), /1–10 of 23.*Page 1 of 3/); assert.equal((text(d.querySelector('#adb')).match(/Question no/g) || []).length, 10);
  // payment errors: the pages of what was read, without asking the server again
  let asked = 0; w.sbOn = () => true;
  w.sbGet = (cb) => cb({ admin: () => { asked++; return Promise.resolve({ error: null, data: { total: 25, data: Array.from({ length: 25 }, (_, i) => ({ createdAt: '2026-12-20T10:00:00Z', stage: 'checkout', message: 'Problem ' + (i + 1) + '.' })) } }); } });
  w.AT = 'perr'; w.adRender(); await sleep(60);
  assert.equal(rows(), 10); assert.match(pg(), /1–10 of 25.*Page 1 of 3/); const n = asked;
  w.adPgGo('perr', 2); assert.equal(rows(), 5); assert.match(text(d.querySelector('#adperr')), /Problem 25\./); assert.equal(asked, n);
  assert.deepEqual(s.errors, []);
});

test('Admin: Overview has no course table or link cards; Payments lists a fee paid before signing up, nothing to approve', async () => {
  const s = await loadSite({}); const w = s.w;
  w.US = { email: 'admin@ingage.in', name: 'Admin', role: 'a' }; w.upd(); w.AT = 'ov'; w.location.hash = '#admin'; await sleep(80);
  w.eval(fs.readFileSync(new URL('../../public/lms/flow.js', import.meta.url), 'utf8')); await sleep(80); w.adRender(); await sleep(30);
  const main = w.document.querySelector('.adm').textContent;
  assert.match(main, /Welcome, Admin!/); assert.match(main, /Recent Enrollments/);
  assert.doesNotMatch(main, /Manage courses|LMS · Google Courses|QR payments/);
  w.CLOUD.feePays = [{ orderNumber: 'INGX1', email: 'Mira@x.in', fullName: 'Mira K', courseTitle: 'Google Generative AI Program', amount: 499, trackingId: 'TRK77', paymentMode: 'UPI', paidAt: '2026-12-20T10:00:00Z', isWaiting: true }];
  w.AT = 'pay'; w.adRender(); await sleep(30);
  const pay = text(w.document.querySelector('.adm'));
  assert.match(pay, /Mira K.*Google Generative AI Program.*499/); assert.doesNotMatch(pay, /Approve|Reject|to check/);
  assert.match(pay, /Invoice after first login/); // no account yet
  // a Google program with its invoice number: the button opens the invoice, nothing says "after first login"
  w.CLOUD.staff = true;
  w.CLOUD.feePays.push({ orderNumber: 'INGX2', email: 'asha@x.in', fullName: 'Asha R', courseTitle: 'Google Data Analytics Program', amount: 2499, listPrice: 2499, paidAt: '2026-12-25T10:00:00Z', isWaiting: false, invoiceNumber: 'ING/2026-27/1014', billing: { name: 'Asha R', city: 'Chennai', state: 'Tamil Nadu', companyName: 'ABC <Ltd>', gstNumber: '33ABCDE1234F1Z5' } });
  w.adRender(); await sleep(30);
  const line = [...w.document.querySelectorAll('.adm tr')].find((r) => /Asha R/.test(r.textContent));
  assert.match(text(line), /ING\/2026-27\/1014/); assert.doesNotMatch(text(line), /first login/);
  let html = ''; w.open = () => ({ document: { write: (h) => { html += h; }, close() {} }, focus() {}, print() {} });
  line.querySelector('button').click();
  assert.match(html, /ING\/2026-27\/1014/); assert.match(html, /Google Data Analytics Program \(online program\)/); assert.match(html, /ABC &#60;Ltd&#62;/); assert.match(html, /2,?499/); assert.match(html, /CGST/);
  w.CLOUD.feePays.pop(); w.CLOUD.staff = false; w.adRender(); await sleep(30);
  let csv; w.csvDl = (n, r) => { csv = r; }; w.adExport();
  assert.ok(csv[1].includes('TRK77') && csv[1].includes('Mira K'));
  assert.deepEqual(s.errors, []);
});

test('a staff account that logs in with the normal Log in form opens Admin (the listener signed it in quietly first)', async () => {
  const s = await loadSite({}); const w = s.w, u = { id: 'u1', email: 'boss@ingage.in', isStaff: true, role: 'admin', user_metadata: { full_name: 'Boss' } };
  w.showLogin(); w.sbUser(u, true); w.sbUser(u);
  assert.equal(w.location.hash, '#admin');
  assert.ok(!w.document.getElementById('lo').classList.contains('on'), 'the log-in window closes');
  assert.deepEqual(s.errors, []);
});
