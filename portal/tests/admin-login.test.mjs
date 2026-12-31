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

/* ---------- Ambassador Coordinator, and Admin → Users → staff logins ---------- */
const AMB = { id: 'a1', ambassadorType: 'student', status: 'pending', fullName: 'Nila K', email: 'nila@test.in', phone: '9876543210', college: 'AU', department: 'CSE', referralCode: 'SA-AAAAAA', memberCount: 2 };
async function asStaff(role, accounts = [], amb = AMB) {
  const s = await loadSite(SB), w = s.w, calls = [];
  fakeApi(w); let c; w.sbGet((x) => { c = x; });
  const user = { id: 'staff-1', isStaff: true, role, user_metadata: { full_name: 'Kavi R' } };
  c.auth.signInWithPassword = () => Promise.resolve({ data: { user, session: { user } }, error: null });
  c.liveJobs = {};
  c.admin = (what) => { calls.push(what); return Promise.resolve({ data: { data: what == 'ambassadors' ? [{ ...amb }] : [] }, error: null }); };
  c.staffDashboard = () => { calls.push('staff-dashboard'); return Promise.resolve({ questions: [], profiles: [], progress: [], staff: [], students: [], payments: [] }); };
  c.rpc = (fn) => { calls.push(fn); return Promise.resolve({ data: fn == 'hub_accounts' ? accounts : [], error: null }); };
  c.staffSave = (b) => { calls.push(['save', { ...b }]); return Promise.resolve({ data: { data: { email: b.email, role: b.role, emailSent: null, passwordKept: false } }, error: null }); };
  c.staffRemove = (id) => { calls.push(['remove', id]); return Promise.resolve({ data: { data: { id } }, error: null }); };
  w.CLOUD.uid = 'staff-1';
  w.adminLogin(); await sleep(30);
  w.$('adm_e').value = 'kavi@ingage.in'; w.$('adm_p').value = 'x'; w.adminAuth(); await sleep(150);
  return { ...s, calls, client: c, menu: () => [...w.document.querySelectorAll('.ads .chip')].map((x) => x.textContent.trim()), page: () => w.document.querySelector('.adm').textContent };
}

test('a coordinator opens Ambassadors and nothing else', async () => {
  const s = await asStaff('coordinator'), w = s.w;
  assert.deepEqual([w.US.role, w.US.co, w.US.ttl, w.location.hash], ['a', 1, 'Ambassador Coordinator', '#admin']);
  assert.deepEqual(s.menu(), ['Ambassadors']);
  assert.match(s.page(), /Nila K/); assert.doesNotMatch(s.page(), /Approve\b(?! new)|Pause\b|Resume|Send message/, 'no approving, and no message before approval'); assert.doesNotMatch(s.page(), /saved in this browser only/);
  for (const at of ['ov', 'ln', 'husr', 'crs', 'pay']) { w.AT = at; w.adRender(); await sleep(20); assert.equal(w.AT, 'hamb', at); assert.deepEqual(s.menu(), ['Ambassadors']); }
  assert.deepEqual([...new Set(s.calls)], ['ambassadors'], 'nothing else is asked from the server');
  assert.match(w.document.querySelector('.dtop').textContent, /Kavi R.*Ambassador Coordinator/);
  assert.deepEqual(s.errors, []);
});

test('a coordinator reads the message of an active ambassador, then emails it', async () => {
  const s = await asStaff('coordinator', [], { ...AMB, status: 'active' }), w = s.w, c = s.client, sent = [];
  assert.match(s.page(), /Send message/); assert.doesNotMatch(s.page(), /Pause\b|Approve\b/);
  c.ambassadorMessage = (id, url) => { sent.push(['read', id, url]); return Promise.resolve({ data: { data: { subject: 'Happy', text: 'Hi link', html: '<p>Hi "link"</p>' } }, error: null }); };
  c.ambassadorSend = (id) => { sent.push(['send', id]); return Promise.resolve({ data: { data: { id, welcomeSentAt: '2026-12-31T06:00:00Z' } }, error: null }); };
  let box, answer = { isDenied: true }; const opened = []; w.open = (u) => opened.push(u);
  w.Swal = { fire: (o) => { box = o; return Promise.resolve(o.toast ? {} : answer); }, isVisible: () => false };
  w.hubAmbMsg('a1'); await sleep(40);
  const e = w.document.createElement('div'); e.innerHTML = box.html;
  assert.equal(e.querySelector('iframe').getAttribute('srcdoc'), '<p>Hi "link"</p>'); assert.equal(e.querySelector('iframe').getAttribute('sandbox'), '');
  assert.equal(opened[0], 'https://wa.me/919876543210?text=Hi%20link'); assert.equal(sent.length, 1, 'WhatsApp sends no email');
  answer = { isConfirmed: true }; w.hubAmbMsg('a1'); await sleep(60);
  assert.deepEqual(sent.at(-1), ['send', 'a1']); assert.match(s.page(), /Send again/);
  assert.deepEqual(s.errors, []);
});

test('Industry Connect opens Jobs & internships only', async () => {
  const s = await asStaff('industry'), w = s.w;
  assert.deepEqual([w.US.co, w.US.ttl, w.CLOUD.staff], [2, 'Industry Connect', false]); assert.equal(s.menu().length, 1); assert.match(s.menu()[0], /Jobs & internships/);
  for (const at of ['ov', 'husr', 'hamb', 'crs']) { w.AT = at; w.adRender(); await sleep(20); assert.equal(w.AT, 'jobs', at); }
  assert.deepEqual([...new Set(s.calls)], ['live-jobs'], 'nothing else is asked from the server');
  assert.doesNotMatch(w.document.querySelector('.adm').textContent, /Restore default listings|Eligible after/);
  assert.deepEqual(s.errors, []);
});

test('a coordinator has one code of their own: link, WhatsApp, members', async () => {
  const s = await asStaff('coordinator', [], { ...AMB, isMine: true, ambassadorType: 'coordinator', status: 'active', referralCode: 'CA-ABC234', memberCount: 2 }), w = s.w, box = w.document.querySelector('.hbmy'); let url = '';
  assert.match(box.textContent, /CA-ABC234.*courses\?ref=CA-ABC234.*My members \(2\)/);
  w.open = (u) => { url = decodeURIComponent(u); }; w.hubMyShare(); assert.match(url, /^https:\/\/wa\.me\/.*ref=CA-ABC234/s);
  assert.equal(w.document.querySelectorAll('.adm tbody .hbcode').length, 0, 'not in the list of ambassadors');
});

test('Admin → Users: an admin adds, changes and removes staff logins; a mentor cannot', async () => {
  const acc = [{ id: 'staff-1', email: 'kavi@ingage.in', full_name: 'Kavi R', staff_role: 'admin', confirmed_at: 'x' }, { id: 'c9', email: 'coord@ingage.in', full_name: 'Co R', staff_role: 'coordinator', confirmed_at: 'x' }];
  const s = await asStaff('admin', acc), w = s.w;
  assert.equal(w.CLOUD.staff, true); assert.ok(s.menu().length > 8);
  w.AT = 'husr'; w.adRender(); await sleep(60);
  assert.match(s.page(), /Add staff login/); assert.match(s.page(), /COORDINATOR/);
  assert.equal(w.document.querySelectorAll('.adm .hbtbl .hbdel').length, 1, 'not on your own row');
  let box; w.Swal = { fire: (o) => { box = o; const e = w.document.createElement('div'); e.innerHTML = o.html; w.document.body.appendChild(e); return { then: (f) => { box.done = f; } }; }, showValidationMessage: (m) => { box.bad = m; }, isVisible: () => false };
  w.hubStaffEdit();
  assert.equal(w.$('hs_p').type, 'password');
  assert.equal(box.preConfirm(), false); assert.match(box.bad, /name/);
  w.$('hs_n').value = 'New One'; w.$('hs_e').value = 'new@ingage.in'; w.$('hs_r').value = 'coordinator'; w.$('hs_p').value = 'short';
  assert.equal(box.preConfirm(), false); assert.match(box.bad, /Password/);
  w.$('hs_p').value = 'Passw0rd1';
  box.done({ isConfirmed: true, value: box.preConfirm() }); await sleep(40);
  const sent = s.calls.find((c) => c[0] == 'save')[1];
  assert.deepEqual([sent.email, sent.fullName, sent.role, sent.password], ['new@ingage.in', 'New One', 'coordinator', 'Passw0rd1']);
  assert.doesNotMatch(JSON.stringify({ ...w.localStorage }), /Passw0rd1/, 'the password is not kept in the browser');
  const m = await asStaff('mentor', [{ ...acc[0], staff_role: 'mentor' }, acc[1]]);
  m.w.AT = 'husr'; m.w.adRender(); await sleep(60);
  assert.match(m.page(), /MENTOR/); assert.doesNotMatch(m.page(), /Add staff login|Change role/);
  assert.deepEqual(s.errors, []);
});

test('one course record without its lesson list does not leave Admin blank', async () => {
  const s = await loadSite({ storage: { sf_users: JSON.stringify({ 'a@test.in': { n: 'Arun', h: '', p: 'email' } }), sf_enr: JSON.stringify({ 'a@test.in': { 6: { amt: 4999, inv: 'X' } } }) } });
  s.w.go({ email: 'boss', name: 'Admin', role: 'a' }); await sleep(60);
  assert.ok(s.w.document.querySelectorAll('.ads .chip').length > 8);
  assert.deepEqual(s.errors, []);
});
