// With the backend, what people type is saved on the server (MongoDB), not only in the browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pick, loadSite, sleep } from './helpers.mjs';

const chain = () => new Proxy(function () {}, { get: (o, k) => (k === 'then' ? (f) => Promise.resolve({ data: [], error: null }).then(f) : () => chain()), apply: () => chain() });
const fakeClient = () => ({ auth: { onAuthStateChange() { return { data: { subscription: { unsubscribe() {} } } }; }, getSession: async () => ({ data: { session: null } }) }, from: () => chain(), rpc: async () => ({ data: false }) });

async function site(url = 'https://site.test/#landing', storage = {}) {
  const forms = [];
  const s = await loadSite({ url, storage, api: { url: 'https://api.test', key: 'public' }, createClient: () => fakeClient(),
    net: async (u, o) => {
      if (u.endsWith('/api/forms')) { forms.push(JSON.parse(o.body)); return { ok: true, status: 201, json: async () => ({ ok: true }) }; }
      if (/\/rest\/v1\//.test(u)) return { ok: true, status: 200, json: async () => [] };
      return null;
    } });
  return { s, forms };
}

test('Request a callback is sent to the backend forms API', async () => {
  const { s, forms } = await site();
  s.w.$('an').value = 'Ravi K'; s.w.$('ap').value = '9876543210';
  s.w.callMe(); await sleep(50);
  assert.equal(forms.length, 1);
  assert.equal(forms[0].type, 'contact');
  assert.equal(forms[0].fields.Name, 'Ravi K');
  assert.equal(forms[0].fields.Phone, '9876543210');
  assert.match(s.w.$('aok').textContent, /counselor will contact you/);
});

test('Notify me (coming-soon course) is sent to the backend forms API', async () => {
  const { s, forms } = await site();
  const c = s.w.C.find((x) => x.soon);
  s.w.show(c.i); await sleep(50);
  s.w.$('nte').value = 'Asha@Test.in';
  s.w.notifyMe(c.i); await sleep(50);
  assert.equal(forms.length, 1);
  assert.equal(forms[0].type, 'course_enquiry');
  assert.equal(forms[0].fields.Email, 'asha@test.in');
  assert.equal(forms[0].fields.Course, c.t);
});

test('Save profile in the student dashboard is sent to the server', async () => {
  const email = 'p@test.in';
  const { s } = await site('https://site.test/#learn', { sf_sess: JSON.stringify({ email, name: 'P', role: 's' }) });
  const sent = [];
  s.w.cloudSaveAccount = (a) => { sent.push(a); return Promise.resolve({ full_name: 'Priya R.', phone: a.phone, college: a.college, city: a.city }); };
  s.w.sdTab('profile'); await sleep(20);
  s.w.$('sd_n').value = 'Priya R'; s.w.$('sd_p').value = '9123456780'; s.w.$('sd_o').value = 'PSG College'; pick(s.w, 'sd_s', 'Tamil Nadu'); pick(s.w, 'sd_c', 'Coimbatore');
  s.w.sdSave(); await sleep(30);
  assert.deepEqual(JSON.parse(JSON.stringify(sent)), [{ name: 'Priya R', phone: '9123456780', college: 'PSG College', addr: '', city: 'Coimbatore', state: 'Tamil Nadu', pin: '' }]);
  assert.equal(s.w.US.name, 'Priya R.', 'the page shows what the server saved');
  s.w.cloudSaveAccount = () => Promise.resolve(false);
  s.w.$('sd_n').value = 'Not Saved'; s.w.sdSave(); await sleep(30);
  assert.equal(s.w.US.name, 'Priya R.', 'a failed save does not change the name');
});

test('dashboards have no "View website" link and use the website navy', async () => {
  const email = 'p@test.in';
  const { s } = await site('https://site.test/#learn', { sf_sess: JSON.stringify({ email, name: 'P', role: 's' }) });
  await sleep(50);
  assert.ok(!s.w.document.body.innerHTML.includes('View website'));
  assert.ok(!s.w.document.querySelector('.dtw'));
});

test('Admin → Courses: a free course (fee 0) can be saved; an empty fee cannot; it shows Free, and joining skips the checkout', async () => {
  const s = await loadSite(); const w = s.w;
  w.US = { email: 'admin@ingage.in', name: 'Admin', role: 'a' };
  const c = w.cxVis().find((x) => !x.soon && +x.f > 0 && x.i !== 1);
  w.cxEdit(c.i); await sleep(20);
  assert.ok(w.$('cx_free') && !w.$('cx_free').checked);
  w.CED.f = null; assert.match(w.cxCheck(w.CED)[1], /Add the fee/);
  w.CED.f = -1; assert.match(w.cxCheck(w.CED)[1], /Add the fee/);
  w.CED.f = 1; assert.doesNotMatch(String((w.cxCheck(w.CED) || [])[1]), /fee/i, 'any fee is allowed');
  w.$('cx_free').checked = true; w.cxFree(true);
  assert.deepEqual([w.CED.f, w.$('cx_f').value], [0, '0']);
  w.cxFree(false); assert.equal(w.CED.f, 1, 'unticked: the fee it had');
  w.cxFree(true); assert.doesNotMatch(String((w.cxCheck(w.CED) || [])[1]), /fee/i);
  w.CE = null; w.CED = null; c.f = 0;
  const box = (h) => { const d = w.document.createElement('div'); d.innerHTML = h; return d.textContent.replace(/\s+/g, ' '); };
  assert.match(box(w.card(c)), /Free/); assert.doesNotMatch(box(w.card(c)) + box(w.cvHtml(c.i)), /₹0/);
  assert.match(box(w.cvHtml(c.i)), /Free course/);
  // the learner: no payment form, the course is on the account at once, and it is not a payment
  const EM = 'free@test.in';
  w.US = { email: EM, name: 'F', role: 's' };
  w.freeEnrol(c.i); await sleep(30);
  assert.ok(!w.$('ck').classList.contains('on'), 'no checkout');
  assert.equal(w.myE()[c.i].pm, 'Free course');
  assert.equal(w.adPays().filter((p) => p.e === EM).length, 0); assert.equal(w.adEnr().filter((p) => p.e === EM).length, 1);
});

test('Admin: application status, a reviewed task and a reply count as done only after the server saved them', async () => {
  const { s } = await site('https://site.test/#admin'); const w = s.w, sent = [], pops = [];
  let answer = { error: null };
  w.CLOUD.staff = true; w.CLOUD.uid = 'u1'; w.CLOUD.adT = Date.now() + 1e6; w.adRender = () => {}; w.sw = (o) => { pops.push(o.title); return Promise.resolve({}); };
  w.sbGet = (cb) => cb({ learnerStatus: (b) => { sent.push(b); return Promise.resolve(answer); },
    from: () => ({ update: (v) => ({ eq: (k, id) => { sent.push({ id, ...v }); return Promise.resolve(answer); } }) }) });
  w.sv('sf_lms', { 'a@x.in': { apps: [2], task: { name: 'f', st: 'Submitted' }, doubts: [{ id: 5, q: 'Why?' }] } });
  const me = () => JSON.parse(JSON.stringify(w.ld('sf_lms', {})['a@x.in']));
  const box = w.document.createElement('input'); box.id = 'adr_k'; box.value = 'Because'; w.document.body.appendChild(box);
  answer = { error: { message: 'no' } };
  w.adAppSt('a@x.in', 2, 'Selected'); w.adReview('a@x.in'); w.adReply('a@x.in', 0, 'k'); await sleep(20);
  assert.deepEqual([me().appSt, me().task.st, me().doubts[0].a], [undefined, 'Submitted', undefined], 'refused: nothing changes');
  assert.deepEqual(pops, ['Not saved', 'Not saved', 'Not saved']);
  answer = { error: null }; sent.length = 0;
  w.adAppSt('a@x.in', 2, 'Selected'); w.adReview('a@x.in'); w.adReply('a@x.in', 0, 'k'); await sleep(20);
  assert.deepEqual(JSON.parse(JSON.stringify(sent)), [{ email: 'a@x.in', jobIndex: 2, status: 'Selected' }, { email: 'a@x.in', taskStatus: 'Reviewed' }, { id: 5, answer: 'Because' }]);
  assert.deepEqual([me().appSt['2'], me().task.st, me().doubts[0].a], ['Selected', 'Reviewed', 'Because']);
});
