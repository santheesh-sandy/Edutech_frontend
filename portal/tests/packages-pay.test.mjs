// Packages (skill-plans.js) paid through the Fee Payment form (career-hub.js), the package cards, and the net banking
// bank list from CCAvenue (ccav-pay.js). No network: the server client and fetch are stubs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSite, sleep } from './helpers.mjs';

const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const plain = (o) => JSON.parse(JSON.stringify(o));
const EM = 'asha@test.in';
const LEARN = { sf_sess: JSON.stringify({ email: EM, name: 'Asha R', role: 's' }), sf_users: JSON.stringify({ [EM]: { n: 'Asha R', h: '', p: 'email', ph: '9876543210' } }) };
const F = [['Courses', '1 Core'], ['Projects', '1 Mini'], ['Certification', 'Course certificate'], ['Mentor sessions', null], ['Internship', null]];
const PKGS = [
  { packageCode: 'bronze', name: 'Bronze', price: 2499, skillCredit: 500, courseLimit: 1, color: '#cd7f32', stage: 'Learn', features: F },
  // the server's price for this learner: a Bronze bought before gives ₹500, taken off Gold
  { packageCode: 'gold', name: 'Gold', price: 6999, skillCredit: 1500, courseLimit: 5, color: '#d4af37', stage: 'Validate & Intern', note: 'Internship on merit.', features: F,
    pay: { amount: 6499, creditApplied: 500, creditFrom: 'Bronze' } },
];

async function site(o = {}) {
  const s = await loadSite({ storage: LEARN, api: { url: 'https://api.test', key: 'k' }, ...o }); const w = s.w;
  const db = { qr: [], hub: [], up: [], cp: [] };
  const fires = []; w.Swal.fire = (x) => { fires.push(x); return Promise.resolve(x.preConfirm && !x.didOpen ? { isConfirmed: true, value: x.preConfirm() } : {}); };
  w.sbOn = () => true; w.US = { email: EM, name: 'Asha R', role: 's' }; // signed in to the server
  w.sbGet = (cb) => cb({
    skills: { latest: () => Promise.resolve({ data: { report: o.report || { recommendedPackage: 'gold', recommendedCourses: [] } } }) },
    packages: { mine: () => Promise.resolve({ data: { packages: o.packages || PKGS, credit: { amount: 500, fromPackage: 'Bronze' }, subscriptions: o.subscriptions || [], active: o.active || null } }), qr: (b) => { db.qr.push(b); return Promise.resolve({ data: { ok: true } }); } },
    from: () => ({ insert: (b) => { db.hub.push(b); return Promise.resolve({ error: null }); } }),
    admin: (name) => Promise.resolve(name == 'skills-packages' ? { data: { subscriptions: [], assessments: o.assessments || [] } } : { data: {} }),
    // the coupon check (GET /api/website/coupons/:code): PKG300 ₹300 off, INGAGE10 10% off, ONLY27 only for course 27
    coupon: (k, course, forPackage) => { db.cp.push([k, course, !!forPackage]); const ok = (d) => Promise.resolve({ status: 200, data: { data: d } });
      return k == 'PKG300' ? ok({ couponCode: 'PKG300', discountAmount: 300, minFee: 499 }) : k == 'INGAGE10' ? ok({ couponCode: 'INGAGE10', percentOff: 10, minFee: 499 })
        : k == 'ONLY27' && course != 27 ? Promise.resolve({ status: 400, error: { message: 'no' } }) : Promise.resolve({ status: 404, error: { message: 'no' } }); },
    storage: { from: () => ({ upload: (p) => { db.up.push(p); return Promise.resolve({ data: { path: p }, error: null }); } }) },
  });
  return Object.assign(s, { db, fires });
}

test('package cards: short, no "Recommended for you" box; all features fold out; the best one is marked', async () => {
  const s = await site(); const w = s.w;
  w.spPlans(); await sleep(30);
  const box = w.document.createElement('div'); box.innerHTML = w.spPlans();
  const cards = [...box.querySelectorAll('.sppk .pk')];
  assert.equal(cards.length, 2);
  assert.doesNotMatch(text(box), /Recommended for you/);
  const gold = cards[1];
  assert.match(text(gold), /Best for you.*Gold.*Validate & Intern.*₹6,499.*₹6,999.*Bronze → Gold.*Credit applied − ₹500.*Opens 5 courses/);
  assert.match(text(cards[0]), /Bronze.*₹2,499.*Buy it: get ₹500 off your next upgrade/, 'no credit on its own price: buying it gives credit for the next one');
  assert.doesNotMatch(text(cards[0]), /Credit applied/);
  assert.match(text(box.querySelector('.spcred')), /₹500 credit from your Bronze package/);
  // 3 highlights on the card, the rest (and the note) inside "See all features"
  assert.equal(gold.querySelectorAll(':scope > ul.spfeat li').length, 3);
  const more = gold.querySelector('details.pkmore');
  assert.ok(more && !more.open);
  assert.match(text(more), /See all features.*Mentor sessions.*Not included.*Internship on merit/);
  assert.deepEqual(s.errors, []);
});

test('Choose a package → its courses → the Fee Payment form, with the package and its price fixed', async () => {
  const s = await site({ onlinePay: false }); const w = s.w;
  w.spPlans(); await sleep(30);
  const c = w.cxVis().filter((x) => !x.soon && +x.f > 0)[0];
  // the course picker is a page in Packages (no pop-up): tick one course, then "Continue to payment"
  const fires = s.fires.length;
  w.spBuy('gold'); await sleep(30);
  assert.equal(s.fires.length, fires, 'no pop-up');
  const box = w.document.createElement('div'); box.innerHTML = w.spPlans(); w.document.body.appendChild(box);
  assert.match(text(box), /← All packages.*Choose your courses.*Gold.*package opens.*chosen.*Gold.*You pay ₹6,499.*Continue to payment.*Cancel/);
  const ids = [...box.querySelectorAll('.sppickl input')].map((i) => +i.value); box.remove();
  ids.forEach((n) => w.spPickT(n, false));
  w.spPickGo(); await sleep(10);
  assert.notEqual(w.location.hash, '#register', 'no course chosen: it stays on the page');
  assert.match(w.spPlans(), /Choose your courses/);
  w.spPickT(+c.i, true);
  w.spPickGo(); await sleep(80);
  assert.equal(w.location.hash, '#register');
  const f = w.$('rgf');
  assert.match(text(f), /Gold package · ₹6,499.*Courses: .*Pay for a course instead/);
  assert.equal(w.$('rg_a').value, '6499'); assert.ok(w.$('rg_a').readOnly);
  assert.match(text(w.$('rg_ah')), /Package price ₹6,999 − ₹500 Bronze credit = ₹6,499/);
  // fill "I already paid" and submit: the package payment goes to Admin → QR payments, then the registration is saved
  const set = (id, v) => { w.$(id).value = v; };
  set('rg_n', 'Asha R'); set('rg_p', '9876543210'); set('rg_co', 'Anna University'); set('rg_pn', 'Asha R'); set('rg_t', 'T123456'); set('rg_u', '123456789012'); set('rg_e', EM);
  const file = new w.File(['x'], 'receipt.png', { type: 'image/png' });
  Object.defineProperty(w.$('rg_f'), 'files', { value: [file] });
  w.hubRegister(w.$('rg_b')); await sleep(60);
  assert.equal(s.db.qr.length, 1, JSON.stringify(s.fires.at(-1) && [s.fires.at(-1).title, s.fires.at(-1).text]));
  assert.deepEqual(plain([s.db.qr[0].packageCode, s.db.qr[0].courses, s.db.qr[0].upiReference]), ['gold', [+c.i], '123456789012']);
  assert.equal(s.db.hub.length, 1);
  const d = s.db.hub[0].data;
  assert.deepEqual(plain([d.course, d.amount, d.package, d.packageCode, d.utr]), ['Gold package', 6499, 'Gold', 'gold', '123456789012']);
  assert.match(text(w.$('rgf')), /payment details for Gold package are received/);
  assert.equal(w.$('rg_c').tagName, 'SELECT', 'the form is back to choosing a course');
  assert.deepEqual(s.errors, []);
});

test('a package UTR must be the 12-digit UPI number', async () => {
  const s = await site({ onlinePay: false }); const w = s.w;
  w.hubPayPackage({ code: 'bronze', name: 'Bronze', amount: 1999, courses: [1], titles: ['A course'] }); await sleep(40);
  const set = (id, v) => { w.$(id).value = v; };
  set('rg_n', 'Asha R'); set('rg_p', '9876543210'); set('rg_co', 'X'); set('rg_pn', 'Asha R'); set('rg_t', 'T1'); set('rg_u', 'ABC123'); set('rg_e', EM);
  Object.defineProperty(w.$('rg_f'), 'files', { value: [new w.File(['x'], 'r.png', { type: 'image/png' })] });
  w.hubRegister(w.$('rg_b')); await sleep(20);
  assert.equal(s.fires.at(-1).title, 'Please enter the 12-digit UTR number');
  assert.equal(s.db.qr.length, 0);
});

test('net banking: banks available now and not available, from the server (CCAvenue), on the Fee Payment form', async () => {
  const s = await site(); const w = s.w;
  const asked = [];
  w.fetch = (u) => { asked.push(String(u)); return Promise.resolve({ ok: true, json: () => Promise.resolve({ live: true, checkedAt: '2026-12-17T05:30:00Z',
    available: [{ name: 'HDFC Bank' }, { name: 'State Bank of India' }], unavailable: [{ name: 'Axis Bank', status: 'DOWN', message: 'Under maintenance' }], error: null }) }); };
  w.location.hash = '#register'; await sleep(60);
  const b = w.$('rg_banks');
  assert.ok(b && !b.hidden, 'shown with "Pay online now"');
  assert.deepEqual(asked.filter((u) => /banks/.test(u)), ['https://api.test/api/payments/ccavenue/banks'], 'asked once');
  assert.match(text(b), /Net banking: which banks work right now\? \(2 available now · 1 not available\)/);
  assert.match(text(b.querySelector('.bkcols')), /Available now.*HDFC Bank.*State Bank of India.*Not available now.*Axis Bank.*Under maintenance/);
  // "I already paid" hides it
  w.document.querySelector('input[name="rg_m"][value="qr"]').checked = true; w.hubPayMode();
  assert.ok(b.hidden);
  // the server cannot reach CCAvenue: it says so, and still offers UPI / card
  assert.match(w.payBanksHtml({ live: false, available: [], unavailable: [], error: 'Could not reach CCAvenue.' }), /Could not reach CCAvenue\. You can still pay by UPI or card/);
  assert.deepEqual(s.errors, []);
});

test('a course limited to some packages (MIRP: Silver, Gold, Platinum) is not offered with the others', async () => {
  const s = await site(); const w = s.w;
  w.spPlans(); await sleep(30);
  const ids = (code) => { w.spBuy(code); const b = w.document.createElement('div'); b.innerHTML = w.spPlans(); w.spPickX(); return [...b.querySelectorAll('.sppickl input')].map((i) => +i.value); };
  assert.ok(!ids('bronze').includes(27), 'not with Bronze');
  assert.ok(ids('gold').includes(27), 'with Gold');
  assert.deepEqual(s.errors, []);
});

test('Choose your courses: search, category, chosen list with ×, and a full package says to remove one (nothing greyed out)', async () => {
  const s = await site(); const w = s.w;
  w.spPlans(); await sleep(30);
  w.spBuy('bronze'); await sleep(20);
  const box = w.document.createElement('div'); box.innerHTML = w.spPlans(); w.document.body.appendChild(box);
  assert.doesNotMatch(text(box), /Recommended(?! for you)/, 'no "Recommended" tag on every row');
  assert.ok(w.$('sppq') && w.$('sppcat'), 'search and category');
  assert.match(text(w.$('sppch')), /No course chosen yet/);
  const inputs = () => [...box.querySelectorAll('.sppickl input')];
  const [a, b] = inputs().map((i) => +i.value);
  w.spPickT(a, true);
  assert.equal(text(w.$('sppickn')), '1 of 1 chosen');
  assert.equal(w.$('sppbar').style.width, '100%');
  assert.match(text(w.$('sppch')), new RegExp(w.cf(a).t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' ?×'));
  assert.ok(inputs().every((i) => !i.disabled), 'nothing greyed out when full');
  w.spPickT(b, true);
  assert.equal(text(w.$('sppicke')), 'You have chosen 1 of 1. Remove one to choose another.');
  assert.ok(!inputs().find((i) => +i.value == b).checked, 'the extra one is not ticked');
  // × in the side panel removes it
  w.$('sppch').querySelector('.sppx').click();
  assert.equal(text(w.$('sppickn')), '0 of 1 chosen');
  assert.ok(w.$('sppickgo').disabled);
  w.spPickT(b, true);
  assert.equal(text(w.$('sppicke')), '', 'room again: no message');
  assert.ok(box.querySelector('.sppick.on input').value == b);
  // search: rows that do not match are hidden, chosen stays chosen
  w.$('sppq').value = 'zzzz-no-such-course'; w.spPickF();
  assert.ok(inputs().every((i) => i.closest('.sppick').hidden));
  assert.ok(!w.$('sppnone').hidden);
  const t = w.cf(a).t; w.$('sppq').value = t.slice(0, 8).toLowerCase(); w.spPickF();
  assert.ok(!inputs().find((i) => +i.value == a).closest('.sppick').hidden);
  assert.ok(w.$('sppnone').hidden);
  w.$('sppq').value = ''; const cat = w.$('sppcat').options[1].value; w.$('sppcat').value = cat; w.spPickF();
  assert.ok(inputs().filter((i) => !i.closest('.sppick').hidden).every((i) => i.closest('.sppick').getAttribute('data-cat') == cat));
  assert.equal(text(w.$('sppickn')), '1 of 1 chosen');
  box.remove(); w.spPickX();
  assert.deepEqual(s.errors, []);
});

test('Fee Payment: a coupon lowers a package price; it is sent with the payment and saved with the record; no "Back to website"', async () => {
  const s = await site({ onlinePay: false }); const w = s.w;
  w.hubPayPackage({ code: 'gold', name: 'Gold', amount: 6499, price: 6999, credit: 500, creditFrom: 'Bronze', courses: [1], titles: ['A course'] }); await sleep(40);
  assert.ok(w.document.querySelector('#register .fxbrand .fxlogo'), 'the logo stays');
  assert.doesNotMatch(text(w.document.querySelector('#register .fxbrand')), /Back to website/);
  assert.equal(w.document.querySelector('.fxhome'), null);
  assert.match(text(w.$('rgf')), /Coupon code \(optional\).*Apply/);
  w.$('rg_cp').value = 'nope'; w.hubCoupon(); await sleep(20);
  assert.equal(text(w.$('rg_cpm')), 'Invalid coupon code.');
  assert.equal(w.$('rg_a').value, '6499');
  w.$('rg_cp').value = 'only27'; w.hubCoupon(); await sleep(20);
  assert.equal(text(w.$('rg_cpm')), 'This coupon code is not valid for this package.');
  assert.deepEqual(plain(s.db.cp.at(-1)), ['ONLY27', null, true], 'checked as a package code');
  w.$('rg_cp').value = ' pkg300 '; w.hubCoupon(); await sleep(20);
  assert.equal(w.$('rg_a').value, '6199');
  assert.match(text(w.$('rg_ah')), /Package price ₹6,999 − ₹500 Bronze credit = ₹6,499 − ₹300 coupon PKG300 = ₹6,199/);
  assert.match(text(w.$('rg_cpm')), /✓ Coupon PKG300 applied: ₹300 off\. You pay ₹6,199\./);
  assert.equal(w.$('rg_cpm').className, 'rgcpm cpok', 'not the global .ok class (hidden)');
  assert.ok(w.$('rg_cpb').nextElementSibling && /Remove/.test(w.$('rg_cpb').nextElementSibling.textContent));
  const set = (id, v) => { w.$(id).value = v; };
  set('rg_n', 'Asha R'); set('rg_p', '9876543210'); set('rg_co', 'Anna University'); set('rg_pn', 'Asha R'); set('rg_t', 'T123456'); set('rg_u', '123456789012'); set('rg_e', EM);
  Object.defineProperty(w.$('rg_f'), 'files', { value: [new w.File(['x'], 'receipt.png', { type: 'image/png' })] });
  w.hubRegister(w.$('rg_b')); await sleep(60);
  assert.equal(s.db.qr.length, 1);
  assert.equal(s.db.qr[0].couponCode, 'PKG300', 'the server applies the code again');
  const d = s.db.hub[0].data;
  assert.deepEqual(plain([d.amount, d.coupon, d.discount, d.listAmount]), [6199, 'PKG300', 300, 6499]);
  assert.deepEqual(s.errors, []);
});

test('Fee Payment: a % coupon on a course; another course drops it; Remove puts the fee back', async () => {
  const s = await site({ onlinePay: false }); const w = s.w;
  w.location.hash = '#register'; await sleep(60);
  const sel = w.$('rg_c'), opts = [...sel.options].filter((o) => o.value && w.cxVis().some((c) => c.t == o.value && +c.f > 0));
  sel.value = opts[0].value; w.hubFee();
  const fee = w.cxVis().find((c) => c.t == opts[0].value).f;
  w.$('rg_cp').value = 'ingage10'; w.hubCoupon(); await sleep(20);
  assert.equal(+w.$('rg_a').value, Math.max(Math.min(499, fee), Math.floor(fee * 0.9)));
  assert.equal(s.db.cp.at(-1)[1], w.cxVis().find((c) => c.t == opts[0].value).i, 'checked for this course');
  sel.value = opts[1].value; w.hubFee();
  assert.equal(+w.$('rg_a').value, w.cxVis().find((c) => c.t == opts[1].value).f, 'a coupon is for the course it was applied to');
  assert.match(text(w.$('rg_cpm')), /The coupon was removed/);
  w.$('rg_cp').value = 'INGAGE10'; w.hubCoupon(); await sleep(20);
  assert.ok(+w.$('rg_a').value < w.cxVis().find((c) => c.t == opts[1].value).f);
  w.hubCouponX();
  assert.equal(+w.$('rg_a').value, w.cxVis().find((c) => c.t == opts[1].value).f);
  assert.equal(w.$('rg_cp').value, '');
  assert.deepEqual(s.errors, []);
});

test('Admin: the MIRP answer of the skill assessment shows in Skill scores and as a list (with CSV) in Admin → MIRP', async () => {
  const A = (email, name, mirpInterest, at) => ({ email, createdAt: at, overallPercent: 60, overallLevel: 'Intermediate', personal: { fullName: name, phone: '9876543210', institution: 'Anna University', city: 'Chennai' }, profile: { mirpInterest }, scores: [], recommendedCourses: [] });
  const s = await site({ assessments: [A('a@x.in', 'Arun', 'Interested', '2026-12-10'), A('b@x.in', 'Bala', 'Not interested', '2026-12-09'), A('c@x.in', 'Chitra', null, '2026-12-08'), A('a@x.in', 'Arun', 'Not interested', '2026-11-01')] });
  const w = s.w;
  assert.match(w.adMirpLeads(), /Loading/);
  await sleep(30);
  const box = w.document.createElement('div'); box.innerHTML = w.adMirpLeads();
  assert.match(text(box), /Interested in MIRP \(skill assessment\) · 1.*1 interested · 1 not interested · 1 not asked.*Arun.*a@x\.in.*9876543210.*Anna University.*Chennai.*60%/);
  assert.doesNotMatch(text(box), /Bala|Chitra/);
  box.innerHTML = w.adSkills();
  assert.match(text(box.querySelector('tbody')), /Arun.*🏭 MIRP: Interested.*Bala.*🏭 MIRP: Not interested/);
  let csv; w.csvDl = (name, rows) => { csv = [name, rows]; };
  w.adMirpLeadsCsv();
  assert.equal(csv[0], 'mirp-interested.csv');
  assert.deepEqual(plain(csv[1].map((r) => [r[0], r[7]])), [['Name', 'MIRP interest'], ['Arun', 'Interested'], ['Bala', 'Not interested']]);
  assert.deepEqual(s.errors, []);
});

test('Packages shows the recommended courses from the skill assessment (a banner above the short cards); MIRP: the MIRP course with Silver', async () => {
  const SILVER = { packageCode: 'silver', name: 'Silver', price: 4999, skillCredit: 1000, courseLimit: 3, color: '#7d8590', stage: 'Practise', features: F };
  const s = await site({ packages: [PKGS[0], SILVER, PKGS[1]], report: { method: 'mirp', recommendedPackage: 'silver', recommendedCourses: [{ courseNumber: 27, title: 'Manufacturing Industry Readiness Program (MIRP)' }] } });
  const w = s.w;
  w.spPlans(); await sleep(30);
  const box = w.document.createElement('div'); box.innerHTML = w.spPlans();
  const ban = box.querySelector('.sprecb');
  assert.ok(ban, 'the banner shows');
  assert.match(text(ban), /interested in MIRP.*Your recommended course.*Manufacturing Industry Readiness Program.*Best package ?Silver.*Choose Silver/);
  assert.equal(ban.querySelectorAll('.ch button').length, 1, 'the MIRP course only');
  assert.ok(ban.compareDocumentPosition(box.querySelector('.sppk')) & 4, 'above the package cards');
  assert.equal(box.querySelectorAll('.sppk .pk .sprc').length, 0, 'the cards stay short (no box inside)');
  assert.match(text(box.querySelector('.sppk .pk.rec')), /Best for you.*Silver/);
  // Choose Silver from the banner → the course chooser with MIRP ticked
  w.spBuy('silver'); const pick = w.document.createElement('div'); pick.innerHTML = w.spPlans();
  assert.ok([...pick.querySelectorAll('.sppickl input:checked, .sppick.on input')].some((i) => +i.value == 27), 'MIRP is ticked for Silver');
  w.spPickX();
  assert.deepEqual(s.errors, []);
});

test('Packages: no banner without recommended courses; with a package, the recommended course is first in "Choose a course to open"', async () => {
  const s0 = await site(); s0.w.spPlans(); await sleep(30);
  const b0 = s0.w.document.createElement('div'); b0.innerHTML = s0.w.spPlans();
  assert.equal(b0.querySelector('.sprecb'), null);
  const s = await site({ report: { recommendedPackage: 'gold', recommendedCourses: [{ courseNumber: 6, title: 'Cyber Security Essentials' }] },
    active: { id: 'x', packageCode: 'gold', packageName: 'Gold', courseLimit: 5, coursesUnlocked: [], status: 'active', endsOn: new Date(Date.now() + 864e5).toISOString() } });
  const w = s.w; w.spPlans(); await sleep(30);
  const box = w.document.createElement('div'); box.innerHTML = w.spPlans();
  const rows = [...box.querySelectorAll('.card .spcl')];
  assert.ok(rows.length > 1);
  assert.match(text(rows[0]), /⭐ Recommended for you/);
  assert.equal(rows.filter((x) => /Recommended for you/.test(text(x))).length, 1);
  assert.deepEqual(s.errors, []);
});
