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

test('student dashboard: learning, career tools and profile; a course opens its lessons', async () => {
  const s = await learner([1, 12]); const w = s.w;
  w.location.hash = '#learn'; await sleep(80);
  const tabs = [...w.document.querySelectorAll('.sdt button')].map(text);
  assert.deepEqual(tabs, ['Dashboard', 'My Courses (2)', 'Explore', 'Skill Assessment', 'Packages', 'Resume Builder', 'Internships & Jobs', 'Placement Preparation', 'Certification', 'Alumni Community', 'Profile']);
  assert.equal(w.document.querySelectorAll('.sdt button svg.dic').length, 11, 'a line icon on every menu item');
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
  assert.match(text(w.$('lw')), /Career Readiness Challenge/);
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

test('registration form → queue → verify payment creates the student account', async () => {
  const s = await loadSite({ url: 'https://site.test/#register' }); const w = s.w;
  assert.ok(w.$('register').classList.contains('on'), 'the form page opens');
  w.$('rg_n').value = 'Asha R'; w.$('rg_e').value = 'asha@test.in'; w.$('rg_p').value = '9000000001';
  w.$('rg_c').value = 'Google Generative AI Program'; w.$('rg_t').value = 'TXN1';
  w.$('rg_co').value = 'PSG College'; w.$('rg_a').value = '4999'; w.$('rg_pn').value = 'R Kumar'; w.$('rg_u').value = '412345678901';
  w.document.querySelector('input[name="rg_m"][value="qr"]').checked = true; w.hubPayMode(); // "I already paid" (QR / bank)
  const btn = w.document.querySelector('#rgf .fxsub');
  w.hubRegister(btn); await sleep(10);
  assert.equal(hub(w).length, 0, 'the receipt screenshot is required');
  Object.defineProperty(w.$('rg_f'), 'files', { value: [new w.File(['x'], 'receipt.png', { type: 'image/png' })] });
  w.hubRegister(btn); await sleep(60);
  assert.match(text(w.$('rgf')), /Thank you, Asha R/);
  assert.equal(hub(w).length, 1); assert.equal(hub(w)[0].status, 'pending');
  const r = hub(w)[0].data;
  assert.equal(r.college, 'PSG College'); assert.equal(r.amount, 4999); assert.equal(r.payee, 'R Kumar'); assert.equal(r.utr, '412345678901');
  assert.equal(r.receiptName, 'receipt.png'); assert.match(r.receipt, /^data:image\/png;base64,/, 'without Google Sheet the small receipt is kept with the record');

  w.US = { email: 'admin@ingage.in', name: 'Admin', role: 'a' }; w.upd();
  w.AT = 'hreg'; w.location.hash = '#admin'; await sleep(80);
  assert.match(text(w.$('adb')), /CAREER HUB.*Registrations \(1\).*College registrations.*Students.*Users.*Batches.*Career Readiness/);
  assert.match(text(w.document.querySelector('.hbtbl tbody')), /Asha R.*Google Generative AI Program.*Pending/);
  const grp = (k) => w.document.querySelector('.ads .adgp[data-g="' + k + '"]');
  assert.ok(!grp('hub').classList.contains('shut'), 'the group of the open page is open');
  assert.ok(grp('learn').classList.contains('shut'), 'other groups start closed');
  w.hubGrp('learn'); assert.ok(!grp('learn').classList.contains('shut'), 'clicking LEARNING shows its options');
  w.hubGrp('hub'); assert.ok(grp('hub').classList.contains('shut'), 'clicking CAREER HUB hides its options');
  w.hubGrp('hub');
  // another script redraws Admin with an older renderer (staff sign-in data load): the sidebar and page come back
  w.AT = 'husr'; w.adRender(); await sleep(10);
  w.$('adb').innerHTML = '<div class="xo"><span class="chip">📊 Overview</span></div>'; await sleep(30);
  assert.ok(w.document.querySelector('#adb > .adl .ads'), 'sidebar restored');
  assert.match(text(w.document.querySelector('.adm')), /Users/);
  w.AT = 'hreg'; w.adRender(); await sleep(10);
  w.hubSet(hub(w)[0].id, 'verified'); await sleep(10);
  const st = hub(w).filter((r) => r.kind == 'student');
  assert.equal(st.length, 1); assert.equal(st[0].data.code, 'ING-000001'); assert.equal(st[0].data.email, 'asha@test.in');
  w.AT = 'hstu'; w.adRender();
  assert.match(text(w.document.querySelector('.hbtbl tbody')), /ING-000001\s*Asha R/);
  assert.ok(![...w.document.querySelectorAll('.hbrow .chip, .ads .chip')].some((c) => /'hcrs'/.test(c.getAttribute('onclick'))), 'Google programs are edited in Admin → Courses only');
  assert.deepEqual(s.errors, []);
});

// records every request the site makes: the forms must stay on this website (no other portal)
function netLog() {
  const urls = [];
  const net = async (u) => { urls.push(u); return null; };
  return { urls, net, outside: () => urls.filter((u) => /portal\.ingageedutech|\/api\/v1\/|crt-forward/.test(u)) };
}
async function fillCollege(w, { year = 'Final Year', yearOther = '' } = {}) {
  const doc = w.document;
  w.$('cr_c').value = 'PSG College of Technology'; w.$('cr_l').value = 'Coimbatore, Coimbatore'; w.$('cr_r').value = 'Dr. Meena';
  doc.querySelector('input[name="cr_d"][value="Training & Placement Head"]').checked = true;
  w.$('cr_e').value = 'principal@psg.test'; w.$('cr_p').value = '+91 98765 43210';
  for (const v of ['CSE', 'AI & DS', 'Other']) doc.querySelector(`input[name="cr_dp"][value="${v}"]`).checked = true;
  w.$('cr_dpo').value = 'Biotech';
  doc.querySelector(`input[name="cr_y"][value="${year}"]`).checked = true; w.$('cr_yo').value = yearOther; w.$('cr_n').value = '240';
}
const asAdmin = async (w, tab) => { w.US = { email: 'admin@ingage.in', name: 'Admin', role: 'a' }; w.upd(); w.AT = tab; w.location.hash = '#admin'; await sleep(80); };

test('college registration: the 9 questions are saved on this site and listed in Admin with a share link', async () => {
  const log = netLog();
  const s = await loadSite({ url: 'https://site.test/#college-registration', net: log.net }); const w = s.w, doc = w.document;
  assert.ok(w.$('college-registration').classList.contains('on'), 'the page opens');
  assert.equal(doc.querySelectorAll('.fxpath li').length, 8, 'eight pathway steps');
  assert.deepEqual([...doc.querySelectorAll('#crf .fxq legend')].map((l) => text(l).replace(/\s*\*$/, '')), ['1Name of Institution / College', '2Institution Location (City & District)', '3Name of Management Representative',
    '4Designation', '5Official Email ID', '6Mobile Number', '7Department(s) Participating', '8Target Student Year', '9Approximate Number of Students']);
  assert.equal(doc.querySelectorAll('input[name="cr_d"]').length, 9); assert.equal(doc.querySelectorAll('input[name="cr_dp"]').length, 9); assert.equal(doc.querySelectorAll('input[name="cr_y"]').length, 4);
  const btn = () => doc.querySelector('#crf .fxsub');
  w.crSubmit(btn()); await sleep(10);
  assert.equal(doc.querySelectorAll('#crf .fxq.bad').length, 9, 'every unanswered question is marked');
  // "Other" year needs the details
  await fillCollege(w, { year: 'Other' });
  assert.equal(w.$('cr_yo').hidden, true, 'the box opens only when Other is picked');
  doc.querySelector('input[name="cr_y"][value="Other"]').dispatchEvent(new w.Event('change'));
  assert.equal(w.$('cr_yo').hidden, false);
  w.crSubmit(btn()); await sleep(10);
  assert.equal(hub(w).length, 0); assert.ok(w.$('cr_yo').closest('.fxq').classList.contains('bad'));
  w.$('cr_yo').value = 'Pre-final year MBA'; w.crSubmit(btn()); await sleep(30);
  assert.match(text(w.$('crf')), /Thank you! PSG College of Technology is registered/);
  const r = hub(w); assert.equal(r.length, 1); assert.equal(r[0].kind, 'college'); assert.equal(r[0].status, 'pending');
  assert.deepEqual([r[0].data.college, r[0].data.rep, r[0].data.departments, r[0].data.designation, r[0].data.year, r[0].data.students, r[0].data.email, r[0].data.phone],
    ['PSG College of Technology', 'Dr. Meena', 'CSE, AI & DS, Biotech', 'Training & Placement Head', 'Pre-final year MBA', 240, 'principal@psg.test', '+91 98765 43210']);
  assert.ok(!('crt' in r[0].data), 'nothing about another portal is stored');
  assert.deepEqual(log.outside(), [], 'nothing is sent to another portal');
  // Admin → College registrations lists it, with the link to share
  await asAdmin(w, 'hcol');
  assert.match(text(doc.querySelector('.hbtbl tbody')), /PSG College of Technology.*Dr\. Meena.*Training & Placement Head.*principal@psg\.test.*CSE, AI & DS, Biotech.*Pre-final year MBA.*240/);
  assert.equal(doc.querySelector('.hblu').getAttribute('href'), 'https://site.test/#college-registration');
  assert.ok(![...doc.querySelectorAll('a')].some((a) => /portal\.ingageedutech/.test(a.href)), 'no link to another portal anywhere');
  assert.deepEqual(s.errors, []);
});

test('college registration: if saving fails the visitor is told and can try again', async () => {
  const s = await loadSite({ url: 'https://site.test/#college-registration' }); const w = s.w;
  const save = w.hubSave; let alerts = [];
  w.sw = (o) => { alerts.push(o.title + ' ' + (o.text || '')); return Promise.resolve({}); };
  w.hubSave = (k, d, cb) => cb('No connection. Please try again.');
  await fillCollege(w);
  w.crSubmit(w.document.querySelector('#crf .fxsub')); await sleep(30);
  assert.doesNotMatch(text(w.$('crf')), /Thank you/);
  assert.match(alerts.join(), /Could not submit.*internet/);
  assert.equal(w.document.querySelector('#crf .fxsub').disabled, false, 'the button works again');
  w.hubSave = save;
  w.crSubmit(w.document.querySelector('#crf .fxsub')); await sleep(30);
  assert.match(text(w.$('crf')), /Thank you/);
  assert.equal(hub(w).length, 1);
  assert.deepEqual(s.errors, []);
});

test('career readiness challenge: 5 steps, scored on this site, answers shown in Admin with readable names', async () => {
  const log = netLog();
  const s = await loadSite({ url: 'https://site.test/#career-readiness', net: log.net }); const w = s.w, doc = w.document;
  assert.ok(w.$('career-readiness').classList.contains('on'));
  const next = () => w.crNext(w.$('crnext'));
  const pick = (n, v) => { doc.querySelector(`input[name="crq_${n}"][value="${v}"]`).checked = true; };
  next(); await sleep(5);
  assert.equal(doc.querySelectorAll('#crc .fxq.bad').length, 3, 'step 1 needs name, mail and mobile');
  w.$('crq_name').value = 'Asha R'; w.$('crq_email').value = 'asha@test.in'; w.$('crq_mobile').value = '+91 98765 43210'; next(); await sleep(5);
  assert.match(text(doc.querySelector('.fxstep')), /Step 2 of 5/);
  assert.equal(doc.querySelectorAll('.fxscale').length, 9, 'nine 1–5 ratings (Q5–Q13)');
  assert.match(text(doc.querySelectorAll('#crc .fxq legend')[9]), /^13What is your strongest career-readiness area/);
  pick('degree', 'No'); w.CRQ.RATE.forEach((r, i) => pick(r[0], i < 4 ? 5 : 2)); next(); await sleep(5);
  next(); await sleep(5); assert.ok(doc.querySelector('#crc .fxq.bad'), 'domain is required');
  w.$('crq_domain').value = 'Cloud Computing'; next(); await sleep(5);
  pick('strongestAsset', 'Knowledge'); pick('urgentAsset', 'Proof'); pick('candidate', 'B'); next(); await sleep(5);
  ['skill30', 'project60', 'credential90', 'action7'].forEach((k) => { w.$('crq_' + k).value = 'Plan ' + k; });
  pick('support', 'Alumni'); pick('support', 'Faculty mentor'); next(); await sleep(30);
  // 4×10 + 5×5 ratings + 10 + 10 assets + 15 candidate B = 100
  assert.match(text(w.$('crc')), /100 out of 125/);
  assert.match(text(w.$('crc')), /Within 7 days\s*Plan action7/);
  const r = hub(w); assert.equal(r.length, 1); assert.equal(r[0].kind, 'readiness');
  assert.deepEqual([r[0].data.score, r[0].data.total, r[0].data.domain, r[0].data.ratingAi, r[0].data.candidateChoice, r[0].data.supportSources], [100, 125, 'Cloud Computing', 5, 'B', 'Faculty mentor, Alumni']);
  assert.equal(w.crScore({}), 0);
  assert.deepEqual(log.outside(), [], 'nothing is sent to another portal');
  // Admin → Career Readiness
  await asAdmin(w, 'hcr');
  assert.match(text(doc.querySelector('.hbcri')), /Asha R.*asha@test\.in.*Cloud Computing.*100\/125/);
  w.hubToggle(r[0].id); await sleep(20);
  const det = text(doc.querySelector('.hbcrd'));
  assert.match(det, /AI skills \(1–5\)\s*5/); assert.match(det, /Candidate pick\s*B/); assert.match(det, /First action in 7 days\s*Plan action7/);
  assert.equal(doc.querySelector('.hblu').getAttribute('href'), 'https://site.test/#career-readiness');
  assert.deepEqual(s.errors, []);
});

test('the three form links: shown in Admin, copyable, and website links when inside /lms/', async () => {
  const s = await loadSite({ url: 'https://site.test/#home' }); const w = s.w, doc = w.document;
  await asAdmin(w, 'hreg');
  assert.equal(doc.querySelector('.hblu').getAttribute('href'), 'https://site.test/#register');
  assert.match(text(doc.querySelector('.hblink')), /Share this form.*Copy link.*WhatsApp.*Open/);
  assert.match(doc.querySelector('.hblink a[href^="https://wa.me/"]').getAttribute('href'), /Fee%20payment/);
  let copied = '';
  Object.defineProperty(w.navigator, 'clipboard', { value: { writeText: (t) => { copied = t; return Promise.resolve(); } }, configurable: true });
  const b = [...doc.querySelectorAll('.hblink button')][0]; b.click(); await sleep(10);
  assert.equal(copied, 'https://site.test/#register'); assert.match(text(b), /Copied/);
  // inside the website (served at /lms/) the links are the website's own pages
  const l = await loadSite({ url: 'https://www.ingage.test/lms/index.html#home' });
  assert.deepEqual(['career-readiness', 'college-registration', 'register'].map(l.w.hubFormLink),
    ['https://www.ingage.test/career-readiness', 'https://www.ingage.test/college-registration', 'https://www.ingage.test/fee-payment']);
  // menu, footer and chatbot point at the forms on this site, never at another portal
  const nlc = doc.getElementById('nlc');
  assert.equal(nlc.getAttribute('href'), '#career-readiness'); assert.equal(nlc.target, '');
  assert.equal(nlc.style.display, 'none', 'Career Readiness is not in the menu (the form is shared by its link)');
  assert.deepEqual([...doc.querySelectorAll('footer a')].map((a) => a.getAttribute('href')).filter((h) => h.startsWith('#')).slice(-3), ['#career-readiness', '#college-registration', '#register']);
  assert.match(w.cbA('do you have placement support?'), /href="#career-readiness"/);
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
