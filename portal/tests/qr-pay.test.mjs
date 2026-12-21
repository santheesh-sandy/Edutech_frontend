// "Scan QR & pay": learner scans a UPI QR, submits the UTR, and the course opens only after an admin approves it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSite, sleep } from './helpers.mjs';

const EM = 'q@test.in';
const LEARN = { sf_sess: JSON.stringify({ email: EM, name: 'Q Learner', role: 's' }), sf_users: JSON.stringify({ [EM]: { n: 'Q Learner', h: '', p: 'email', ph: '9876543210' } }) };
const UTR = '412345678901';

async function checkout({ upi = 'ingage@okicici', qr, ...o } = {}) {
  const s = await loadSite({ storage: LEARN, ...o });
  s.w.CFG.upi.id = upi; if (qr != null) s.w.CFG.upi.qr = qr;
  const c = s.w.cxVis().find((x) => !x.soon);
  s.w.sylContinue(c.i); await sleep(20);
  Object.assign(s.w.CKF, { rf: 'Q', rl: 'Learner', rp: '9876543210', rad: '1 Main Street', rs: 'Tamil Nadu', rc: 'Chennai', rz: '600001', rt: true });
  return { s, c };
}
const ckOpen = (s) => s.w.$('ck').classList.contains('on');
const submit = async (s, utr) => { s.w.$('pq').value = utr; s.w.pay(); await sleep(30); };

test('with a UPI ID set, checkout opens on Scan QR with the UPI ID, exact amount and a UPI app link', async () => {
  const { s, c } = await checkout();
  assert.ok(ckOpen(s));
  assert.equal(s.w.PM, 'qr');
  const ck = s.w.$('ckb');
  assert.match(ck.querySelector('.pmt button.on').textContent, /Scan QR/);
  assert.deepEqual([...ck.querySelectorAll('.pmt button')].map((b) => b.textContent.trim()), ['🔳Scan QR', '📱UPI', '💳Card', '🏦Net banking'], 'Scan QR first; the CCAvenue options (UPI / Card / Net banking) stay visible');
  assert.ok(s.w.$('qrbox'), 'QR area');
  assert.match(ck.textContent, /ingage@okicici/);
  const T = s.w.due(c);
  const link = ck.querySelector('a[href^="upi://pay"]').getAttribute('href');
  assert.match(link, new RegExp('pa=ingage@okicici&pn=ingage%20EduTech&am=' + T.toFixed(2).replace('.', '\\.') + '&cu=INR'));
  assert.match(s.w.$('pbtn').textContent, /Submit for verification/);
  // other methods still there; switching keeps the typed UTR
  s.w.$('pq').value = '1234'; s.w.pm('card'); s.w.pm('qr');
  assert.equal(s.w.$('pq').value, '1234');
  assert.deepEqual(s.errors, []);
});

test('online payment that cannot start says why and what to do instead', async () => {
  const off = { error: 'payments_off', message: 'Online payment is not set up yet. Please use Scan QR & pay.' };
  const { s } = await checkout();
  s.w.pm('upi');
  assert.match(s.w.$('ckb').textContent, /CCAvenue/);
  // the backend answers the order: CCAvenue is switched off on the server
  s.w.CFG.api.url = 'https://api.test'; s.w.sbOn = () => true;
  s.w.fetch = async () => ({ ok: false, status: 503, json: async () => off, text: async () => JSON.stringify(off) });
  s.w.ccav(); await sleep(60);
  const msg = s.w.$('cker').textContent;
  assert.match(msg, /Why: the CCAvenue payment gateway is not switched on/);
  assert.match(msg, /WhatsApp 99416 56492/);
  // other reasons, in plain words
  assert.match(s.w.payWhy(0, {}), /could not reach our server/);
  assert.match(s.w.payWhy(401, { error: 'no_session' }), /you are signed out/);
  assert.match(s.w.payWhy(502, { message: 'CCAvenue is busy' }), /Why: CCAvenue is busy\./);
  assert.equal(s.w.payWhy(409, { error: 'already_enrolled', message: 'You are already enrolled in this course.' }), 'You are already enrolled in this course.');
});

test('without a UPI ID or QR picture the QR tab says it is being set up and cannot be submitted; UPI stays the default', async () => {
  const { s } = await checkout({ upi: '', qr: '' });
  assert.equal(s.w.PM, 'upi');
  s.w.pm('qr');
  assert.match(s.w.$('ckb').textContent, /QR payment is being set up/);
  assert.equal(s.w.$('qrbox'), null);
  s.w.pay(); await sleep(20);
  assert.match(s.w.$('cker').textContent, /not set up yet/);
});

test('a wrong UTR is refused; a 12-digit UTR is saved as pending and the course stays locked', async () => {
  const { s, c } = await checkout();
  for (const bad of ['', '12345', 'abcdefghijkl', '4123456789012']) {
    await submit(s, bad);
    assert.match(s.w.$('cker').textContent, /12-digit UPI transaction ID/, 'refused: ' + bad);
  }
  await submit(s, ' 4123 4567 8901 ');
  assert.match(s.w.$('ckb').textContent, /submitted for verification/);
  const r = JSON.parse(s.w.localStorage.getItem('sf_qrp'))[EM][c.i];
  assert.equal(r.utr, UTR); assert.equal(r.st, 'pend'); assert.equal(r.amt, s.w.due(c)); assert.equal(r.bill.city, 'Chennai');
  assert.ok(!s.w.myE()[c.i], 'not enrolled yet');
  // trying again: no checkout, "under verification" popup instead
  let pop = null; s.w.Swal.fire = (o) => { pop = o; return Promise.resolve({}); };
  s.w.cl_(); s.w.enroll(c.i); await sleep(20);
  assert.ok(!ckOpen(s), 'checkout not opened again');
  assert.match(pop.title, /under verification/);
  assert.deepEqual(s.errors, []);
});

test('the same UTR cannot be used twice', async () => {
  const { s } = await checkout();
  await submit(s, UTR);
  const c2 = s.w.cxVis().filter((x) => !x.soon)[1];
  s.w.cl_(); s.w.sylContinue(c2.i); await sleep(20);
  Object.assign(s.w.CKF, { rt: true });
  await submit(s, UTR);
  assert.match(s.w.$('cker').textContent, /already been submitted/);
});

test('admin approves: the course opens for the learner with a UPI (QR) invoice; admin can also reject', async () => {
  const { s, c } = await checkout();
  await submit(s, UTR);
  const c2 = s.w.cxVis().filter((x) => !x.soon)[1];
  s.w.cl_(); s.w.sylContinue(c2.i); await sleep(20); Object.assign(s.w.CKF, { rt: true });
  await submit(s, '998877665544');
  // admin in the same browser
  s.w.Swal.fire = () => Promise.resolve({ isConfirmed: true });
  s.w.go({ email: 'admin', name: 'Admin', role: 'a' }); await sleep(20);
  s.w.AT = 'qr'; s.w.adRender();
  const adb = s.w.$('adb');
  assert.match(adb.textContent, /QR payments \(2\)/, 'tab shows the pending count');
  assert.match(adb.textContent, new RegExp(UTR));
  const row = s.w.QRROWS.findIndex((x) => x.r.utr == UTR);
  s.w.qrDecide(row, 1); await sleep(20);
  const e = s.w.enr()[EM][c.i];
  assert.ok(e, 'enrolled'); assert.equal(e.pm, 'UPI (QR)'); assert.equal(e.txn, UTR); assert.equal(e.inv, '', 'the invoice number is given by the server when the enrolment is saved');
  assert.equal(JSON.parse(s.w.localStorage.getItem('sf_qrp'))[EM][c.i].st, 'ok');
  s.w.qrDecide(s.w.QRROWS.findIndex((x) => x.r.utr == '998877665544'), 0); await sleep(20);
  assert.ok(!s.w.enr()[EM][c2.i], 'rejected one is not enrolled');
  assert.match(s.w.$('adb').textContent, /Rejected/);
  s.w.AT = 'pay'; s.w.adRender();
  assert.match(s.w.$('adb').textContent, /UPI \(QR\)/, 'shows in Payments & invoices');
  assert.deepEqual(s.errors, []);
});

test('after a rejection the learner is told and can pay again', async () => {
  const { c } = await checkout();
  const qrp = { [EM]: { [c.i]: { utr: UTR, amt: 999, date: '1/12/2026', st: 'rej', bill: {} } } };
  const s = await loadSite({ storage: { ...LEARN, sf_qrp: JSON.stringify(qrp) } });
  s.w.CFG.upi.id = 'ingage@okicici';
  let pop = null; s.w.Swal.fire = (o) => { pop = o; return Promise.resolve({}); };
  s.w.sylContinue(c.i); await sleep(20);
  assert.match(pop.title, /not confirmed/);
  assert.ok(ckOpen(s), 'checkout opens to pay again');
});

/* ---------- the backend on ---------- */
function fakeSb(rows = [], insertErr = null) {
  const log = [];
  const q = (table) => {
    const st = { table, op: 'select' };
    const api = {
      select(c) { st.cols = c; return api; }, insert(v) { st.op = 'insert'; st.v = v; return api; }, update(v) { st.op = 'update'; st.v = v; return api; },
      eq(k, v) { st[k] = v; return api; }, order() { return api; }, limit() { return api; }, single() { return api; },
      then(ok, bad) {
        log.push(st);
        let r = { data: [], error: null };
        if (table == 'payment_requests' && st.op == 'insert') r = insertErr ? { data: null, error: { message: insertErr } } : { data: { id: 'pr-1' }, error: null };
        else if (table == 'payment_requests' && st.op == 'select') r = { data: rows, error: null };
        return Promise.resolve(r).then(ok, bad);
      },
    };
    return api;
  };
  return { log, client: { from: q } };
}

test('the backend on: the UTR is saved to payment_requests; duplicate UTR and missing table give clear messages', async () => {
  for (const [err, want] of [[null, null], ['duplicate key value violates unique constraint "payment_requests_utr"', /already been submitted/], ['relation "payment_requests" does not exist', /WhatsApp your UTR/]]) {
    const { s, c } = await checkout();
    const sb = fakeSb([], err);
    s.w.CLOUD.uid = 'u-1'; s.w.sbOn = () => true; s.w.sbGet = (cb) => cb(sb.client);
    await submit(s, UTR); await sleep(20);
    const ins = sb.log.find((x) => x.op == 'insert');
    assert.deepEqual({ ...ins.v, bill: undefined }, { course: c.i, amount: s.w.due(c), utr: UTR, bill: undefined });
    if (!want) { assert.equal(JSON.parse(s.w.localStorage.getItem('sf_qrp'))[EM][c.i].id, 'pr-1'); assert.match(s.w.$('ckb').textContent, /submitted for verification/); }
    else { assert.match(s.w.$('cker').textContent, want); assert.equal(s.w.localStorage.getItem('sf_qrp'), null); }
  }
});

test('the backend on: an approved request pulled at sign-in becomes an enrollment', async () => {
  const s = await loadSite({ storage: LEARN });
  const c = s.w.cxVis().find((x) => !x.soon);
  const row = { id: 'pr-9', email: EM, course: c.i, course_title: c.t, amount: 4999, utr: UTR, bill: { name: 'Q Learner' }, status: 'approved', note: null, created_at: '2026-12-01T10:00:00Z', decided_at: '2026-12-01T12:00:00Z' };
  s.w.qrPull(fakeSb([row]).client, 'u-1', EM); await sleep(30);
  assert.equal(s.w.enr()[EM][c.i].pm, 'UPI (QR)');
  assert.equal(s.w.enr()[EM][c.i].amt, 4999);
});
