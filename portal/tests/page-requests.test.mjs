import test from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { pick, loadSite, sleep } from './helpers.mjs';

const user = { id: 'learner1', email: 'learner@example.test', details: { fullName: 'Learner' }, signInMethod: 'email' };
const session = { user, expiresIn: 3600, expiresAt: Math.floor(Date.now() / 1000) + 3600 };
async function page(hash, storage = {}) {
  const requests = [];
  const s = await loadSite({
    url: 'https://site.test/#' + hash, storage, api: { url: 'https://api.test', key: 'public' },
    net: async (url) => {
      const name = new URL(url).pathname.split('/').pop();
      requests.push(name);
      const data = {
        'courses': { data: [] },
        ambassadors: { data: [{ id: 'amb1', ambassadorType: 'student', status: 'pending', fullName: 'Nila <b>K', email: 'n@example.test', phone: '9876543210', college: 'Anna University', department: 'CSE', referralCode: 'SA-ABC234', memberCount: 3 }] },
        amb1: { data: { id: 'amb1', status: 'active' } },
        members: { data: { totals: { members: 1, learning: 1, completed: 0, averageProgress: 40 }, members: [{ fullName: 'Ravi <i>', joinedOn: '2026-12-01T00:00:00Z', courses: [{ courseTitle: 'Cyber Security', progressPercent: 40 }] }] } },
        user: { ...user, isStaff: hash === 'admin', role: hash === 'admin' ? 'admin' : 'student' },
        'staff-dashboard': { data: { questions: [], profiles: [], progress: [], staff: [], students: [], payments: [], avatar: null } },
        'learner-dashboard': { data: { profile: { fullName: 'Learner' }, progress: { enrollments: 'ingage-auth' in storage ? [{ courseNumber: 1, invoiceNumber: 'INV-1', amountPaid: 4999, completedLessons: [] }] : {}, lmsData: {} },
          student: { studentCode: 'ING-012345', email: user.email } } },
        'course-catalog': [], 'login-options': { googleClientId: 'g1' },
        login: { ...session, user: { ...user, isStaff: hash === 'admin', role: hash === 'admin' ? 'admin' : 'student' } }, 'learner-profiles': { data: hash === 'admin' ? [] : { fullName: 'Learner' } },
        'learning-progress': { data: hash === 'admin' ? [] : { enrollments: {}, lms: {} } },
      }[name] || { data: [] };
      return { ok: true, status: 200, json: async () => data, text: async () => JSON.stringify(data) };
    },
  });
  return { ...s, requests };
}

test('learner sign-in skips staff, checkout and mentor requests and loads one catalog', async () => {
  const { w, requests, errors } = await page('learn');
  assert.deepEqual(requests, []);
  w.$('le').value = user.email;
  w.$('lp').value = 'Example1234';
  w.login();
  await sleep(250);
  assert.equal(w.location.hash, '#learn');
  assert.deepEqual(errors, []);
  assert.deepEqual(requests.slice().sort(), [
    'login', 'learner-dashboard', 'course-catalog', 'latest', 'questions' // latest: the skill report; no report yet → the pre-assessment opens and loads its questions (skill-plans.js)
  ].sort());
  assert.equal(w.CLOUD.student.code, 'ING-012345');
  requests.length = 0;
  w.hShowDoubts();
  await sleep(30);
  assert.deepEqual(requests, ['mentor-questions']);
});

test('progress the server already has is not saved again when the page opens; a change is saved once', async () => {
  const { w, requests } = await page('learn', {
    'ingage-auth': JSON.stringify({ user, expires_at: session.expiresAt }), sf_sess: JSON.stringify({ email: user.email, name: 'Learner', role: 's' }), sf_users: JSON.stringify({ [user.email]: { n: 'Learner', p: 'email' } }),
  });
  await sleep(300);
  const saves = () => requests.filter((r) => r === 'learning-progress').length;
  assert.ok(requests.includes('learner-dashboard')); assert.equal(w.myE()[1].inv, 'INV-1', 'the course is shown'); assert.equal(saves(), 0);
  w.lmsS({ visits: 2 }); await sleep(1400);
  assert.equal(saves(), 1);
});

test('staff login opens without learner providers or catalog, closing it loads landing courses', async () => {
  const { w, requests } = await page('admin');
  assert.equal(w.$('s5').style.display, 'block');
  assert.deepEqual(requests, []);
  w.cl_();
  await sleep(40);
  assert.deepEqual(requests, ['course-catalog']);
});

test('embedded staff sign-in uses the login response without a second role check', async () => {
  const { w, requests, errors } = await page('admin');
  w.eval(readFileSync(new URL('../../public/lms/course-cloud.js', import.meta.url), 'utf8'));
  w.$('adm_e').value = user.email;
  w.$('adm_p').value = 'Example1234';
  w.adminAuth();
  await sleep(250);
  assert.equal(w.location.hash, '#admin');
  assert.equal(w.COURSE_CLOUD.state, 'ok');
  assert.equal(requests.filter((n) => n === 'staff-dashboard').length, 1);
  assert.deepEqual(requests.filter((n) => ['learner-profiles', 'learning-progress', 'student-records', 'mentor-questions', 'staff'].includes(n)), []);
  assert.equal(requests.filter((n) => ['check-staff-access', 'is_staff', 'user'].includes(n)).length, 0);
  assert.deepEqual(requests.filter((n) => ['login-accounts', 'hub_accounts', 'courses'].includes(n)), []);
  requests.length = 0;
  w.AT = 'husr'; w.adRender(); await sleep(40);
  assert.deepEqual(requests, ['login-accounts']);
  w.AT = 'hcol'; w.adRender(); await sleep(40);
  assert.deepEqual(requests, ['login-accounts', 'college-registrations']);
  w.AT = 'hbat'; w.adRender(); await sleep(40);
  assert.deepEqual(requests, ['login-accounts', 'college-registrations', 'course-batches']);
  w.AT = 'hamb'; w.adRender(); await sleep(40);
  assert.deepEqual(requests, ['login-accounts', 'college-registrations', 'course-batches', 'ambassadors']);
  // Ambassadors: a request is approved, its members are shown, names never run as HTML
  const page_ = () => w.document.querySelector('#adb .adm').textContent.replace(/\s+/g, ' ');
  assert.match(page_(), /Waiting \(1\).*Nila <b>K.*Student.*Anna University.*SA-ABC234.*3.*Waiting.*Approve/);
  w.document.querySelector('#adb .hbact .btn').click(); await sleep(40);
  assert.equal(requests.at(-1), 'amb1'); assert.match(page_(), /Active \(1\)/);
  let box = null; w.sw = (o) => { box = o; return Promise.resolve({}); };
  w.hubAmbMembers('amb1'); await sleep(40);
  assert.match(box.html, /Ravi &#60;i&#62;/); assert.match(box.html, /<b>40%<\/b> Cyber Security/);
  // logging out: only "logged out", no "Your staff session has ended", and no log-in window
  const said = []; w.sw = (o) => { said.push(o.title); return Promise.resolve({ isConfirmed: true }); };
  w.logout(); await sleep(400);
  assert.deepEqual(said, ['Log out?', 'You have been logged out']); assert.equal(w.US, null); assert.equal(w.location.hash, '#landing');
  assert.equal(w.$('lo').classList.contains('on'), false);
  assert.deepEqual(errors, []);
});

test('restored admin verifies its cookie before loading the overview once', async () => {
  const { w, requests, errors } = await page('admin', {
    sf_sess: JSON.stringify({ email: user.email, name: 'Admin', role: 'a' }),
    'ingage-auth': JSON.stringify({ user, expires_at: session.expiresAt }),
  });
  assert.ok(!requests.includes('staff-dashboard'));
  w.eval(readFileSync(new URL('../../public/lms/course-cloud.js', import.meta.url), 'utf8'));
  await sleep(150);
  assert.equal(w.COURSE_CLOUD.state, 'ok');
  assert.deepEqual(requests.filter((n) => ['user', 'staff-dashboard', 'check-staff-access'].includes(n)), ['user', 'staff-dashboard']);
  assert.deepEqual(errors, []);
});

test('restored learner loads dashboard data once without signing in again', async () => {
  const { w, requests } = await page('learn', {
    sf_sess: JSON.stringify({ email: user.email, name: 'Learner', role: 's' }),
    'ingage-auth': JSON.stringify({ user, expires_at: session.expiresAt }),
  });
  w.renderLearn();
  await sleep(100);
  assert.deepEqual(requests.sort(), ['course-catalog', 'latest', 'learner-dashboard', 'questions']); // latest: the skill report; none yet → the pre-assessment loads its questions
  assert.equal(w.CLOUD.student.code, 'ING-012345');
});

test('moving between portal pages does not read the course list again, coming back to the tab does', async () => {
  const { w, requests } = await page('home');
  await sleep(60);
  assert.deepEqual(requests, ['course-catalog']);
  w.COURSE_SYNC.at -= 61000;
  for (const hash of ['courses', 'home', 'jobs']) { w.location.hash = hash; await sleep(40); }
  assert.deepEqual(requests, ['course-catalog']);
  w.dispatchEvent(new w.Event('focus'));
  await sleep(40);
  assert.deepEqual(requests, ['course-catalog', 'course-catalog']);
});

test('Profile lists a paid Google program with its invoice', async () => {
  const { w, errors } = await page('learn', {
    sf_sess: JSON.stringify({ email: user.email, name: 'Learner', role: 's' }),
    'ingage-auth': JSON.stringify({ user, expires_at: session.expiresAt }),
  });
  await sleep(100);
  w.CLOUD.myPays = [{ orderNumber: 'INGG1', email: user.email, fullName: 'Learner', courseTitle: 'Google Data Analytics Program', amount: 2499, listPrice: 2499, paidAt: '2026-12-25T10:00:00Z', invoiceNumber: 'ING/2026-27/1014', billing: { name: 'Learner' } }];
  w.sdTab('profile'); await sleep(20);
  const row = [...w.document.querySelectorAll('.sdenr')].find((r) => /Google Data Analytics Program/.test(r.textContent));
  assert.match(row.textContent, /Paid ₹2,499 · Invoice ING\/2026-27\/1014/);
  let html = ''; w.open = () => ({ document: { write: (h) => { html += h; }, close() {} }, focus() {}, print() {} });
  row.querySelector('button').click();
  assert.match(html, /ING\/2026-27\/1014/); assert.match(html, /Google Data Analytics Program/);
  assert.deepEqual(errors, []);
});

test('Save profile makes one request and shows the saved details', async () => {
  const { w, requests, errors } = await page('learn', {
    sf_sess: JSON.stringify({ email: user.email, name: 'Learner', role: 's' }),
    'ingage-auth': JSON.stringify({ user, expires_at: session.expiresAt }),
  });
  await sleep(100);
  const calls = [], real = w.fetch;
  w.fetch = async (u, o = {}) => {
    if (!String(u).includes('learner-profiles') && !String(u).includes('auth/v1/user')) return real(u, o);
    const body = JSON.parse(o.body); calls.push([o.method, new URL(u).pathname, body]);
    const { fullName, phone, college, address, city, state, pinCode } = body;
    const t = JSON.stringify({ data: { fullName, phone, college, address, city, state, pinCode } });
    return { ok: true, status: 200, json: async () => JSON.parse(t), text: async () => t };
  };
  requests.length = 0;
  w.sdTab('profile'); await sleep(20);
  w.$('sd_n').value = 'New Name'; w.$('sd_p').value = '9123456780'; w.$('sd_o').value = 'PSG';
  w.$('sd_a').value = '1 Main Street'; pick(w, 'sd_s', 'Tamil Nadu'); pick(w, 'sd_c', 'Coimbatore'); w.$('sd_z').value = '6410';
  w.sdSave(); await sleep(40);
  assert.equal(calls.length, 0, 'a wrong PIN code is not sent');
  w.$('sd_z').value = '641004';
  w.sdSave(); await sleep(80);
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].slice(0, 2), ['PUT', '/rest/v1/learner-profiles']);
  const v = calls[0][2];
  assert.ok(!('action' in v) && !('userId' in v) && !('email' in v), 'only the profile itself');
  assert.deepEqual([v.address, v.city, v.state, v.pinCode], ['1 Main Street', 'Coimbatore', 'Tamil Nadu', '641004']);
  // the checkout starts with the saved address
  const c = w.C.filter((x) => !x.soon && !x.hid)[2], boxes = () => ['rad', 'rs', 'rc', 'rz'].map((k) => w.$(k).value);
  w.CK = c.i; w.ckPre(); w.ckView(); w.$('ck').classList.add('on');
  assert.deepEqual(boxes(), ['1 Main Street', 'Tamil Nadu', 'Coimbatore', '641004']);
  // an address typed at the checkout is kept, a changed profile updates the other boxes
  w.CKF.rad = 'Office, 2nd floor'; w.$('rad').value = w.CKF.rad;
  const us = w.ld('sf_users', {}); Object.assign(us[user.email], { addr: '9 New Street', pin: '600002' }); w.sv('sf_users', us);
  w.ckFill();
  assert.deepEqual(boxes(), ['Office, 2nd floor', 'Tamil Nadu', 'Coimbatore', '600002']);
  w.cl_();
  assert.deepEqual(requests, [], 'nothing else is asked');
  assert.equal(w.US.name, 'New Name');
  assert.equal(JSON.parse(w.localStorage.getItem('ingage-auth')).user.user_metadata.full_name, 'New Name');
  assert.deepEqual(errors, []);
});

test('public forms skip catalog and learner sync even with a saved session', async () => {
  const { w, requests } = await page('college-registration', {
    sf_sess: JSON.stringify({ email: user.email, name: 'Learner', role: 's' }),
    'ingage-auth': JSON.stringify({ user, expires_at: session.expiresAt }),
  });
  assert.equal(w.CLOUD.uid, user.id);
  for (const hash of ['college-registration', 'set-password']) {
    w.location.hash = hash;
    await sleep(50);
    w.courseSyncLoad();
    // Password setup checks whether an invited student already has a login. College Registration reads its choices once.
    assert.deepEqual(requests.filter((n) => n !== 'options'), hash === 'set-password' ? ['student-records'] : [], hash);
    assert.equal(requests.filter((n) => n === 'options').length, 1, 'the College Registration choices are read once');
  }
});
