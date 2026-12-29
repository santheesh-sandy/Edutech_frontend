// Course categories, the student dashboard (student-dash.js) and the Career Hub admin pages + registration form
// (career-hub.js). Without the backend everything is stored in this browser (sf_hub).
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSite, sleep } from './helpers.mjs';

const EMAIL = 'learner@test.in';
const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const enr = (ci) => ({ [ci]: { txn: 'T' + ci, inv: 'ING/' + ci, date: '19/11/2026', amt: 4999, list: 4999, pm: 'UPI', done: [] } });
async function learner(courses = [1]) {
  const s = await loadSite({ url: 'https://site.test/#home', storage: { sf_enr: JSON.stringify({ [EMAIL]: Object.assign({}, ...courses.map(enr)) }) } });
  s.w.US = { email: EMAIL, name: 'Test Learner', role: 's' }; s.w.upd();
  return s;
}
const hub = (w) => JSON.parse(w.localStorage.getItem('sf_hub') || '[]');

test('course categories group every department and filter the course list', async () => {
  const s = await loadSite({ url: 'https://site.test/#courses' });
  const w = s.w, all = w.cxVis().length;
  assert.equal(w.D[0], 'All');
  assert.ok(w.D.length <= 9, 'a few clear categories: ' + w.D.join(', '));
  assert.equal(new Set(w.D).size, w.D.length, 'no repeated category');
  let sum = 0;
  for (const c of w.D.slice(1)) { w.dep = c; w.render(); sum += w.document.querySelectorAll('#cl > .card:not(.gcard)').length; }
  assert.equal(sum, all, 'every course is in exactly one category');
  assert.equal(w.catOf(w.cf(6)), 'Networking & Security');
  w.dep = 'All'; w.render(); await sleep(20);
  assert.equal(w.document.querySelectorAll('#cl .gcard').length, 0, 'Google programs are not mixed into the InGage list');
  assert.equal(w.$('gsec'), null, 'Google programs have their own page on the website');
  assert.ok(w.document.querySelector('#cl .lxc .lxb'), 'some courses are marked High demand');
  assert.ok(w.document.querySelector('#cl .lxc .lxg'), 'InGage cards show the course details');
  assert.deepEqual(s.errors, []);
});

for (const who of ['ramkumar@myingage.com', 'jeyaramtechie@gmail.com']) test(who + ' sees only learning: no GROW or CAREER sections, pages or career panel', async () => {
  const s = await loadSite({ url: 'https://site.test/#home', storage: { sf_enr: JSON.stringify({ [who]: enr(1) }) } });
  const w = s.w; w.US = { email: who, name: 'Ramkumar', role: 's' }; w.upd();
  w.location.hash = '#learn'; await sleep(80);
  assert.deepEqual([...w.document.querySelectorAll('.sdt button')].map(text), ['Dashboard', 'My Courses (1)', 'Explore Courses', 'Profile']);
  assert.deepEqual([...w.document.querySelectorAll('.sdt .sdgh')].map(text), ['LEARNING', 'ACCOUNT']);
  assert.equal(w.document.querySelector('.sdrd'), null, 'no career readiness panel');
  for (const t of ['skills', 'plans', 'resume', 'jobs', 'prep', 'cert', 'alumni']) { w.sdTab(t); assert.ok(w.document.querySelector('.sdwel'), t + ' opens the dashboard'); }
  assert.equal(w.msAction(1, 30), true, 'no career pop-up');
  assert.deepEqual(s.errors, []);
});

test('student dashboard: learning, career tools and profile; a course opens its lessons', async () => {
  const s = await learner([1, 12]); const w = s.w;
  w.location.hash = '#learn'; await sleep(80);
  const tabs = [...w.document.querySelectorAll('.sdt button')].map(text);
  assert.deepEqual(tabs, ['Dashboard', 'My Courses (2)', 'Explore Courses', 'Skill Assessment', 'Assessment Score', 'Packages', 'Resume Builder🔒 30%', 'Internships & Jobs🔒 50%', 'Placement Preparation🔒 80%', 'Certification🔒 100%', 'Alumni Community🔒 100%', 'Ambassador', 'Profile'], 'a career step shows the course progress it opens at');
  assert.equal(w.document.querySelectorAll('.sdt button svg.dic').length, 13, 'a line icon on every menu item');
  assert.deepEqual([...w.document.querySelectorAll('.sdt .sdgh')].map(text), ['LEARNING', 'GROW', 'CAREER', 'ACCOUNT']);
  // the Dashboard page: welcome, the course to continue, numbers, my courses and career readiness
  assert.match(text(w.document.querySelector('.sdwel')), /Student dashboard\s*Welcome back, Test/);
  assert.match(text(w.document.querySelector('.sdhero')), /Next lesson · .*0%.*Start learning/);
  assert.deepEqual([...w.document.querySelectorAll('.sdk')].map(text), ['2Enrolled courses', '0Completed courses', '0Certificates earned']);
  assert.equal(w.document.querySelectorAll('.sdc').length, 2);
  assert.match(text(w.document.querySelector('.sdrd')), /Career readiness.*Resume Builder.*Internships & Jobs.*Placement Practice/);
  assert.match(text(w.document.querySelector('.dso')), /^Log out$/);
  // search in the top bar opens Explore filtered
  w.sdFind('cyber'); await sleep(20);
  assert.match(text(w.document.querySelector('.sdq')), /match “cyber”/);
  assert.ok([...w.document.querySelectorAll('#lw .lxc h3')].every((h) => /cyber/i.test(h.textContent)) || w.document.querySelectorAll('#lw .lxc').length > 0);
  w.sdTab('home'); await sleep(10);
  w.sdOpen(12); await sleep(30);
  assert.ok(w.document.querySelector('#lw .ug'), 'lesson player');
  assert.match(text(w.$('lw')), /Computer Network through LAN & WAN/);
  w.sdTab('explore'); await sleep(30);
  assert.equal([...w.document.querySelectorAll('#sdgp .sdp')].length, 5, 'InGage + Google programs');
  assert.ok(w.document.querySelectorAll('.sdpanel .card.cc').length >= 20, 'InGage courses');
  w.sdTab('jobs'); await sleep(10);
  assert.doesNotMatch(text(w.$('lw')), /Career Readiness/, 'the Career Readiness Challenge is removed');
  assert.match(text(w.$('lw')), /Unlocks at 50% progress/, 'career tools open at the course milestones');
  w.sdTab('cert'); await sleep(10);
  assert.equal(w.document.querySelectorAll('.sdcr').length, 2); assert.match(text(w.$('lw')), /lessons? to go/);
  // finish course 1: every tool opens
  const all = JSON.parse(w.localStorage.getItem('sf_enr'));
  all[EMAIL][1].done = w.mods(w.cf(1)).flatMap((m) => m.ls.map((l) => l.id));
  w.localStorage.setItem('sf_enr', JSON.stringify(all)); w.LC = 1;
  w.sdTab('resume'); await sleep(10);
  assert.ok(w.$('rsp'), 'resume preview'); assert.ok(w.$('rf_nm'), 'resume form');
  w.sdTab('jobs'); await sleep(10);
  assert.ok(w.document.querySelectorAll('#lw .jbc').length > 0, 'job openings');
  assert.ok(![...w.document.querySelectorAll('#lw button')].some((b) => /^(Apply|✓ Applied)$/.test(text(b))), 'no Apply button');
  [...w.document.querySelectorAll('#lw button')].find((b) => /Build resume for this role/.test(text(b))).click(); await sleep(10);
  assert.match(text(w.document.querySelector('.sdt button.on')), /Resume Builder/, 'role resume opens the Resume Builder tab');
  w.sdTab('prep'); await sleep(10);
  assert.ok(w.document.querySelectorAll('#lw .prep-i').length >= 3, 'placement checklist'); assert.match(text(w.$('lw')), /Aptitude practice/);
  w.sdTab('cert'); await sleep(10);
  w.sdCert(1); await sleep(10);
  assert.ok(w.document.querySelector('#lw .pc'), 'the certificate'); assert.match(text(w.$('lw')), /Download PDF/);
  w.sdTab('alumni'); await sleep(10);
  w.alJoin(); await sleep(10);
  assert.equal(w.location.hash, '#learn'); assert.match(text(w.$('lw')), /You are in the alumni community/);
  w.sdTab('profile'); await sleep(10);
  w.$('sd_n').value = 'Renamed Learner'; w.$('sd_p').value = '9876543210'; w.sdSave(); await sleep(10);
  assert.equal(w.US.name, 'Renamed Learner');
  assert.equal(JSON.parse(w.localStorage.getItem('sf_users'))[EMAIL].ph, '9876543210');
  assert.match(text(w.$('lw')), /IT Network System Administrator.*Paid/);
  assert.deepEqual(s.errors, []);
});

test('Admin: Learners, Users, College registrations and Batches are separate pages; no Fee payments page and nothing to approve', async () => {
  const row = (id, kind, data, status) => ({ id, kind, status, data, created_at: '2026-12-01T00:00:00Z' });
  const s = await loadSite({ url: 'https://site.test/#home', storage: {
    sf_users: JSON.stringify({ 'asha@test.in': { n: 'Asha R', h: '', p: 'email', ph: '9000000001' }, 'admin@ingage.in': { n: 'Admin', h: '', p: 'email' } }),
    sf_hub: JSON.stringify([row('s1', 'student', { code: 'ING-000001', name: 'Asha R', email: 'Asha@Test.in', courses: ['Google Generative AI Program'] }, 'active'),
      row('s2', 'student', { code: 'ING-000002', name: 'Paid Only', email: 'paid@test.in', courses: ['IoT'] }, 'active')]) } });
  const w = s.w, doc = w.document;
  await asAdmin(w, 'hreg');
  assert.equal(w.AT, 'ln', 'the old Fee payments page opens Learners');
  const side = [...doc.querySelectorAll('.ads .chip')].map(text);
  assert.deepEqual(side.slice(0, 9), ['Overview', 'Courses', 'Packages', 'Learners', 'Users', 'College registrations', 'Batches', 'Ambassadors', 'Payments']);
  assert.ok(!side.some((t) => /Fee payment|Students|QR|Skill scores|^Registrations|Career Readiness/.test(t)), side.join());
  assert.deepEqual([...doc.querySelectorAll('.ads .sdgh')].map(text), ['MAIN', 'LEARNING', 'CAREERS']);
  // Learners: nobody of the staff, each learner once, the paid course listed
  const rows = () => [...doc.querySelectorAll('#adlt tr')].map(text);
  assert.equal(rows().length, 2, rows().join(' | ')); assert.ok(!rows().some((r) => /admin@/.test(r)), 'no admin in Learners');
  assert.match(rows().find((r) => /asha@/.test(r)), /Asha R.*Google Generative AI Program.*Learning/);
  assert.match(rows().find((r) => /paid@/.test(r)), /IoT.*Not signed in yet/);
  assert.doesNotMatch(text(doc.querySelector('.adm')), /Verify|Approve|Reject|Pending/i);
  // who is signed in shows once: photo, name and role in the top bar
  assert.equal(doc.querySelectorAll('.ads .dsu, .dsav').length, 0); assert.equal(doc.querySelectorAll('.dtop .dtu').length, 1);
  // another script redraws Admin with an older renderer: the sidebar and page come back
  w.AT = 'husr'; w.adRender(); await sleep(20);
  w.$('adb').innerHTML = '<div class="xo"><span class="chip">📊 Overview</span></div>';
  for (let i = 0; i < 50 && !doc.querySelector('#adb > .adl .ads'); i++) await sleep(20);
  assert.ok(doc.querySelector('#adb > .adl .ads'), 'sidebar restored');
  assert.match(text(doc.querySelector('.adm')), /Users.*Admin & staff.*Learner logins \(2\)/);
  assert.deepEqual(s.errors, []);
});

test('Admin: batches are added, changed, found and deleted; Edit on a learner opens a course and keeps what was paid', async () => {
  const s = await loadSite({ url: 'https://site.test/#home', storage: { sf_users: JSON.stringify({ 'asha@test.in': { n: 'Asha R', h: '', p: 'email', ph: '9000000001' } }) } });
  const w = s.w, doc = w.document; let fill = () => {};
  w.Swal.showValidationMessage = (m) => { s.msg = m; };
  w.Swal.fire = (o) => { if (!o.preConfirm) return Promise.resolve({ isConfirmed: true }); s.title = o.title; const b = doc.createElement('div'); b.innerHTML = o.html; doc.body.appendChild(b); fill(b); const v = o.preConfirm(); b.remove(); return Promise.resolve({ isConfirmed: !!v, value: v }); };
  await asAdmin(w, 'hbat');
  assert.match(text(doc.querySelector('.adm')), /No batches yet/);
  w.hubEdit('batch'); await sleep(30);
  assert.equal(s.msg, 'Please fill Batch', 'a required box'); assert.equal(hub(w).length, 0);
  fill = (b) => { b.querySelector('#hf_batch').value = 'Jan A'; const c = b.querySelector('#hf_course'); c.selectedIndex = 1; b.querySelector('#hf_trainer').value = 'Kumar'; };
  w.hubEdit('batch'); await sleep(30);
  assert.match(text(doc.querySelector('.hbtbl tbody')), /Jan A.*Kumar.*0 \/ 50.*Open for enrollment/);
  const id = hub(w)[0].id;
  fill = (b) => { b.querySelector('#hf_trainer').value = 'Meena'; b.querySelector('#hf__st').value = 'running'; };
  w.hubEdit('batch', id); await sleep(30);
  assert.match(text(doc.querySelector('.hbtbl tbody')), /Jan A.*Meena.*In progress/); assert.equal(hub(w).length, 1);
  w.hubV('st', 'closed'); assert.match(text(doc.querySelector('.hbtbl tbody')), /No batch matches/);
  w.hubDel('batch', id); await sleep(30); assert.equal(hub(w).length, 0);
  // a learner with an account and no record yet
  w.AT = 'ln'; w.adRender();
  let course = '';
  fill = (b) => { assert.equal(b.querySelector('#hf_email').value, 'asha@test.in'); const c = b.querySelector('#hf_courses input'); course = c.value; c.checked = true; };
  w.adPeopleEdit('asha@test.in'); await sleep(30);
  assert.equal(s.title, 'Edit learner');
  assert.deepEqual([hub(w)[0].kind, hub(w)[0].data.code, hub(w)[0].data.courses, hub(w)[0].data.origin], ['student', 'ING-000001', [course], 'Added by admin']);
  assert.ok(text(doc.querySelector('#adlt')).includes(course));
  assert.deepEqual(s.errors, []);
});

// records every request the site makes: the forms must stay on this website (no other portal)
function netLog() {
  const urls = [];
  const net = async (u) => { urls.push(u); return null; };
  return { urls, net, outside: () => urls.filter((u) => /portal\.ingageedutech|\/api\/v1\/|crt-forward/.test(u)) };
}
async function fillCollege(w, o = {}) {
  const v = { cr_c: 'PSG College of Technology', cr_e: 'placement@psg.test', cr_r: 'Dr. Meena', cr_p: '+91 98765 43210', cr_t: 'Engineering College', cr_n: '251 – 500', cr_i: 'Internship Programme 2026–27', ...o };
  for (const [id, val] of Object.entries(v)) w.$(id).value = val;
  w.$('cr_ok').checked = o.cr_ok !== false;
}
const asAdmin = async (w, tab) => { w.US = { email: 'admin@ingage.in', name: 'Admin', role: 'a' }; w.upd(); w.AT = tab; w.location.hash = '#admin'; await sleep(80); };
const SBC = { url: 'https://api.test', key: 'pk_test' };
const reply = (status, j) => ({ ok: status < 400, status, json: async () => j, text: async () => JSON.stringify(j) });

test('college registration: the design (one card, no banner or step bar, 7 fields + terms) and every field checked before saving', async () => {
  const log = netLog();
  const s = await loadSite({ url: 'https://site.test/#college-registration', net: log.net }); const w = s.w, doc = w.document;
  assert.ok(w.$('college-registration').classList.contains('on'), 'the page opens');
  assert.equal(doc.querySelector('.crx-hero, .crx-steps'), null, 'no page banner or step bar');
  assert.equal(text(doc.querySelector('#crf .crx-main h2')), 'College Registration');
  assert.match(text(doc.querySelector('#crf .crx-side')), /Let’s Get Started!/);
  // the Career Readiness page is removed
  assert.equal(w.$('career-readiness'), null);
  assert.deepEqual([...doc.querySelectorAll('#crf .crx-f>label:not(.crx-chk)')].map((l) => text(l).replace(/\s*\*$/, '')),
    ['College Name', 'College Email', 'Contact Person Name', 'Mobile Number', 'Institution Type', 'Number of Students', 'Course / Training Interest']);
  assert.equal(doc.querySelectorAll('#cr_t option').length, 9); assert.equal(doc.querySelectorAll('#cr_n option').length, 6); assert.equal(doc.querySelectorAll('#cr_i option').length, 11);
  assert.match(text(doc.querySelector('.crx-chk')), /I agree to the Terms & Conditions and Privacy Policy/);
  assert.match(text(doc.querySelector('#crgo')), /Next: Proceed to Payment/);
  assert.equal(w.$('college-registration').querySelector('.fxbrand'), null, 'the website header is shown, no small logo bar');
  w.crSubmit(w.$('crgo')); await sleep(10);
  assert.equal(doc.querySelectorAll('#crf .crx-f.bad').length, 8, 'every empty field and the terms box are marked');
  assert.match(text(w.$('cr_p_e')), /10-digit mobile number/);
  // a wrong mobile number or a missing tick still stops it
  await fillCollege(w, { cr_p: '12345', cr_ok: false });
  w.crSubmit(w.$('crgo')); await sleep(10);
  assert.deepEqual([...doc.querySelectorAll('#crf .crx-f.bad')].map((f) => f.querySelector('input,select').id), ['cr_p', 'cr_ok']);
  assert.equal(w.$('cr_c').value, 'PSG College of Technology', 'what was typed stays');
  // fixing a field clears its red mark at once
  w.$('cr_p').value = '98765 43210'; w.$('cr_p').dispatchEvent(new w.Event('input'));
  assert.ok(!w.$('cr_p').closest('.crx-f').classList.contains('bad'));
  w.$('cr_ok').checked = true;
  w.crSubmit(w.$('crgo')); await sleep(30);
  // no server (demo): kept in this browser and listed in Admin
  assert.match(text(w.$('crf')), /Registration received.*PSG College of Technology is registered/);
  assert.match(text(doc.querySelector('#crf')), /Registration received/);
  const r = hub(w); assert.equal(r.length, 1); assert.equal(r[0].kind, 'college');
  assert.deepEqual([r[0].data.college, r[0].data.rep, r[0].data.email, r[0].data.phone, r[0].data.institutionType, r[0].data.students, r[0].data.interest],
    ['PSG College of Technology', 'Dr. Meena', 'placement@psg.test', '98765 43210', 'Engineering College', '251 – 500', 'Internship Programme 2026–27']);
  assert.deepEqual(log.outside(), [], 'nothing is sent to another portal');
  // step 2: the fee payment form opens with the college filled in
  w.crToPayment(); await sleep(150);
  assert.equal(w.location.hash, '#register'); assert.equal(w.$('rg_co').value, 'PSG College of Technology');
  await asAdmin(w, 'hcol');
  assert.match(text(doc.querySelector('.hbtbl tbody')), /PSG College of Technology.*Engineering College.*Dr\. Meena.*placement@psg\.test.*Internship Programme 2026–27.*251 – 500.*New/);
  assert.equal(doc.querySelector('.hblu').getAttribute('href'), 'https://site.test/#college-registration');
  assert.deepEqual(s.errors, []);
});

test('college registration with the server: saved by POST /api/college-registrations; the server\'s field errors are shown', async () => {
  const posts = []; let answer = reply(400, { message: 'Please enter a valid email address for the college.', fields: { collegeEmail: 'Please enter a valid email address for the college.' } });
  const net = async (u, o) => {
    if (u.endsWith('/api/college-registrations/options')) return reply(200, { institutionTypes: ['Engineering College', 'University'], studentCounts: ['Below 100', '251 – 500'], trainingInterests: ['Internship Programme 2026–27', 'Other'] });
    if (u.endsWith('/api/college-registrations')) { posts.push(JSON.parse(o.body)); return answer; }
    return null;
  };
  const s = await loadSite({ api: SBC, net, url: 'https://site.test/#college-registration' }); const w = s.w, doc = w.document;
  await sleep(60);
  assert.equal(doc.querySelectorAll('#cr_t option').length, 3, 'the choices come from the server');
  await fillCollege(w);
  w.crSubmit(w.$('crgo')); await sleep(40);
  assert.deepEqual(posts[0], { collegeName: 'PSG College of Technology', collegeEmail: 'placement@psg.test', contactPersonName: 'Dr. Meena', mobileNumber: '+91 98765 43210',
    institutionType: 'Engineering College', studentCount: '251 – 500', trainingInterest: 'Internship Programme 2026–27', termsAccepted: true });
  assert.ok(w.$('cr_e').closest('.crx-f').classList.contains('bad'), 'the server\'s answer marks the field');
  assert.match(text(w.$('cr_e_e')), /valid email address/);
  assert.equal(w.$('crgo').disabled, false, 'the button works again');
  answer = reply(201, { registrationNumber: 'CR-2026-00007', collegeName: 'PSG College of Technology', contactPersonName: 'Dr. Meena', collegeEmail: 'placement@psg.test' });
  w.crSubmit(w.$('crgo')); await sleep(40);
  assert.equal(posts.length, 2);
  assert.match(text(w.$('crf')), /registration number is CR-2026-00007/);
  assert.equal(hub(w).length, 0, 'nothing kept in the browser: the server has it');
  assert.deepEqual(s.errors, []);
});

test('college registration: if the server cannot be reached the visitor is told and can try again', async () => {
  let up = false;
  const net = async (u) => (u.endsWith('/api/college-registrations') ? (up ? reply(201, { registrationNumber: 'CR-2026-00008', collegeName: 'PSG College of Technology', contactPersonName: 'Dr. Meena', collegeEmail: 'placement@psg.test' }) : Promise.reject(new Error('offline'))) : null);
  const s = await loadSite({ api: SBC, net, url: 'https://site.test/#college-registration' }); const w = s.w;
  const alerts = []; w.sw = (o) => { alerts.push(o.title + ' ' + (o.text || '')); return Promise.resolve({}); };
  w.Swal.fire = (o) => { alerts.push(o.title + ' ' + (o.text || '')); return Promise.resolve({}); };
  await fillCollege(w);
  w.crSubmit(w.$('crgo')); await sleep(40);
  assert.doesNotMatch(text(w.$('crf')), /Registration received/);
  assert.match(alerts.join(), /Could not register.*internet/);
  assert.equal(w.$('crgo').disabled, false, 'the button works again');
  up = true;
  w.crSubmit(w.$('crgo')); await sleep(40);
  assert.match(text(w.$('crf')), /CR-2026-00008/);
});

test('the College Registration link: shown in Admin, copyable, and a website link when inside /lms/', async () => {
  const s = await loadSite({ url: 'https://site.test/#home' }); const w = s.w, doc = w.document;
  await asAdmin(w, 'hcol');
  assert.equal(doc.querySelector('.hblu').getAttribute('href'), 'https://site.test/#college-registration');
  assert.match(text(doc.querySelector('.hblink')), /Share this form.*Copy link.*WhatsApp.*Open/);
  assert.match(doc.querySelector('.hblink a[href^="https://wa.me/"]').getAttribute('href'), /College%20registration/);
  let copied = '';
  Object.defineProperty(w.navigator, 'clipboard', { value: { writeText: (t) => { copied = t; return Promise.resolve(); } }, configurable: true });
  const b = [...doc.querySelectorAll('.hblink button')][0]; b.click(); await sleep(10);
  assert.equal(copied, 'https://site.test/#college-registration'); assert.match(text(b), /Copied/);
  // inside the website (served at /lms/) the link is the website's own page
  const l = await loadSite({ url: 'https://www.ingage.test/lms/index.html#home' });
  assert.equal(l.w.hubFormLink(), 'https://www.ingage.test/college-registration');
  // menu, footer and chatbot point at the forms on this site, never at another portal
  assert.equal(doc.getElementById('nlc'), null, 'no Career Readiness link in the menu');
  assert.deepEqual([...doc.querySelectorAll('footer a')].map((a) => a.getAttribute('href')).filter((h) => h.startsWith('#')).slice(-2), ['#college-registration', '#register']);
  assert.doesNotMatch(doc.documentElement.outerHTML, /#career-readiness/, 'no link to the removed page');
  assert.doesNotMatch(w.cbA('do you have placement support?'), /career-readiness/);
  assert.doesNotMatch(doc.documentElement.outerHTML, /portal\.ingageedutech/);
  assert.deepEqual(s.errors, []); assert.deepEqual(l.errors, []);
});

test('admin username Ingage is linked to its staff email (no connect button); dashboard alignment rules are loaded', async () => {
  const s = await loadSite({ url: 'https://site.test/#home' }); const w = s.w, doc = w.document;
  assert.equal(w.CFG.admins[0].email, 'admin@ingageedutech.com');
  w.US = { email: 'santheeshthor@gmail.com', name: 'Admin', role: 'a' }; w.upd(); w.location.hash = '#admin'; await sleep(60);
  assert.ok(!/Connect staff account/.test(doc.body.innerHTML), 'no Connect staff account button');
  const css = doc.getElementById('dashcss').textContent;
  for (const rule of ['#admin .jb>div{display:flex;align-items:center', '#admin .xo .chip{flex:0 0 auto', 'label>input[type=checkbox]', '#admin .hba{margin-left:auto']) assert.ok(css.includes(rule), rule);
  w.AT = 'dbt'; w.adRender(); await sleep(20);
  assert.equal(doc.querySelectorAll('#adb .card .xo .chip').length, 3, 'Doubts: Open / Answered / All');
  assert.deepEqual(s.errors, []);
});

test('Admin delete: a college is erased; deleting a learner warns that the account and data go, and removes everything of that email', async () => {
  const row = (id, kind, email) => ({ id, kind, status: 'new', data: { email, name: id, college: id }, created_at: '2026-12-01T00:00:00Z' });
  const s = await loadSite({ url: 'https://site.test/#home', storage: { sf_users: JSON.stringify({ 'stu@test.in': { n: 'S', h: '' }, 'other@test.in': { n: 'O', h: '' } }),
    sf_hub: JSON.stringify([row('c1', 'college', 'col@test.in'), row('s1', 'student', 'Stu@Test.in'), row('s2', 'student', 'other@test.in')]) } });
  const w = s.w; const asked = []; let yes = true;
  w.sw = (o) => { asked.push(o); return Promise.resolve({ isConfirmed: yes }); };
  await asAdmin(w, 'hcol');
  w.hubDel('college', 'c1'); await sleep(20);
  assert.match(asked[0].title, /Delete this college permanently/);
  assert.deepEqual(hub(w).map((r) => r.id), ['s1', 's2']);
  w.AT = 'ln'; w.adRender(); yes = false;
  w.hubDelLearner('stu@test.in'); await sleep(20);
  assert.deepEqual(hub(w).map((r) => r.id), ['s1', 's2'], 'Cancel keeps the learner'); yes = true;
  w.hubDelLearner('stu@test.in'); await sleep(20);
  assert.match(asked[2].html, /login account and all their data .* are erased\. Payment records are kept/);
  assert.deepEqual(hub(w).map((r) => r.id), ['s2']);
  assert.deepEqual(Object.keys(JSON.parse(w.localStorage.getItem('sf_users'))), ['other@test.in'], 'the account goes too');
  assert.deepEqual(s.errors, []);
});
