// The ambassador referral code where a course is bought (referral-code.js): the box in both checkouts and what is sent.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSite, sleep } from './helpers.mjs';

const EM = 'r@test.in';
const LEARN = { sf_sess: JSON.stringify({ email: EM, name: 'R Learner', role: 's' }), sf_users: JSON.stringify({ [EM]: { n: 'R Learner', h: '', p: 'email', ph: '9876543210' } }) };
const chain = () => new Proxy(function () {}, { get: (o, k) => (k === 'then' ? (f) => Promise.resolve({ data: [], error: null }).then(f) : () => chain()), apply: () => chain() });
const asked = [];
const referral = async (code) => { asked.push(code); return code == 'SA-ABC234' ? { status: 200, data: { data: { referralCode: code, fullName: 'Nila <K>', ambassadorType: 'student' } } } : { status: 400, error: { message: 'This referral code is not valid.' } }; };
const client = () => ({ referral, auth: { onAuthStateChange() { return { data: { subscription: { unsubscribe() {} } } }; }, getSession: async () => ({ data: { session: null } }) }, from: () => chain(), rpc: async () => ({ data: false }) });
async function site(url) {
  const orders = [];
  const s = await loadSite({ storage: LEARN, url, api: { url: 'https://api.test', key: 'public' }, createClient: client, net: async (u, o) => {
    if (u.endsWith('/api/payments/ccavenue/order')) { orders.push(JSON.parse(o.body)); return { ok: false, status: 400, json: async () => ({ message: 'stop' }) }; }
    return /\/rest\/v1\//.test(u) ? { ok: true, status: 200, json: async () => [] } : null;
  } });
  await sleep(40); asked.length = 0;
  return { w: s.w, orders };
}

test('course checkout: a wrong code says why, a right one names the ambassador and goes with the order', async () => {
  const { w, orders } = await site(); const c = w.cxVis().find((x) => !x.soon && x.f > 0);
  w.sylContinue(c.i); await sleep(20);
  const box = () => w.document.querySelector('#ckb .rfb'), type = (v) => { box().querySelector('input').value = v; w.refType(v); w.refApply(); return sleep(20); };
  assert.equal(w.document.querySelectorAll('#ckb .rfb').length, 1); assert.equal(box().closest('.card'), null, 'in the registration part, not in "Your order"');
  assert.match(box().previousElementSibling.textContent, /^Referral code \(optional\)$/);
  w.refApply(); assert.match(box().textContent, /Enter a referral code/);
  await type('sa-nope99'); assert.match(box().textContent, /not valid/); assert.equal(box().querySelector('input').value, 'SA-NOPE99');
  await type(' sa-abc234 '); assert.deepEqual(asked, ['SA-NOPE99', 'SA-ABC234']);
  assert.match(box().textContent, /✓ Referral SA-ABC234Nila <K>/); assert.equal(box().querySelector('k'), null, 'the name is text');
  w.ckView(); assert.match(box().textContent, /SA-ABC234/, 'kept when the checkout is drawn again');
  Object.assign(w.CKF, { rf: 'R', rl: 'Learner', rp: '9876543210', rad: '1 Main Street', rs: 'Tamil Nadu', rc: 'Chennai', rz: '600001', rt: true });
  w.pay(); await sleep(40); assert.equal(orders[0].referralCode, 'SA-ABC234');
  w.refClear(); assert.ok(box().querySelector('input')); w.pay(); await sleep(40); assert.equal(orders[1].referralCode, undefined);
});

test('Fee Payment form: the code of an ambassador\'s link is filled in by itself; a stale one is dropped quietly', async () => {
  for (const [code, want] of [['SA-ABC234', /✓ Referral SA-ABC234/], ['SA-OLD222', /^Apply$/]]) {
    const { w } = await site('https://site.test/');
    w.document.cookie = 'ig_ref=' + code; w.nav('register'); await sleep(60);
    assert.match(w.document.querySelector('#rgf .rfb').textContent, want); assert.equal(w.document.querySelector('.rgord .rfb'), null);
    assert.equal(w.refCode(), want.test('Apply') ? undefined : code);
  }
});

test('demo mode without a server shows no referral box', async () => {
  const s = await loadSite({ url: 'https://site.test/#register' }); assert.equal(s.w.refBox(), '');
});
