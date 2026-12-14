// Admin login: the main admin email, and the admin username "Ingage", which is linked to a staff account in the backend
// (CFG.admins[].email). The username's password is checked by the backend only: it is not stored in the page.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSite, sleep } from './helpers.mjs';

const SB = { api: { url: 'https://sb.test', key: 'anon-test' } };
// a fake the backend: the staff account admin@ingageedutech.com with password "right-pass"
function fakeApi(w, { staff = true } = {}) {
  const seen = [];
  const q = () => { const o = { select: () => o, eq: () => o, order: () => o, range: () => o, limit: () => o, in: () => o, maybeSingle: () => Promise.resolve({ data: null, error: null }), then: (f, r) => Promise.resolve({ data: [], error: null }).then(f, r) }; return o; };
  const client = {
    auth: { signInWithPassword: (o) => { seen.push(o); return Promise.resolve(o.password == 'right-pass' ? { data: { user: { id: 'staff-1', isStaff: staff } }, error: null } : { data: {}, error: { message: 'Invalid login credentials' } }); }, signOut() {}, getSession: () => Promise.resolve({ data: { session: null } }), onAuthStateChange() {} },
    rpc: () => Promise.resolve({ data: staff, error: null }), from: () => q(),
  };
  w.sbGet = (cb) => cb(client); w.sbClient = (cb) => cb(client);
  return seen;
}
async function tryAdmin(user, pass, opts, fake) {
  const s = await loadSite(opts);
  const seen = fake ? fakeApi(s.w, fake) : [];
  s.w.adminLogin(); await sleep(30);
  s.w.$('adm_e').value = user; s.w.$('adm_p').value = pass;
  s.w.adminAuth(); await sleep(80);
  return Object.assign(s, { seen });
}

test('no admin password is written in the page; Ingage is linked to the staff email', async () => {
  const s = await loadSite();
  const a = s.w.CFG.admins.find((x) => x.user == 'ingage');
  assert.equal(a.email, 'admin@ingageedutech.com');
  assert.ok(!('pass' in a), 'no password for the Ingage username in the page');
});

test('Ingage (any case) signs in as the staff account with the password checked by the backend', async () => {
  for (const u of ['Ingage', 'InGage', ' INGAGE ']) {
    const s = await tryAdmin(u, 'right-pass', SB, {});
    assert.deepEqual({ ...s.seen[0] }, { email: 'admin@ingageedutech.com', password: 'right-pass' }, u);
    assert.equal(s.w.US && s.w.US.role, 'a', u + ' opens Admin');
    assert.equal(s.w.CLOUD.staff, true, 'staff session: Admin reads everyone\'s answers');
    assert.notEqual(s.w.$('nl3').style.display, 'none', 'Admin menu shown');
    assert.deepEqual(s.errors, []);
  }
});

test('a wrong password, or an account that is not staff, is refused', async () => {
  const bad = await tryAdmin('Ingage', 'wrong', SB, {});
  assert.ok(!bad.w.US || bad.w.US.role != 'a');
  assert.match(bad.w.$('er').textContent, /Incorrect staff email or password/);
  const notStaff = await tryAdmin('Ingage', 'right-pass', SB, { staff: false });
  assert.ok(!notStaff.w.US || notStaff.w.US.role != 'a');
  assert.match(notStaff.w.$('er').textContent, /not set up as ingage staff/);
});

test('the old in-page admin password is gone: it no longer opens Admin, and the form accepts a username', async () => {
  const s0 = await loadSite();
  assert.ok(!s0.w.CFG.admin.pass, 'no admin password in the page');
  assert.equal(s0.w.document.documentElement.innerHTML.includes('Admin@123'), false, 'old demo password not shown');
  for (const pass of ['Admin@123', '', undefined]) {
    const s = await tryAdmin(s0.w.CFG.admin.email, pass);
    assert.ok(!s.w.US || s.w.US.role != 'a', 'refused: ' + pass);
  }
  assert.equal(s0.w.$('adm_e').type, 'text');
});
