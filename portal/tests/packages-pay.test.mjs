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
  const db = { qr: [], hub: [], up: [] };
  const fires = []; w.Swal.fire = (x) => { fires.push(x); return Promise.resolve(x.preConfirm && !x.didOpen ? { isConfirmed: true, value: x.preConfirm() } : {}); };
  w.sbOn = () => true; w.US = { email: EM, name: 'Asha R', role: 's' }; // signed in to the server
  w.sbGet = (cb) => cb({
    skills: { latest: () => Promise.resolve({ data: { report: { recommendedPackage: 'gold', recommendedCourses: [] } } }) },
    packages: { mine: () => Promise.resolve({ data: { packages: PKGS, credit: { amount: 500, fromPackage: 'Bronze' }, subscriptions: [], active: null } }), qr: (b) => { db.qr.push(b); return Promise.resolve({ data: { ok: true } }); } },
    from: () => ({ insert: (b) => { db.hub.push(b); return Promise.resolve({ error: null }); } }),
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
  assert.match(text(cards[0]), /Bronze.*₹2,499.*Buy it: get ₹500 off your next package/, 'no credit on its own price: buying it gives credit for the next one');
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
  // the course picker: tick one course, then "Continue to payment"
  const sw0 = w.Swal.fire; w.Swal.fire = (x) => { if (x.didOpen) { const h = w.document.createElement('div'); h.innerHTML = x.html; w.document.body.appendChild(h); x.didOpen(); [...h.querySelectorAll('.sppickl input')].forEach((i) => { i.checked = +i.value == +c.i; }); const v = x.preConfirm(); h.remove(); return Promise.resolve({ isConfirmed: true, value: v }); } return sw0(x); };
  w.spBuy('gold'); await sleep(80);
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
