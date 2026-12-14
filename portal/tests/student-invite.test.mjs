// Student invites (student-invite.js + career-hub.js): Verify payment → invite email → the student's own
// "Create your password" page → dashboard. Admin lists show 20 rows a page with Previous / Next.
// the backend is a fake in this file: nothing reaches the real project.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSite, sleep } from './helpers.mjs';

const SB = { url: 'https://sb.test', key: 'anon-test' };
const plain = (o) => JSON.parse(JSON.stringify(o)); // objects made inside the page
const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const iso = (n) => new Date(Date.UTC(2026, 11, 1, 0, n)).toISOString();
const reg = (i, o = {}) => ({ id: 'r' + i, kind: 'registration', status: 'pending', deleted: false, created_at: iso(i), updated_at: iso(i),
  data: Object.assign({ name: 'Student ' + i, email: 's' + i + '@test.in', phone: '90000000' + String(i).padStart(2, '0'), course: 'Google Generative AI Program' }, o) });

// a tiny in-memory the backend: hub_records, profiles, staff, auth and the invite emails sent
function fakeApi({ hub = [], profiles = [], staff = [], accounts = null } = {}) {
  const db = { hub, profiles, staff, otp: [], opts: [], rpc: [], updates: [], session: null, on: [], otpError: '', up: [], signed: [], upError: '' };
  const tables = { hub_records: () => db.hub, profiles: () => db.profiles, staff: () => db.staff };
  const from = (t) => {
    const filt = []; let rng = null;
    const o = {
      select: () => o, order: () => o, limit: () => o, in: () => o, delete: () => o,
      eq: (k, v) => { filt.push([k, v]); return o; }, range: (a, b) => { rng = [a, b]; return o; },
      maybeSingle: () => Promise.resolve({ data: null, error: null }),
      upsert: (body) => { [].concat(body).forEach((b) => { const i = db.hub.findIndex((x) => x.id == b.id); if (i > -1) db.hub[i] = Object.assign({}, db.hub[i], b); else db.hub.push(b); }); return Promise.resolve({ error: null }); },
      insert: (b) => { db.hub.push({ id: 'h' + db.hub.length, status: 'pending', deleted: false, created_at: new Date().toISOString(), ...b }); // as the server does
         return Promise.resolve({ error: null }); },
      then: (f, r) => {
        let d = (tables[t] || (() => []))().filter((x) => filt.every(([k, v]) => (k == 'email' ? String((x.data || {}).email || '').toLowerCase() : x[k]) == v));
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

test('Verify payment: student + user accounts are made and the invite email goes out; the status becomes Invited', async () => {
  const db = fakeApi({ hub: [reg(1, { name: 'Asha R', email: 'Asha@Test.in', phone: '9000000001' })] });
  const s = await admin(db, 'hreg'); const w = s.w;
  assert.match(text(w.document.querySelector('.hbtbl tbody')), /Asha R.*Pending/);
  w.hubSet('r1', 'verified'); await sleep(80);
  // the email: a separate client (links work on the student's own device; the admin stays signed in)
  assert.equal(db.otp.length, 1);
  assert.deepEqual(plain(db.otp[0]), { email: 'asha@test.in', options: { shouldCreateUser: true, emailRedirectTo: 'https://site.test/', data: { full_name: 'Asha R', phone: '9000000001' } } });
  const mo = db.opts.find((o) => o.auth && o.auth.flowType == 'implicit');
  assert.ok(mo && mo.auth.persistSession === false && mo.auth.detectSessionInUrl === false, 'the email client keeps no session');
  const r = db.hub.find((x) => x.id == 'r1');
  assert.equal(r.status, 'invited'); assert.ok(r.data.invitedAt && r.data.verifiedAt);
  const st = db.hub.filter((x) => x.kind == 'student'), us = db.hub.filter((x) => x.kind == 'user');
  assert.equal(st.length, 1); assert.equal(st[0].data.code, 'ING-000001');
  assert.equal(us.length, 1); assert.deepEqual([us[0].data.role, us[0].data.origin, us[0].data.email], ['student', 'Registration', 'Asha@Test.in']);
  assert.match(String(s.fires.at(-1).title), /1 updated · 1 student account created · Invite email sent to Asha@Test.in/);
  // Registrations: Resend invite on Invited rows; the manual "Mark invited" / "Password created" buttons are gone
  w.hubV('st', 'invited'); await sleep(10);
  const acts = text(w.document.querySelector('.hbtbl tbody'));
  assert.match(acts, /Invited.*Resend invite/); assert.doesNotMatch(acts, /Mark invited|Password created/);
  // Students: the Login column tells the admin where the student is
  w.AT = 'hstu'; w.hubResetView(); w.adRender(); await sleep(10);
  assert.match(text(w.document.querySelector('.hbtbl thead')), /Login/);
  assert.match(text(w.document.querySelector('.hbtbl tbody')), /ING-000001.*Asha R.*Invite sent/);
  assert.deepEqual(s.errors, []);
});

test('an invite that cannot be sent keeps the row Verified, says why, and Send invite tries again', async () => {
  const db = fakeApi({ hub: [reg(2, { status: 'pending' })] });
  db.otpError = 'Email rate limit exceeded';
  const s = await admin(db, 'hreg'); const w = s.w;
  w.hubSet('r2', 'verified'); await sleep(80);
  assert.equal(db.hub.find((x) => x.id == 'r2').status, 'verified');
  const f = s.fires.at(-1);
  assert.equal(f.icon, 'warning'); assert.match(f.html, /s2@test\.in.*Too many emails were sent just now/);
  w.hubV('st', 'verified'); await sleep(10);
  const b = [...w.document.querySelectorAll('.hbtbl tbody button')].find((x) => /Send invite/.test(x.textContent));
  assert.ok(b, 'Send invite button on Verified rows');
  db.otpError = ''; b.click(); await sleep(80);
  assert.equal(db.hub.find((x) => x.id == 'r2').status, 'invited');
  assert.equal(db.otp.length, 2);
  assert.deepEqual(s.errors, []);
});

test('lists show 20 rows a page with Previous / Next; Users also lists sign-in accounts', async () => {
  const hub = []; for (let i = 1; i <= 45; i++) hub.push(reg(i));
  const db = fakeApi({ hub, profiles: [{ id: 'p1', email: 'Self@Test.in', full_name: 'Self Learner', updated_at: iso(1) }, { id: 'p0', email: 'santheeshthor@gmail.com', full_name: 'Sandy', updated_at: iso(0) }], staff: [{ user_id: 'p0', role: 'admin' }] });
  const s = await admin(db, 'hreg'); const w = s.w;
  const rows = () => w.document.querySelectorAll('.hbtbl tbody tr').length, pg = () => text(w.document.querySelector('.hbpg'));
  assert.equal(rows(), 20); assert.match(pg(), /Showing 1–20 of 45.*Previous.*Page 1 of 3.*Next/);
  assert.ok(w.document.querySelector('.hbpg button').disabled, 'Previous is off on page 1');
  w.hubPg(1); await sleep(10); assert.match(pg(), /Showing 21–40 of 45/); assert.equal(rows(), 20);
  w.hubPg(1); await sleep(10); assert.match(pg(), /Showing 41–45 of 45/); assert.equal(rows(), 5);
  assert.ok([...w.document.querySelectorAll('.hbpg button')].pop().disabled, 'Next is off on the last page');
  // select all = the rows on this page
  w.document.querySelector('.hbtbl thead input').click(); await sleep(10);
  assert.match(text(w.document.querySelector('.hbbulk')), /5 selected/);
  w.hubQ('Student 4'); await sleep(400);
  assert.equal(w.document.querySelector('.hbpg'), null, 'a search starts again on page 1 (7 matches: no pager)');
  assert.equal(rows(), 7);
  // Users: the sign-in accounts from the backend (staff marked), with their login
  w.AT = 'husr'; w.hubResetView(); w.adRender(); await sleep(10);
  const u = text(w.document.querySelector('.hbtbl tbody'));
  assert.match(u, /Self Learner.*self@test\.in.*Self sign-up.*STUDENT.*Email \+ password/, 'a learner account');
  assert.match(u, /Sandy.*santheeshthor@gmail\.com.*Staff.*ADMIN/);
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

test('without the backend the page explains, and verifying still works in this browser', async () => {
  const s = await loadSite({ url: 'https://site.test/#set-password' }); const w = s.w;
  assert.match(text(w.$('spw')), /needs the site to be online/);
  let got = ''; w.hubInvite({ email: 'a@test.in' }, (e) => { got = e; });
  assert.match(got, /need the site to be connected to the InGage backend/);
  assert.deepEqual(s.errors, []);
});

test('fee payment form: the Axis Bank QR, the course fee filled in, and the receipt kept in server file storage', async () => {
  const db = fakeApi();
  const programs = [['Google Generative AI Program', 499], ['Google Cyber Security Program', 499], ['Google Data Analytics Program', 650], ['Google Cloud Engineering Program', 499]].map(([programTitle, price]) => ({ title: programTitle, programTitle, price, slug: 'x' }));
  let asked = 0;
  const net = async (u) => (u.includes('/api/website/courses?type=google') ? (asked++, { ok: true, status: 200, json: async () => ({ data: programs }) }) : null);
  const s = await loadSite({ url: 'https://site.test/#register', api: SB, createClient: db.createClient, net });
  const w = s.w, $ = w.$, fires = []; w.Swal.fire = (o) => { fires.push(o); return Promise.resolve({}); };
  await sleep(60);
  assert.equal(asked, 1, 'the programs are read once');
  const img = w.document.querySelector('#rgf .rgqr img');
  assert.equal(img && img.getAttribute('src'), 'img/pay-qr.jpg', 'the bank QR picture');
  assert.match(text(w.document.querySelector('#rgf .rgqr')), /INGAGE TECHNOLOGIES/);
  const pick = async (t) => { $('rg_c').value = t; $('rg_c').dispatchEvent(new w.Event('change')); await sleep(20); };
  assert.equal($('rg_a').value, ''); assert.equal($('rg_a').placeholder, 'Select the course first');
  await pick('Google Generative AI Program');
  assert.equal($('rg_a').value, '499'); assert.ok($('rg_a').readOnly, 'the fee is filled in, not typed');
  assert.match(text($('rg_ah')), /Course fee for Google Generative AI Program: ₹499/); assert.equal(text($('rg_qa')), 'Pay ₹499');
  await pick('IT Network System Administrator');
  assert.equal($('rg_a').value, '4999');
  await pick('Google Cyber Security Program');
  assert.equal($('rg_a').value, '499'); assert.ok($('rg_a').readOnly);
  await pick('Google Data Analytics Program');
  assert.equal($('rg_a').value, '650', 'the price set in Admin');
  // submit: the receipt goes to the private bucket, the record keeps its path
  await pick('Google Cloud Engineering Program');
  $('rg_n').value = 'Ravi K'; $('rg_p').value = '9000000002'; $('rg_co').value = 'PSG'; $('rg_pn').value = 'Ravi K'; $('rg_t').value = 'T123'; $('rg_u').value = '412345678901'; $('rg_e').value = 'ravi@test.in';
  Object.defineProperty($('rg_f'), 'files', { value: [new w.File(['x'], 'pay.PNG', { type: 'image/png' })] });
  w.document.querySelector('input[name="rg_m"][value="qr"]').checked = true; w.hubPayMode(); // "I already paid" (QR / bank)
  w.hubRegister(w.document.querySelector('#rgf .fxsub')); await sleep(60);
  assert.match(text($('rgf')), /Thank you, Ravi K/);
  assert.equal(db.up.length, 1);
  assert.deepEqual(plain({ ...db.up[0], path: '' }), { bucket: 'receipts', path: '', name: 'pay.PNG', contentType: 'image/png', upsert: false });
  assert.match(db.up[0].path, /^registration\/[\w-]+\.png$/);
  const r = db.hub.find((x) => x.kind == 'registration');
  assert.equal(r.data.amount, 499); assert.equal(r.data.receiptPath, db.up[0].path); assert.equal(r.data.receipt, undefined);
  // Admin opens the receipt with a short-lived link
  w.CLOUD.staff = true; w.US = { email: 'santheeshthor@gmail.com', name: 'Admin', role: 'a' }; w.upd();
  w.AT = 'hreg'; w.location.hash = '#admin'; await sleep(120);
  const a = [...w.document.querySelectorAll('.hbtbl a')].find((x) => /Receipt/.test(x.textContent)); assert.ok(a, 'Receipt link in Admin');
  let opened = ''; w.open = () => ({ location: { set href(u) { opened = u; } }, close() {} });
  a.click(); await sleep(20);
  assert.deepEqual(plain(db.signed), [['receipts', r.data.receiptPath, 600]]);
  assert.equal(opened, 'https://sb.test/sign/' + r.data.receiptPath);
  assert.deepEqual(s.errors, []);
});

test('if the receipt upload fails the payment details are still saved', async () => {
  const db = fakeApi(); db.upError = 'Bucket not found';
  const s = await loadSite({ url: 'https://site.test/#register', api: SB, createClient: db.createClient });
  const w = s.w, $ = w.$; await sleep(30);
  $('rg_c').value = 'IT Network System Administrator'; w.hubFee();
  $('rg_n').value = 'Mani'; $('rg_p').value = '9000000003'; $('rg_co').value = 'X'; $('rg_pn').value = 'Mani'; $('rg_t').value = 'T9'; $('rg_u').value = '412345678909'; $('rg_e').value = 'mani@test.in';
  Object.defineProperty($('rg_f'), 'files', { value: [new w.File(['x'], 'r.jpg', { type: 'image/jpeg' })] });
  w.document.querySelector('input[name="rg_m"][value="qr"]').checked = true; w.hubPayMode(); // "I already paid" (QR / bank)
  w.hubRegister(w.document.querySelector('#rgf .fxsub')); await sleep(60);
  const r = db.hub.find((x) => x.kind == 'registration');
  assert.ok(r, 'saved'); assert.equal(r.data.amount, 4999); assert.equal(r.data.receiptError, 'Bucket not found'); assert.equal(r.data.receiptName, 'r.jpg');
  assert.match(text($('rgf')), /Thank you, Mani/);
  assert.deepEqual(s.errors, []);
});

test('Admin → Users shows every account with its login details (sign-in method, joined, last login)', async () => {
  const db = fakeApi({ accounts: [
    { id: 'a1', email: 'Priya@Test.in', full_name: 'Priya S', phone: '9000000009', provider: 'google', created_at: iso(5), last_sign_in_at: '2026-12-05T10:30:00Z', confirmed_at: iso(5), staff_role: null },
    { id: 'a2', email: 'new@test.in', full_name: '', phone: '', provider: 'email', created_at: iso(6), last_sign_in_at: null, confirmed_at: null, staff_role: null },
    { id: 'a3', email: 'admin@ingageedutech.com', full_name: 'InGage Admin', phone: '', provider: 'email', created_at: iso(1), last_sign_in_at: '2026-12-06T09:00:00Z', confirmed_at: iso(1), staff_role: 'admin' },
  ] });
  const s = await admin(db, 'husr'); const w = s.w;
  assert.ok(db.rpc.includes('hub_accounts'));
  assert.deepEqual([...w.document.querySelectorAll('.hbtbl thead th')].map(text), ['Name', 'Email', 'Role', 'Sign-in', 'Joined', 'Last login', 'Status', 'Actions']);
  const rows = [...w.document.querySelectorAll('.hbtbl tbody tr')].map(text);
  assert.equal(rows.length, 3);
  assert.ok(rows.some((r) => /Priya S.*9000000009.*priya@test\.in.*STUDENT.*Google.*5 Dec 2026/.test(r)), rows.join(' | '));
  assert.ok(rows.some((r) => /new.*new@test\.in.*Email \+ password.*Email not confirmed.*Never/.test(r)), 'never logged in');
  assert.ok(rows.some((r) => /InGage Admin.*ADMIN.*6 Dec 2026/.test(r)));
  assert.deepEqual(s.errors, []);
});

