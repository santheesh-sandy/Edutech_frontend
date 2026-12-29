// Packages (skill-plans.js) paid through the Fee Payment form (career-hub.js) and the package cards. No network: the server
// client and the payment (payCheckout) are stubs.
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
  const db = { paid: [], cp: [] };
  w.payCheckout = (x, cb) => { db.paid.push(x); cb(null, { id: 'T1' }); };
  const fires = []; w.Swal.fire = (x) => { fires.push(x); return Promise.resolve(x.preConfirm && !x.didOpen ? { isConfirmed: true, value: x.preConfirm() } : {}); };
  w.sbOn = () => true; w.US = { email: EM, name: 'Asha R', role: 's' }; // signed in to the server
  w.sbGet = (cb) => cb({
    skills: { latest: () => Promise.resolve({ data: { report: o.report || { recommendedPackage: 'gold', recommendedCourses: [] } } }) },
    packages: { mine: () => Promise.resolve({ data: { packages: o.packages || PKGS, credit: { amount: 500, fromPackage: 'Bronze' }, subscriptions: o.subscriptions || [], active: o.active || null } }) },
    admin: (name) => Promise.resolve(name == 'skills-packages' ? { data: { subscriptions: [], assessments: o.assessments || [] } } : { data: {} }),
    // the coupon check (GET /api/website/coupons/:code): PKG300 ₹300 off, INGAGE10 10% off, ONLY27 only for course 27
    coupon: (k, course, forPackage) => { db.cp.push([k, course, !!forPackage]); const ok = (d) => Promise.resolve({ status: 200, data: { data: d } });
      return k == 'PKG300' ? ok({ couponCode: 'PKG300', discountAmount: 300, minFee: 499 }) : k == 'INGAGE10' ? ok({ couponCode: 'INGAGE10', percentOff: 10, minFee: 499 })
        : k == 'ONLY27' && course != 27 ? Promise.resolve({ status: 400, error: { message: 'no' } }) : Promise.resolve({ status: 404, error: { message: 'no' } }); },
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
  const s = await site(); const w = s.w;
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
  assert.match(text(f), /Pay for a course instead.*Gold package.*Courses: /);
  assert.equal(w.$('rg_a').value, '6499');
  assert.match(text(w.$('rg_sum')), /Package price₹6,499\.00.*Due today₹6,499\.00/);
  // pay: the package and its courses go to CCAvenue; once paid the courses are open
  const set = (id, v) => { w.$(id).value = v; };
  set('rg_f', 'Asha'); set('rg_l', 'R'); set('rg_p', '9876543210'); set('rg_ad', '1 Main Street'); w.placeSet('rg_s', 'rg_cy', 'Tamil Nadu', 'Chennai'); set('rg_z', '600001'); assert.equal(w.$('rg_e').value, EM); w.$('rg_tc').checked = true;
  w.hubRegister(w.$('rg_b')); await sleep(60);
  assert.equal(s.db.paid.length, 1, JSON.stringify(s.fires.at(-1) && [s.fires.at(-1).title, s.fires.at(-1).text]));
  assert.deepEqual(plain([s.db.paid[0].packageCode, s.db.paid[0].courses, s.db.paid[0].amount, s.db.paid[0].method]), ['gold', [+c.i], 6499, 'upi']);
  assert.match(text(w.$('rgf')), /Payment received for the Gold package\. Your courses are open/);
  assert.equal(w.$('rg_c').tagName, 'SELECT', 'the form is back to choosing a course');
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

test('Fee Payment: a coupon lowers a package price; it is sent with the payment; no "Back to website"', async () => {
  const s = await site(); const w = s.w;
  w.hubPayPackage({ code: 'gold', name: 'Gold', amount: 6499, price: 6999, credit: 500, creditFrom: 'Bronze', courses: [1], titles: ['A course'] }); await sleep(40);
  assert.doesNotMatch(text(w.$('register')), /Back to website/);
  assert.equal(w.document.querySelector('.fxhome'), null);
  assert.equal(w.$('rg_cp').placeholder, 'Promo code'); assert.equal(text(w.$('rg_cpb')), 'Apply');
  w.$('rg_cp').value = 'nope'; w.hubCoupon(); await sleep(20);
  assert.equal(text(w.$('rg_cpm')), 'Invalid coupon code.');
  assert.equal(w.$('rg_a').value, '6499');
  w.$('rg_cp').value = 'only27'; w.hubCoupon(); await sleep(20);
  assert.equal(text(w.$('rg_cpm')), 'This coupon code is not valid for this package.');
  assert.deepEqual(plain(s.db.cp.at(-1)), ['ONLY27', null, true], 'checked as a package code');
  w.$('rg_cp').value = ' pkg300 '; w.hubCoupon(); await sleep(20);
  assert.equal(w.$('rg_a').value, '6199');
  assert.match(text(w.$('rg_sum')), /Package price₹6,499\.00Coupon PKG300− ₹300\.00.*Due today₹6,199\.00/);
  assert.match(text(w.$('rg_cpm')), /✓ Coupon PKG300 applied: ₹300 off\. You pay ₹6,199\./);
  assert.equal(w.$('rg_cpm').className, 'rgcpm cpok', 'not the global .ok class (hidden)');
  assert.ok(w.$('rg_cpb').nextElementSibling && /Remove/.test(w.$('rg_cpb').nextElementSibling.textContent));
  const set = (id, v) => { w.$(id).value = v; };
  set('rg_f', 'Asha'); set('rg_l', 'R'); set('rg_p', '9876543210'); set('rg_ad', '1 Main Street'); w.placeSet('rg_s', 'rg_cy', 'Tamil Nadu', 'Chennai'); set('rg_z', '600001'); assert.equal(w.$('rg_e').value, EM); w.$('rg_tc').checked = true;
  w.hubRegister(w.$('rg_b')); await sleep(60);
  assert.deepEqual(plain([s.db.paid.length, s.db.paid[0].coupon, s.db.paid[0].amount]), [1, 'PKG300', 6199], 'the server applies the code again');
  assert.deepEqual(s.errors, []);
});

test('Fee Payment: a % coupon on a course; another course drops it; Remove puts the fee back', async () => {
  const s = await site(); const w = s.w;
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

test('Admin → Learners: the MIRP answer of the skill assessment, with a filter and in the export', async () => {
  const A = (email, name, mirpInterest, at) => ({ email, createdAt: at, overallPercent: 60, overallLevel: 'Intermediate', personal: { fullName: name, phone: '9876543210', institution: 'Anna University', city: 'Chennai' }, profile: { mirpInterest }, scores: [], recommendedCourses: [] });
  const s = await site({ assessments: [A('a@x.in', 'Arun', 'Interested', '2026-12-10'), A('b@x.in', 'Bala', 'Not interested', '2026-12-09'), A('c@x.in', 'Chitra', null, '2026-12-08'), A('a@x.in', 'Arun', 'Not interested', '2026-11-01')] });
  const w = s.w, box = w.document.createElement('div');
  w.adPeople(); await sleep(30); box.innerHTML = w.adPeople();
  const rows = () => [...box.querySelectorAll('tbody tr')].map(text);
  assert.match(rows().find((r) => /a@x/.test(r)), /Arun.*Anna University.*60%.*Intermediate/);
  const page = (e) => { w.AT = 'ln'; w.adLearnerOpen(e); w.adLearnerTab('skill'); const b = w.document.createElement('div'); b.innerHTML = w.adPeople(); w.adLearnerOpen(''); return text(b); };
  assert.match(page('a@x.in'), /9876543210.*MIRP interest ?Interested/);
  assert.match(page('b@x.in'), /MIRP interest ?Not interested/); assert.doesNotMatch(page('c@x.in'), /MIRP interest/);
  w.adPeopleF('mirpi'); box.innerHTML = w.adPeople();
  assert.equal(rows().length, 1); assert.match(rows()[0], /Arun/);
  let csv; w.csvDl = (name, r) => { csv = r; };
  w.adPeopleCsv();
  assert.deepEqual(plain(csv.map((r) => [r[1], r[csv[0].indexOf('MIRP interest')]])), [['Name', 'MIRP interest'], ['Arun', 'Interested']]);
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

test('Admin → Packages: every package with its sales; edit, hide and show; the course page has the MIRP picture', async () => {
  const s = await loadSite({ url: 'https://site.test/#home', storage: { sf_sess: JSON.stringify({ email: 'boss@test.in', name: 'Boss', role: 'a' }) }, api: { url: 'https://api.test', key: 'k' } }); const w = s.w;
  w.US = { email: 'boss@test.in', name: 'Boss', role: 'a' }; w.sbOn = () => true;
  let list = PKGS.map((p, i) => ({ ...plain(p), isActive: true, sold: i, active: i })); const sent = []; let fail = null;
  w.sbGet = (cb) => cb({ admin: (n) => Promise.resolve({ data: n == 'packages' ? { packages: plain(list) } : {} }),
    savePackage: (code, body) => { sent.push([code, plain(body)]); if (fail) return Promise.resolve({ error: { message: fail } });
      list = list.map((p) => (p.packageCode == code ? { ...p, ...plain(body) } : p)); return Promise.resolve({ data: { package: plain(list.find((p) => p.packageCode == code)) } }); } });
  w.sw = () => Promise.resolve({ isConfirmed: true });
  const box = w.document.createElement('div'); w.document.body.appendChild(box); box.innerHTML = w.adPkgs(); await sleep(30);
  assert.equal(box.querySelectorAll('.apkc').length, 2);
  assert.match(text(box.querySelectorAll('.apkc')[1]), /Gold.*Visible.*₹6,999.*5 courses.*₹1,500.*Sold ?1.*Running now ?1.*Show to learners/);
  w.adPkgShow('bronze'); await sleep(30);
  assert.deepEqual(sent.pop(), ['bronze', { isActive: false }]);
  assert.match(text(box.querySelector('.apkc.off')), /Bronze.*Hidden/);
  assert.equal(box.querySelector('.apkc.off [role=switch]').getAttribute('aria-checked'), 'false');
  w.adPkgEdit('gold');
  const set = (i, v) => { box.querySelector('#' + i).value = v; };
  set('apk_price', ''); w.adPkgSave(); assert.match(text(box.querySelector('#apk_msg')), /Type the price/); assert.equal(sent.length, 0);
  set('apk_price', '7499'); set('apk_f1', '2 Projects'); fail = 'No.'; w.adPkgSave(); await sleep(30);
  assert.equal(text(box.querySelector('#apk_msg')), 'No.'); assert.equal(box.querySelector('#apk_price').value, '7499', 'what was typed stays'); fail = null; sent.length = 0;
  w.adPkgSave(); await sleep(30);
  assert.deepEqual([sent[0][0], sent[0][1].price, sent[0][1].courseLimit, sent[0][1].features[1], sent[0][1].features[3]], ['gold', 7499, 5, ['Projects', '2 Projects'], ['Mentor sessions', '']]);
  assert.match(text(box), /₹7,499/);
  assert.match(w.demo(w.cf(27)), /class="xp xpc" style="[^"]*mirp-banner\.svg/, 'the banner of the course page'); assert.doesNotMatch(w.demo(w.cf(6)), /xpc/);
  assert.match(w.card(w.cf(27)), /<img src="\/assets\/courses\/mirp-banner\.svg"/);
  assert.deepEqual(s.errors, []);
});
