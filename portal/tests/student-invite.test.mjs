// Admin lists with the backend (career-hub.js: Users, College registrations, Learners) and the "Create your password" page
// (student-invite.js, also for password links) → dashboard. Lists show 20 rows a page with Previous / Next.
// the backend is a fake in this file: nothing reaches the real project.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSite, sleep } from './helpers.mjs';

const SB = { url: 'https://sb.test', key: 'anon-test' };
const plain = (o) => JSON.parse(JSON.stringify(o)); // objects made inside the page
const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const iso = (n) => new Date(Date.UTC(2026, 11, 1, 0, n)).toISOString();
const col = (i, o = {}) => ({ code: 'CR-2026-' + String(i).padStart(5, '0'), status: 'new', college: 'College ' + i, rep: 'Dr. ' + i, email: 'c' + i + '@test.in', created_at: iso(i), ...o });

// a tiny in-memory backend: the admin lists, profiles, staff, auth and the emails sent
function fakeApi({ students = [], colleges = [], profiles = [], staff = [], accounts = null } = {}) {
  const db = { students, colleges, erased: [], profiles, staff, otp: [], resets: [], opts: [], rpc: [], updates: [], session: null, on: [], otpError: '', up: [], signed: [], upError: '' };
  const tables = { student_records: () => db.students, college_registrations: () => db.colleges, course_batches: () => [], profiles: () => db.profiles, staff: () => db.staff };
  const from = (t) => {
    const filt = []; let rng = null; const all = (tables[t] || (() => []))();
    const o = {
      select: () => o, order: () => o, limit: () => o, delete: () => o,
      in: (k, ids) => { for (const id of ids) { const i = all.findIndex((x) => x[k] == id); if (i > -1) all.splice(i, 1); } return o; },
      eq: (k, v) => { filt.push([k, v]); return o; }, range: (a, b) => { rng = [a, b]; return o; },
      maybeSingle: () => Promise.resolve({ data: null, error: null }),
      upsert: (body) => { [].concat(body).forEach((b) => Object.assign(all.find((x) => x.code == b.code), b)); return Promise.resolve({ error: null }); },
      insert: (body) => { [].concat(body).forEach((b) => all.unshift({ code: 'NEW-' + (all.length + 1), created_at: new Date().toISOString(), ...b })); return Promise.resolve({ error: null }); }, // the server gives the code
      then: (f, r) => {
        let d = all.filter((x) => filt.every(([k, v]) => String(x[k] || '').toLowerCase() == v));
        if (rng) d = d.slice(rng[0], rng[1] + 1);
        return Promise.resolve({ data: d, error: null }).then(f, r);
      },
    };
    return o;
  };
  const user = { id: 'u-asha', email: 'asha@test.in', user_metadata: { full_name: 'Asha R' } };
  const storage = { from: (b) => ({
    upload: (p, file, o) => { db.up.push({ bucket: b, path: p, name: file.name, contentType: o.contentType, upsert: o.upsert }); return Promise.resolve(db.upError ? { data: null, error: { message: db.upError } } : { data: { path: p }, error: null }); },
    createSignedUrl: (p, sec) => { db.signed.push([b, p, sec]); return Promise.resolve({ data: { signedUrl: 'https://sb.test/sign/' + p }, error: null }); },
  }) };
  const main = {
    from, storage,
    eraseAccounts: (l) => { db.erased.push(...l); return Promise.resolve({ data: { data: { erased: l.filter((e) => !/boss/.test(e)), kept: l.filter((e) => /boss/.test(e)) } } }); },
    rpc: (n) => { db.rpc.push(n); if (n == 'hub_accounts') return Promise.resolve({ data: accounts || db.profiles.map((p) => ({ ...p, created_at: p.updated_at, provider: 'email', staff_role: (db.staff.find((x) => x.user_id == p.id) || {}).role || null })), error: null }); return Promise.resolve({ data: n == 'is_staff' ? true : 1, error: null }); },
    auth: {
      getSession: () => Promise.resolve({ data: { session: db.session } }),
      onAuthStateChange: (fn) => { db.on.push(fn); },
      setSession: (t) => {
        // a token in the address (older links), or the login cookie the server set (#signed_in=1)
        if (t.access_token != 'good' && !(db.cookie && !t.access_token)) return Promise.resolve({ data: {}, error: { message: 'Invalid Refresh Token' } });
        db.session = { token_type: 'cookie', user };
        setTimeout(() => db.on.forEach((fn) => fn('SIGNED_IN', db.session)), 0);
        return Promise.resolve({ data: { user, session: db.session }, error: null });
      },
      updateUser: (o) => { db.updates.push(o); return Promise.resolve({ data: { user }, error: null }); },
      signInWithPassword: () => Promise.resolve({ data: {}, error: { message: 'no' } }), signOut() {},
      signInWithOtp: () => { throw new Error('invites must use the separate email client'); },
    },
  };
  main.auth.resetPasswordForEmail = (e, o) => { db.resets.push([e, o.redirectTo]); return Promise.resolve({ data: {}, error: null }); };
  const mailer = { auth: { signInWithOtp: (o) => { db.otp.push(o); return Promise.resolve({ data: {}, error: db.otpError ? { message: db.otpError } : null }); } } };
  db.createClient = (url, key, opts) => { db.opts.push(opts || {}); return opts && opts.auth && opts.auth.flowType == 'implicit' ? mailer : main; };
  return db;
}
async function admin(db, tab, url = 'https://site.test/#home') {
  const s = await loadSite({ url, api: SB, createClient: db.createClient });
  const w = s.w, fires = [];
  w.Swal.fire = (o) => { fires.push(o); return Promise.resolve({}); };
  w.CLOUD.staff = true; w.US = { email: 'santheeshthor@gmail.com', name: 'Admin', role: 'a' }; w.upd();
  w.AT = tab; w.location.hash = '#admin'; await sleep(120);
  return Object.assign(s, { fires });
}

test('College registrations: 10 rows a page with Previous / Next, search, edit and delete on the server', async () => {
  const db = fakeApi({ colleges: Array.from({ length: 45 }, (_, i) => col(i + 1)) });
  const s = await admin(db, 'hcol'); const w = s.w;
  const rows = () => [...w.document.querySelectorAll('.hbtbl tbody tr')].map(text), pg = () => text(w.document.querySelector('.hbpg'));
  assert.equal(rows().length, 10); assert.match(pg(), /Showing 1–10 of 45.*Previous.*Page 1 of 5.*Next/);
  assert.match(rows()[0], /College 45/, 'the newest first');
  assert.ok(w.document.querySelector('.hbpg button').disabled, 'Previous is off on page 1');
  w.hubPg(1); await sleep(10); assert.match(pg(), /Showing 11–20 of 45/); assert.equal(rows().length, 10);
  w.hubPg(3); await sleep(10); assert.match(pg(), /Showing 41–45 of 45/); assert.equal(rows().length, 5);
  assert.ok([...w.document.querySelectorAll('.hbpg button')].pop().disabled, 'Next is off on the last page');
  w.hubQ('College 4'); await sleep(400);
  assert.equal(w.document.querySelector('.hbpg'), null, 'a search starts again on page 1 (7 matches: no pager)');
  assert.equal(rows().length, 7);
  // edit and delete reach the server; the list is read again
  w.Swal.fire = (o) => { if (!o.preConfirm) return Promise.resolve({ isConfirmed: true }); const b = w.document.createElement('div'); b.innerHTML = o.html; w.document.body.appendChild(b); w.$('hf__st').value = 'contacted'; w.$('hf_note').value = 'Called'; const v = o.preConfirm(); b.remove(); return Promise.resolve({ isConfirmed: true, value: v }); };
  w.hubEdit('college', 'CR-2026-00045'); await sleep(60);
  assert.deepEqual([db.colleges.find((x) => x.college == 'College 45').status, db.colleges.find((x) => x.college == 'College 45').note], ['contacted', 'Called']);
  assert.match(rows().find((r) => /College 45/.test(r)), /Contacted/);
  w.hubDel('college', 'CR-2026-00045'); await sleep(60);
  assert.equal(db.colleges.length, 44); assert.equal(rows().length, 6);
  assert.deepEqual(s.errors, []);
});

test('Learners with the backend: a new learner is saved on the server; delete erases the account and the record; a staff account is kept', async () => {
  const db = fakeApi({ students: [{ code: 'ING-000001', status: 'active', name: 'Asha R', email: 'asha@test.in', courses: ['IoT'], fees: { IoT: 499 }, created_at: iso(1) }, { code: 'ING-000002', status: 'active', name: 'Boss', email: 'boss@test.in', courses: [], created_at: iso(2) }] });
  const s = await admin(db, 'ln'); const w = s.w;
  w.hubStudentsIn(db.students.slice()); w.adRender();
  const rows = () => [...w.document.querySelectorAll('#adlt tr')].map(text);
  assert.match(rows().find((r) => /asha@/.test(r)), /Asha R.*IoT/);
  const fires = []; w.Swal.fire = (o) => { fires.push(o); if (!o.preConfirm) return Promise.resolve({ isConfirmed: true }); const b = w.document.createElement('div'); b.innerHTML = o.html; w.document.body.appendChild(b); w.$('hf_name').value = 'New One'; w.$('hf_email').value = 'new@test.in'; const v = o.preConfirm(); b.remove(); return Promise.resolve({ isConfirmed: true, value: v }); };
  w.hubEdit('student'); await sleep(80);
  const n = db.students.find((x) => x.email == 'new@test.in');
  assert.deepEqual([n.name, n.status, n.origin, n.code], ['New One', 'active', 'Added by admin', 'NEW-3']);
  assert.ok(rows().some((r) => /New One/.test(r)), rows().join(' | '));
  w.hubDelLearner('asha@test.in'); await sleep(60);
  assert.deepEqual(db.erased, ['asha@test.in']); assert.ok(!db.students.some((x) => x.email == 'asha@test.in'));
  assert.ok(!rows().some((r) => /asha@/.test(r)));
  w.hubDelLearner('boss@test.in'); await sleep(60);
  assert.match(fires.at(-1).text, /staff account/); assert.ok(db.students.some((x) => x.email == 'boss@test.in'), 'nothing is deleted');
  assert.deepEqual(s.errors, []);
});

test('the email link opens "Create your password"; saving signs the student in, tells Admin and opens the dashboard', async () => {
  const db = fakeApi();
  const s = await loadSite({ url: 'https://site.test/#access_token=good&refresh_token=r1&expires_in=3600&token_type=bearer&type=magiclink', api: SB, createClient: db.createClient });
  const w = s.w, fires = []; w.Swal.fire = (o) => { fires.push(o); return Promise.resolve({}); };
  await sleep(60);
  assert.equal(w.location.hash, '#set-password'); assert.doesNotMatch(w.location.href, /access_token/, 'the one-time tokens leave the address');
  assert.ok(w.$('set-password').classList.contains('on'), 'the page is shown');
  assert.match(text(w.$('spw')), /Signed in as asha@test\.in/);
  w.$('spw_p').value = 'short1'; w.$('spw_p2').value = 'short1'; w.spwSave(); await sleep(10);
  assert.equal(db.updates.length, 0); assert.match(fires.at(-1).title, /8–72 characters/);
  w.$('spw_p').value = 'Learn2026!'; w.$('spw_p2').value = 'Learn2026?'; w.spwSave(); await sleep(10);
  assert.equal(db.updates.length, 0); assert.match(fires.at(-1).title, /do not match/);
  w.$('spw_p2').value = 'Learn2026!'; w.spwSave(); await sleep(80);
  assert.deepEqual(plain(db.updates), [{ password: 'Learn2026!' }]);
  assert.ok(db.rpc.includes('hub_password_set'), 'Admin sees "Password created"');
  assert.equal(w.US && w.US.email, 'asha@test.in'); assert.equal(w.US.role, 's');
  assert.equal(w.location.hash, '#learn', 'the student dashboard opens');
  assert.deepEqual(s.errors, []);
});

test('email link with the login in a cookie: the address has no tokens, the page signs in with the cookie', async () => {
  const db = fakeApi(); db.cookie = true;
  const s = await loadSite({ url: 'https://site.test/#signed_in=1&expires_at=1999999999&type=magiclink', api: SB, createClient: db.createClient });
  const w = s.w; w.Swal.fire = () => Promise.resolve({});
  await sleep(60);
  assert.equal(w.location.hash, '#set-password');
  assert.doesNotMatch(w.location.href, /signed_in|expires_at/, 'the address is cleaned');
  assert.match(text(w.$('spw')), /Signed in as asha@test\.in/);
  assert.deepEqual(s.errors, []);
});

test('inside the website: the link goes to /set-password, and the tokens kept by the website are used', async () => {
  const db = fakeApi();
  const s = await loadSite({ url: 'https://site.test/lms/index.html#set-password', session: { sf_invite: 'access_token=good&refresh_token=r1&type=signup' }, api: SB, createClient: db.createClient });
  const w = s.w; await sleep(60);
  assert.equal(w.setPwLink(), 'https://site.test/set-password');
  assert.match(text(w.$('spw')), /Signed in as asha@test\.in/);
  assert.equal(w.sessionStorage.getItem('sf_invite'), null, 'used once');
  assert.ok(w.document.querySelector('#set-password > .fxbrand'), 'logo header like the other form pages');
  assert.deepEqual(s.errors, []);
});

test('password-reset link: always asks for the new password, also when the account already has one', async () => {
  const db = fakeApi({ students: [{ code: 'S1', email: 'asha@test.in', login: 'password' }] }); db.cookie = true;
  const s = await loadSite({ url: 'https://site.test/lms/index.html#set-password', session: { sf_invite: 'signed_in=1&expires_at=1999999999&type=recovery' }, api: SB, createClient: db.createClient });
  const w = s.w; w.Swal.fire = () => Promise.resolve({}); await sleep(80);
  assert.match(text(w.$('set-password')), /Set a new password/); assert.ok(w.$('spw_p'), 'the new-password form');
  assert.doesNotMatch(text(w.$('spw')), /new course has been added/);
  w.$('spw_p').value = w.$('spw_p2').value = 'Fresh2026'; w.spwSave(); await sleep(80);
  assert.deepEqual(plain(db.updates), [{ password: 'Fresh2026' }]);
  assert.deepEqual(s.errors, []);
});

test('Forgot password sends people back to /set-password; an expired reset link sends another reset link', async () => {
  const db = fakeApi();
  const s = await loadSite({ url: 'https://site.test/lms/index.html#set-password', session: { sf_invite: 'error=access_denied&error_code=otp_expired&error_description=expired&type=recovery' }, api: SB, createClient: db.createClient });
  const w = s.w; w.Swal.fire = () => Promise.resolve({}); await sleep(80);
  assert.match(text(w.$('spw')), /expired or was already used/);
  w.$('spw_e').value = 'asha@test.in'; w.spwResend(); await sleep(40);
  w.showLogin(); w.step(6); w.$('fpe').value = 'asha@test.in'; w.forgot(); await sleep(40);
  assert.deepEqual(plain(db.resets), [['asha@test.in', 'https://site.test/set-password'], ['asha@test.in', 'https://site.test/set-password']]);
  assert.equal(db.otp.length, 0, 'not a sign-in link'); assert.equal(w.$('fpb').disabled, false);
  assert.deepEqual(s.errors, []);
});

test('an expired link offers a new one (only to existing accounts)', async () => {
  const db = fakeApi();
  const s = await loadSite({ url: 'https://site.test/#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired', api: SB, createClient: db.createClient });
  const w = s.w; await sleep(60);
  assert.equal(w.location.hash, '#set-password');
  assert.match(text(w.$('spw')), /expired or was already used/);
  w.$('spw_e').value = 'Asha@test.in'; w.spwResend(); await sleep(40);
  assert.deepEqual(plain(db.otp), [{ email: 'asha@test.in', options: { shouldCreateUser: false, emailRedirectTo: 'https://site.test/' } }]);
  assert.match(text(w.$('spw')), /a new link is on its way/);
  assert.deepEqual(s.errors, []);
});

test('without the backend the page explains', async () => {
  const s = await loadSite({ url: 'https://site.test/#set-password' }); const w = s.w;
  assert.match(text(w.$('spw')), /needs the site to be online/);
  assert.deepEqual(s.errors, []);
});

test('fee payment form: the course fee is filled in, from the prices set in Admin', async () => {
  const db = fakeApi();
  const programs = [['Google Generative AI Program', 499], ['Google Data Analytics Program', 650]].map(([programTitle, price]) => ({ title: programTitle, programTitle, price, slug: 'x' }));
  let asked = 0;
  const net = async (u) => (u.includes('/api/website/courses?type=google') ? (asked++, { ok: true, status: 200, json: async () => ({ data: programs }) }) : null);
  const s = await loadSite({ url: 'https://site.test/#register', api: SB, createClient: db.createClient, net });
  const w = s.w, $ = w.$; await sleep(60);
  assert.equal(asked, 1, 'the programs are read once');
  const pick = async (t) => { $('rg_c').value = t; $('rg_c').dispatchEvent(new w.Event('change')); await sleep(20); };
  assert.equal($('rg_a').value, ''); assert.match(text($('rg_ot')), /Select the course/);
  await pick('Google Generative AI Program');
  assert.equal($('rg_a').value, '499'); assert.match(text($('rg_sum')), /Course fee₹499\.00.*Due today₹499\.00/); assert.match(text($('rg_b')), /Pay ₹499 securely/);
  await pick('IT Network System Administrator');
  assert.equal($('rg_a').value, '4999');
  await pick('Google Data Analytics Program');
  assert.equal($('rg_a').value, '650', 'the price set in Admin');
  assert.deepEqual(s.errors, []);
});

test('Admin → Users: the staff first, learner logins one click away, with how and when they sign in', async () => {
  const db = fakeApi({ accounts: [
    { id: 'a1', email: 'Priya@Test.in', full_name: 'Priya S', phone: '9000000009', provider: 'google', created_at: iso(5), last_sign_in_at: '2026-12-05T10:30:00Z', confirmed_at: iso(5), staff_role: null },
    { id: 'a2', email: 'new@test.in', full_name: '', phone: '', provider: 'email', created_at: iso(6), last_sign_in_at: null, confirmed_at: null, staff_role: null },
    { id: 'a3', email: 'admin@ingageedutech.com', full_name: 'InGage Admin', phone: '', provider: 'email', created_at: iso(1), last_sign_in_at: '2026-12-06T09:00:00Z', confirmed_at: iso(1), staff_role: 'admin' },
  ] });
  const s = await admin(db, 'husr'); const w = s.w;
  assert.ok(db.rpc.includes('hub_accounts'));
  assert.deepEqual([...w.document.querySelectorAll('.hbtbl thead th')].map(text), ['Name', 'Role', 'Signs in with', 'Joined', 'Last login']);
  const rows = () => [...w.document.querySelectorAll('.hbtbl tbody tr')].map(text);
  assert.equal(rows().length, 1, rows().join(' | ')); assert.match(rows()[0], /InGage Admin.*admin@ingageedutech\.com.*ADMIN.*Email \+ password.*6 Dec 2026/);
  w.hubV('who', 'learner');
  assert.equal(rows().length, 2);
  assert.ok(rows().some((r) => /Priya S.*priya@test\.in.*9000000009.*LEARNER.*Google.*5 Dec 2026/.test(r)), rows().join(' | '));
  assert.ok(rows().some((r) => /new.*new@test\.in.*Email \+ password.*Never/.test(r)), 'never logged in');
  assert.deepEqual(s.errors, []);
});

