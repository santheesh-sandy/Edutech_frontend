// CCAvenue: the dummy test-mode checkout (demo mode, no backend), the real checkout through the backend (order from the
// server, then the encrypted request posted to CCAvenue), and the phone menu of the dashboards. No network: all stubs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSite, sleep } from './helpers.mjs';

const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const EM = 'r@test.in';
const LEARN = { sf_sess: JSON.stringify({ email: EM, name: 'R Learner', role: 's' }), sf_users: JSON.stringify({ [EM]: { n: 'R Learner', h: '', p: 'email', ph: '9876543210' } }) };
// SweetAlert stub that answers like the learner pressed a button of the dummy checkout
const answer = (w, how) => { const calls = []; w.Swal.fire = (o) => { calls.push(o); return Promise.resolve(how(o) || {}); }; w.Swal.showLoading = () => {}; return calls; };

test('fee form: Pay (test mode) opens the course at once, nobody approves it', async () => {
  const s = await loadSite({ url: 'https://site.test/#register' }); const w = s.w, $ = w.$;
  assert.ok(w.payTest(), 'no backend: test mode');
  const calls = answer(w, (o) => (/Payment success/.test(o.confirmButtonText || '') ? { isConfirmed: true, value: 'upi' } : {}));
  $('rg_c').value = 'Google Generative AI Program'; w.hubFee();
  $('rg_f').value = 'Asha'; $('rg_l').value = 'R'; $('rg_ad').value = '1 Main Street'; w.placeSet('rg_s', 'rg_cy', 'Tamil Nadu', 'Chennai'); $('rg_z').value = '600001'; $('rg_p').value = '9000000001'; $('rg_co').value = 'PSG College'; $('rg_e').value = 'asha@test.in';
  $('rg_tc').checked = true;
  assert.match($('rg_b').textContent, /Pay ₹2,499 securely/);
  w.hubRegister($('rg_b')); await sleep(1500);
  assert.ok(calls.some((o) => /TEST MODE/.test(o.html || '')), 'the dummy CCAvenue checkout opened');
  const rec = JSON.parse(w.localStorage.getItem('hub_records') || w.localStorage.getItem('sf_hub') || '[]');
  const all = Array.isArray(rec) ? rec : Object.values(rec);
  const r = all.find((x) => x && x.data && x.data.email == 'asha@test.in');
  assert.deepEqual([r.kind, r.status, r.data.courses, r.data.fees], ['student', 'active', ['Google Generative AI Program'], { 'Google Generative AI Program': 2499 }], 'a student record with the course open');
  assert.match(text($('rgf')), /Payment received, Asha R! Google Generative AI Program is open.*Payment ID CCAV_TEST\w{10}/);
  // paying for a second course adds it to the same record
  w.hubSaveLocal('student', { email: 'ASHA@test.in', courses: ['IoT'], fees: { IoT: 999 } });
  const again = JSON.parse(w.localStorage.getItem('sf_hub')).filter((x) => x.kind == 'student');
  assert.equal(again.length, 1); assert.deepEqual(again[0].data.courses, ['Google Generative AI Program', 'IoT']);
});

test('fee form: a failed or closed payment saves nothing', async () => {
  const s = await loadSite({ url: 'https://site.test/#register' }); const w = s.w, $ = w.$;
  answer(w, (o) => (/Payment success/.test(o.confirmButtonText || '') ? { isDenied: true } : {}));
  $('rg_c').value = 'Google Generative AI Program'; w.hubFee();
  $('rg_tc').checked = true; $('rg_f').value = 'Bala'; $('rg_l').value = 'K'; $('rg_ad').value = '1 Main Street'; w.placeSet('rg_s', 'rg_cy', 'Tamil Nadu', 'Chennai'); $('rg_z').value = '600001'; $('rg_p').value = '9000000002'; $('rg_co').value = 'X'; $('rg_e').value = 'bala@test.in';
  w.hubRegister($('rg_b')); await sleep(1500);
  assert.doesNotMatch(w.localStorage.getItem('hub_records') || w.localStorage.getItem('sf_hub') || '', /bala@test\.in/);
  assert.equal($('rg_b').disabled, false, 'the button works again');
});

// a backend client stub: every query chain answers "no rows"
const chain = () => new Proxy(function () {}, { get: (o, k) => (k === 'then' ? (f) => Promise.resolve({ data: [], error: null }).then(f) : () => chain()), apply: () => chain() });
const fakeClient = () => ({ auth: { onAuthStateChange() { return { data: { subscription: { unsubscribe() {} } } }; }, getSession: async () => ({ data: { session: null } }) }, from: () => chain(), rpc: async () => ({ data: false }) });

// with the backend: the order comes from the server (fee, encryption) and the page posts it to CCAvenue
async function backendSite(storage, url) {
  const orders = [], posted = [], urls = [];
  const s = await loadSite({ storage, url, api: { url: 'https://api.test', key: 'public' }, createClient: () => fakeClient(),
    net: async (u, o) => {
      urls.push(u);
      if (u.endsWith('/api/payments/ccavenue/order')) { orders.push({ body: JSON.parse(o.body), headers: o.headers, credentials: o.credentials }); return { ok: true, status: 200, json: async () => ({ orderId: 'INGTEST1', amount: JSON.parse(o.body).registration ? 599 : 999, gatewayUrl: 'https://test.ccavenue.com/transaction/transaction.do?command=initiateTransaction', encryptedRequest: 'abc123', accessCode: 'AVTEST' }) }; }
      if (u.includes('/api/website/courses?type=google')) return { ok: true, status: 200, json: async () => ({ data: [{ title: 'Generative AI', programTitle: 'Google Generative AI Program', price: 599, slug: 'generative-ai' }] }) };
      if (/\/rest\/v1\//.test(u)) return { ok: true, status: 200, json: async () => [] };
      return null;
    } });
  s.w.HTMLFormElement.prototype.submit = function () { posted.push({ action: this.action, target: this.target, fields: Object.fromEntries([...this.elements].map((i) => [i.name, i.value])) }); };
  return { s, orders, posted, urls };
}

test('opening the checkout asks the payment API nothing until the learner pays', async () => {
  const { s, urls } = await backendSite(LEARN);
  const w = s.w;
  w.CK = w.cxVis().find((x) => !x.soon && x.f > 0).i;
  for (const m of ['upi', 'card', 'nb']) w.pm(m);
  await sleep(20);
  assert.deepEqual(urls.filter((u) => u.includes('/api/payments')), []);
  assert.equal(w.payTest(), false, 'never promises a free test payment when a server is connected');
});

test('with the backend, the fee form goes to CCAvenue with an order made by the server (nothing saved in the page)', async () => {
  const { s, orders, posted } = await backendSite({}, 'https://site.test/#register'); const w = s.w, $ = w.$; await sleep(60);
  $('rg_c').value = 'Google Generative AI Program'; w.hubFee();
  assert.equal($('rg_a').value, '599', 'the price of the database, not one written in the page');
  $('rg_f').value = 'Asha'; $('rg_l').value = 'R'; $('rg_ad').value = '1 Main Street'; w.placeSet('rg_s', 'rg_cy', 'Tamil Nadu', 'Chennai'); $('rg_z').value = '600001'; $('rg_p').value = '9000000001'; $('rg_co').value = 'PSG College'; $('rg_e').value = 'asha@test.in'; $('rg_tc').checked = true;
  w.hubRegister($('rg_b')); await sleep(60);
  assert.equal(orders.length, 1);
  assert.deepEqual(orders[0].body, { registration: { name: 'Asha R', email: 'asha@test.in', phone: '9000000001', college: 'PSG College', course: 'Google Generative AI Program' }, billing: { name: 'Asha R', phone: '9000000001', address: '1 Main Street', city: 'Chennai', state: 'Tamil Nadu', pinCode: '600001' }, paymentMethod: 'upi' }, 'with the method picked on the form (UPI first)');
  assert.equal(posted.length, 1, 'the form was posted to CCAvenue');
  assert.match(posted[0].action, /^https:\/\/test\.ccavenue\.com\//);
  assert.deepEqual(posted[0].fields, { encRequest: 'abc123', access_code: 'AVTEST' });
  assert.doesNotMatch(w.localStorage.getItem('sf_hub') || '', /asha@test\.in/, 'the server saves it after payment');
});

test('with the backend, the course checkout sends the course, coupon and billing (never the amount) with the sign-in', async () => {
  const { s, orders, posted } = await backendSite(LEARN); const w = s.w;
  w.SBTOKEN = 'tok123';
  const c = w.cxVis().find((x) => !x.soon && x.f > 0);
  w.sylContinue(c.i); await sleep(20);
  Object.assign(w.CKF, { rf: 'R', rl: 'Learner', rp: '9876543210', rad: '1 Main Street', rs: 'Tamil Nadu', rc: 'Chennai', rz: '600001', rt: true });
  w.CPC = 'INGAGE10';
  w.pay(); await sleep(60);
  assert.equal(orders.length, 1);
  assert.equal(orders[0].credentials, 'include');
  assert.equal(orders[0].headers.Authorization, 'Bearer tok123');
  assert.equal(orders[0].body.courseNumber, c.i);
  assert.equal(orders[0].body.amount, undefined, 'the server sets the fee');
  assert.equal(orders[0].body.couponCode, 'INGAGE10', 'the discount code goes to the server, which applies it');
  assert.deepEqual([orders[0].body.billing.city, orders[0].body.billing.pinCode, orders[0].body.billing.address], ['Chennai', '600001', '1 Main Street']);
  assert.equal(posted.length, 0, 'the server amount (999 in this stub) differs from the page: not sent to CCAvenue');
  assert.match(w.$('ckb').textContent, /The fee for this course is now ₹999\.00/);
  assert.equal(w.myE()[c.i], undefined, 'not enrolled in the page: the server enrols after CCAvenue confirms');
});

test('course checkout: Pay with CCAvenue (test mode) enrols the learner with a test payment', async () => {
  const s = await loadSite({ storage: LEARN }); const w = s.w;
  answer(w, (o) => (/Payment success/.test(o.confirmButtonText || '') ? { isConfirmed: true, value: 'card' } : {}));
  const c = w.cxVis().find((x) => !x.soon);
  w.sylContinue(c.i); await sleep(20);
  Object.assign(w.CKF, { rf: 'R', rl: 'Learner', rp: '9876543210', rad: '1 Main Street', rs: 'Tamil Nadu', rc: 'Chennai', rz: '600001', rt: true });
  assert.match(text(w.$('ckb')), /Test mode: no money is charged/);
  w.pay(); await sleep(1600);
  const e = w.myE()[c.i];
  assert.ok(e, 'enrolled');
  assert.match(e.txn, /^CCAV_TEST/);
  assert.match(e.pm, /^CCAvenue \(test\)/);
});

test('phone menu: ☰ opens the dashboard sidebar, choosing a page or Esc closes it', async () => {
  const s = await loadSite({ storage: LEARN, url: 'https://site.test/#learn' }); const w = s.w, d = w.document;
  await sleep(50);
  const btn = d.querySelector('.dtop .dtm');
  assert.ok(btn, 'the menu button is in the top bar');
  btn.click();
  assert.ok(d.body.classList.contains('dnav'), 'open');
  d.querySelector('.sda .sdt button').click();
  assert.ok(!d.body.classList.contains('dnav'), 'closed after choosing a page');
  w.dashNav(true);
  d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape' }));
  assert.ok(!d.body.classList.contains('dnav'), 'Esc closes it');
});
