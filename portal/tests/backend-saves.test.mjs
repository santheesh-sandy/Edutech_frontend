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
