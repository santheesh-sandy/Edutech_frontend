// Admin → Courses → Edit (course-admin.js): open module cards, explanation text and video title, lesson types, MCQ settings
// and flexible options, course materials, jobs & internships, course 1 made editable, and the learner side of each change.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSite, sleep, apiRows } from './helpers.mjs';

const EM = 'a2s@test.in';
const EV = 'https://media.test/m1-explained.mp4';
const SB = { url: 'https://proj.api.test', key: 'pk_test' };
function learner(courses, done = {}) {
  const enr = { [EM]: Object.fromEntries(courses.map((i) => [i, { done: done[i] || [], amt: 4999 }])) };
  return { sf_sess: JSON.stringify({ email: EM, name: 'A Learner', role: 's' }), sf_enr: JSON.stringify(enr) };
}
async function admin(opts) {
  const s = await loadSite(opts);
  s.w.Element.prototype.scrollIntoView = () => {};
  s.w.confirm = () => true;
  s.w.go({ email: 'admin', name: 'Admin', role: 'a' }); await sleep(20);
  s.w.Swal.fire = (o) => { s.pop = o; return Promise.resolve({ isConfirmed: true }); };
  return s;
}
const err = (s) => s.w.$('cx_err').textContent;
const open = async (s, ci, id) => { s.w.LC = ci; s.w.LS = id; s.w.LTAB = undefined; s.w.renderLearn(); await sleep(40); };
// a chainable fake the backend query: every call returns itself; awaiting it gives no rows; upserts are recorded
function fakeQ(up = []) { const a = new Proxy({}, { get: (t, k) => (k == 'then' ? (ok) => Promise.resolve({ data: [], error: null }).then(ok) : k == 'upsert' ? (rows) => { up.push(...rows); return a; } : () => a) }); return a; }
const lessons = (s, ci) => s.w.mods(s.w.cf(ci)).flatMap((m) => m.ls);

test('editor: header, tabs, the first module open, with title, explanation, explanation video title, lessons and MCQ settings', async () => {
  const s = await admin();
  s.w.cxEdit(2); await sleep(20);
  const adb = s.w.$('adb'), cards = adb.querySelectorAll('details.cxm');
  assert.equal(cards.length, s.w.cf(2).cur.length);
  assert.deepEqual([...cards].map((d) => d.open), [...cards].map((d, n) => n === 0), 'the first module is open');
  assert.match(adb.querySelector('.cxhd').textContent, /Live.*\d+ modules? • \d+ lessons?/s);
  assert.equal(s.w.$('cx_pane_syl').hidden, true); s.w.cxTabGo('syl'); assert.equal(s.w.$('cx_pane_syl').hidden, false); assert.equal(s.w.$('cx_pane_ov').hidden, true);
  const t = adb.textContent;
  for (const x of ['Module explanation', 'Video title', 'LessonTypeDurationResourceActions', 'Assessment', 'Pass mark (%)', 'Shuffle questions', 'Shuffle options', '+ Add question', 'Course materials', 'Jobs & internships', '+ Add a new job or internship'])
    assert.ok(t.includes(x), 'shows ' + x);
  const sel = adb.querySelector('details.cxm select');
  assert.deepEqual([...sel.options].map((o) => o.value), ['video', 'doc', 'read']);
  // fold one module, keep it folded across re-renders; "Open all" opens it again
  s.w.cxFoldAll(0); s.w.cxFoldOne(s.w.CED.cur[1].u, false); s.w.adRender();
  assert.equal(s.w.$('adb').querySelectorAll('details.cxm')[1].open, false);
  s.w.cxFoldAll(0);
  assert.ok([...s.w.$('adb').querySelectorAll('details.cxm')].every((d) => d.open));
  assert.deepEqual(s.errors, []);
});

test('editor: a lesson is edited in its row (✓ keeps, ✕ undoes), added, moved; a stopped save opens the place to fix', async () => {
  const s = await admin(); const w = s.w;
  w.cxEdit(2); await sleep(20); w.cxTabGo('syl');
  const m = w.CED.cur[0], was = m.ls[0].t, n = m.ls.length, type = (v) => { const e = w.$('cx_le'); e.value = v; e.dispatchEvent(new w.Event('input', { bubbles: true })); };
  assert.equal(w.$('cx_le'), null);
  w.cxLs(0, 0); type('Changed'); assert.equal(m.ls[0].t, 'Changed');
  assert.equal(w.$('cx_pane_syl').hidden, false, 'the tab stays open');
  w.cxLsX(0, 0); assert.equal(m.ls[0].t, was, 'undone'); assert.equal(w.$('cx_le'), null);
  w.cxLs(0, 0); type('Changed'); w.cxLsOk(); assert.equal(m.ls[0].t, 'Changed');
  w.cxAct2('addl', 0); assert.ok(w.$('cx_le'), 'a new lesson opens for editing'); w.cxLsX(0, n); assert.equal(m.ls.length, n, 'and goes away with ✕');
  const other = w.CED.cur[1].ls.length; w.cxLsMove(0, 0, 1, 0);
  assert.equal(w.CED.cur[1].ls[0].t, 'Changed'); assert.deepEqual([m.ls.length, w.CED.cur[1].ls.length], [n - 1, other + 1]);
  w.CED.cur[1].ls[0].t = ''; w.cxTabGo('ov'); w.cxSave(0); await sleep(10);
  assert.match(err(s), /Module 2, lesson 1: add a lesson title/);
  assert.equal(w.$('cx_pane_syl').hidden, false); assert.ok(w.document.querySelectorAll('details.cxm')[1].open); assert.equal(w.$('cx_le').value, '');
  w.CED.cur[1].ls[0].t = 'Back'; w.CED.t = ''; w.cxSave(0); await sleep(10);
  assert.equal(w.$('cx_pane_ov').hidden, false, 'the title is on the Overview tab');
  assert.deepEqual(s.errors, []);
});

test('admin edits (explanation, video title, lesson, MCQ settings and options) reach the learner after saving', async () => {
  const s = await admin();
  s.w.cxEdit(2); await sleep(10);
  const m = s.w.CED.cur[0];
  s.w.cxSet('cur.0.t', 'Setting up your toolkit');
  s.w.cxSet('cur.0.ex', 'In this module you install the tools.\n\nThen you run your first test.');
  s.w.cxSet('cur.0.evt', 'Toolkit walkthrough'); s.w.cxSet('cur.0.evd', '9 min'); s.w.cxSet('cur.0.ev', EV);
  s.w.cxSet('cur.0.ls.0.t', 'Renamed lesson'); s.w.cxSet('cur.0.ls.0.du', '7 min');
  s.w.cxAct2('addl', 0); const li = m.ls.length - 1;
  s.w.cxSet('cur.0.ls.' + li + '.ty', 'read'); s.w.cxSet('cur.0.ls.' + li + '.t', 'Cheat sheet'); s.w.cxSet('cur.0.ls.' + li + '.tx', 'Remember the three steps.');
  // MCQ: 5 questions, 3 options on the new one, pass mark 80%
  s.w.cxAct2('addq', 0); const qi = m.qs.length - 1, Q = 'cur.0.qs.' + qi;
  s.w.cxSet(Q + '.q', 'Which port does HTTPS use?');
  ['80', '443', '22', '21'].forEach((v, k) => s.w.cxSet(Q + '.o.' + k, v));
  s.w.cxSet(Q + '.a', 3); s.w.cxAct2('delo', 0, qi, 3); // removing the ticked option resets the answer
  assert.equal(m.qs[qi].a, 0); assert.equal(m.qs[qi].o.length, 3);
  s.w.cxSet(Q + '.a', 1); s.w.cxAct2('delo', 0, qi, 0); // removing an option above the answer moves it up
  assert.equal(m.qs[qi].a, 0); assert.deepEqual([...m.qs[qi].o], ['443', '22']);
  s.w.cxAct2('addo', 0, qi); s.w.cxSet(Q + '.o.2', '443'); s.w.cxSave(0); await sleep(10);
  assert.match(err(s), /options must be different/);
  s.w.cxSet(Q + '.o.2', '8080');
  s.w.cxSet('cur.0.pmk', 140); s.w.cxSave(0); await sleep(10);
  assert.match(err(s), /pass mark must be between 1 and 100/);
  s.w.cxSet('cur.0.pmk', 80); s.w.cxSave(0); await sleep(20);
  assert.equal(s.w.CE, null, 'saved');
  const saved = JSON.parse(s.w.localStorage.getItem('sf_cx')).list.find((x) => x.i == 2);
  assert.equal(saved.cur[0].evt, 'Toolkit walkthrough'); assert.equal(saved.cur[0].pmk, 80);
  assert.deepEqual(s.errors, []);

  // learner (another browser, same saved data)
  const L = await loadSite({ url: 'https://site.test/#learn', storage: { ...learner([2]), sf_cx: s.w.localStorage.getItem('sf_cx') } });
  await sleep(80);
  const md = L.w.mods(L.w.cf(2)).find((x) => x.cmi === 0);
  assert.equal(md.t, 'Module 1: Setting up your toolkit');
  const [ev] = md.ls;
  assert.equal(ev.t, 'Toolkit walkthrough'); assert.equal(ev.cx.url, EV); assert.match(ev.m, /9 min/);
  assert.ok(md.ls.some((l) => /Renamed lesson$/.test(l.t) && /7 min/.test(l.m)));
  assert.ok(md.ls.some((l) => l.t == 'Cheat sheet' && l.cx.ty == 'read'));
  const qz = md.ls.find((l) => l.qz), n = saved.cur[0].qs.length;
  assert.equal(L.w.qzPass(qz.id, n), Math.ceil(n * 0.8));
  assert.ok(qz.p.some((p) => p.includes('Score ' + Math.ceil(n * 0.8) + ' or more')));
  await open(L, 2, ev.id);
  assert.match(L.w.$('lw').textContent, /About this module/);
  assert.match(L.w.$('lw').innerHTML, /In this module you install the tools\.<\/p><p>Then you run your first test\./);
  assert.deepEqual(L.errors, []);
  // after the module's lessons the test opens with the new question and pass mark
  const L2 = await loadSite({ url: 'https://site.test/#learn', storage: { ...learner([2], { 2: md.ls.filter((l) => !l.qz).map((l) => l.id) }), sf_cx: s.w.localStorage.getItem('sf_cx') } });
  await sleep(80);
  await open(L2, 2, qz.id);
  const last = [...L2.w.$('lw').querySelectorAll('.qz')].pop();
  assert.equal(last.querySelectorAll('input[type=radio]').length, 3, 'question with 3 options');
  assert.match(L2.w.$('lw').textContent, new RegExp('Score ' + Math.ceil(n * 0.8) + ' or more'));
  assert.deepEqual(L2.errors, []);
});

test('MCQ shuffle: fixed per learner, correct answers follow their option, and a perfect score passes', async () => {
  const s0 = await loadSite();
  const pre = s0.w.mods(s0.w.cf(2)).find((x) => x.cmi === 0).ls.filter((l) => !l.qz).map((l) => l.id);
  const s = await loadSite({ url: 'https://site.test/#learn', storage: learner([2], { 2: pre }) });
  await sleep(60);
  const c = s.w.cf(2); c.cur[0].shq = 1; c.cur[0].sho = 1;
  const qz = s.w.mods(c).find((x) => x.cmi === 0).ls.find((l) => l.qz), base = s.w.QSET[qz.id];
  const a = s.w.lqSet(qz.id), b = s.w.lqSet(qz.id);
  assert.deepEqual(a, b, 'same order every time for this learner');
  for (const q of a) { const o = base.find((x) => x[0] == q[0]); assert.ok(o); assert.equal(q[1][q[2]], o[1][o[2]], 'answer text kept'); }
  assert.notDeepEqual(a.map((q) => q[0]).concat(a.map((q) => q[1].join())), base.map((q) => q[0]).concat(base.map((q) => q[1].join())), 'order changed');
  await open(s, 2, qz.id);
  a.forEach((q, k) => { s.w.document.querySelector('input[name=lq' + k + '][value="' + q[2] + '"]').checked = true; });
  s.w.lqSubmit(qz.id); await sleep(30);
  assert.equal(s.w.lmsG().lq[qz.id].s, a.length);
  assert.deepEqual(s.errors, []);
});

test('course materials: add, check and save; learners open them view-only in My Learning → Resources', async () => {
  const s = await admin();
  s.w.cxEdit(3); await sleep(10);
  s.w.cxAct2('addmat'); s.w.cxSave(0); await sleep(10);
  assert.match(err(s), /Course material 1: add a title/);
  s.w.cxSet('mat.0.t', 'Lab manual'); s.w.cxSet('mat.0.url', 'lab manual.docx'); s.w.cxSave(0); await sleep(10);
  assert.match(err(s), /Course material 1: add a full link/);
  s.w.cxSet('mat.0.url', 'https://files.test/lab-manual.docx');
  s.w.cxAct2('addmat'); s.w.cxSet('mat.1.t', 'Formula sheet'); s.w.cxSet('mat.1.url', 'https://files.test/formulas.pdf');
  s.w.cxAct2('upmat', 1);
  assert.equal(s.w.CED.mat[0].t, 'Formula sheet');
  s.w.cxSave(0); await sleep(10);
  assert.equal(s.w.CE, null);
  assert.deepEqual([...s.w.cf(3).mat.map((x) => x.t)], ['Formula sheet', 'Lab manual']);
  const L = await loadSite({ url: 'https://site.test/#learn', storage: { ...learner([3]), sf_cx: s.w.localStorage.getItem('sf_cx') } });
  await sleep(60);
  L.w.LC = 3; L.w.LTAB = 'res'; L.w.renderLearn(); await sleep(20);
  const d = [...L.w.$('lw').querySelectorAll('details.matd')];
  assert.deepEqual(d.map((x) => x.querySelector('summary').textContent), ['Formula sheet', 'Lab manual']);
  d[1].open = true; L.w.matOpen(d[1], 3, 1);
  assert.match(d[1].querySelector('iframe').src, /view\.officeapps\.live\.com\/op\/embed\.aspx\?src=https%3A%2F%2Ffiles\.test%2Flab-manual\.docx/);
  assert.ok(!/download=|<a [^>]*href="https:\/\/files\.test/.test(L.w.$('lw').innerHTML), 'no download link');
  assert.deepEqual(L.errors, []);
});

test('jobs & internships: edit a listing and add a new one inside a course; learners see them', async () => {
  const s = await admin();
  s.w.cxEdit(2); await sleep(10);
  const mine = s.w.CED.jobs.slice(), j0 = mine[0], before = s.w.JOBS.length;
  assert.ok(s.w.$('adb').querySelector('.cxjd'), 'details of this course’s listings');
  s.w.CEJ[j0][0] = 'Senior Intern (edited)';
  s.w.$('cxj_t').value = 'Cloud Ops Intern'; s.w.$('cxj_k').value = 'Internship'; s.w.$('cxj_x').value = '6 months · Remote'; s.w.$('cxj_d').value = 'Watch dashboards.';
  s.w.cxJobAdd();
  assert.equal(s.w.JOBS.length, before, 'not published before saving');
  s.w.cxSave(0); await sleep(20);
  assert.equal(s.w.JOBS.length, before + 1);
  assert.deepEqual([...s.w.JOBS[before]], ['Cloud Ops Intern', 'Internship · 6 months · Remote', 'Watch dashboards.']);
  assert.equal(s.w.JOBS[j0][0], 'Senior Intern (edited)');
  assert.ok(s.w.cf(2).jobs.includes(before));
  assert.equal(JSON.parse(s.w.localStorage.getItem('sf_jobs')).length, before + 1);
  // cancel: changes made in the editor are dropped
  s.w.cxEdit(2); await sleep(5); s.w.CEJ[j0][0] = 'Dropped'; s.w.CE = null; s.w.CED = null;
  s.w.cxEdit(3); await sleep(5);
  assert.equal(s.w.CEJ[j0][0], 'Senior Intern (edited)');
  const L = await loadSite({ url: 'https://site.test/#learn', storage: { ...learner([2]), sf_cx: s.w.localStorage.getItem('sf_cx'), sf_jobs: s.w.localStorage.getItem('sf_jobs') } });
  await sleep(60);
  assert.match(L.w.careerAside(L.w.cf(2), {}), /Cloud Ops Intern/);
  assert.deepEqual(L.errors, []);
});

test('course 1: switching to the editable curriculum keeps lesson ids, progress and scores, and edits reach learners', async () => {
  const s = await admin();
  s.w.cxEdit(1); await sleep(10);
  const before = lessons(s, 1).map((l) => l.id);
  s.w.cx1Convert(); await sleep(10);
  assert.match(s.pop.title, /now editable/);
  assert.equal(s.w.CED.cur.length, s.w.MD.length);
  assert.ok(s.w.$('adb').querySelectorAll('details.cxm').length == s.w.MD.length);
  s.w.cxSet('cur.0.qs.0.q', 'Edited question for module 1?');
  s.w.cxSet('cur.0.ex', 'Networking basics first.');
  s.w.cxSave(0); await sleep(20);
  assert.equal(s.w.CE, null, 'saved: ' + (s.w.$('cx_err') ? err(s) : ''));
  const after = lessons(s, 1).map((l) => l.id);
  for (const id of ['s0', 'm1p1', 'm1q', 'm2p1', 'm' + s.w.MD.length + 'q']) assert.ok(after.includes(id), 'keeps ' + id);
  assert.ok(before.filter((id) => !after.includes(id)).length == 0, 'every old lesson id still exists');
  assert.equal(s.w.QSET.m1q[0][0], 'Edited question for module 1?');
  assert.match(s.w.cxList(), /\d+ modules · \d+ lessons · \d+ MCQs/);
  // a learner who passed module 1 keeps it, and the next module's lessons are unlocked
  const done = ['s0', 'm1p1', 'm1q'];
  const L = await loadSite({ url: 'https://site.test/#learn', storage: { ...learner([1], { 1: done }), sf_cx: s.w.localStorage.getItem('sf_cx') } });
  await sleep(80);
  const md1 = L.w.mods(L.w.cf(1)).find((m) => m.mi === 0);
  assert.equal(md1.k, 1);
  assert.ok(L.w.dnCnt(L.w.myE()[1], 1) >= md1.ls.length + 1, 'passed module and syllabus counted');
  await open(L, 1, 'm2p1');
  assert.ok(!/locked/i.test(L.w.$('lw').querySelector('.lp, .lesson, h2, h3')?.textContent || ''), 'module 2 open');
  await open(L, 1, 'm1q');
  assert.match(L.w.$('lw').textContent, /Edited question for module 1\?/);
  assert.equal(L.w.modCount(L.w.cf(1)), L.w.MD.length);
  assert.deepEqual(L.errors, []);
  assert.deepEqual(s.errors, []);
});

test('sync: staff saves upload the course and the job listings; open learner pages pick up changes without a reload', async () => {
  const s = await admin({ api: SB, net: async (u) => (u.includes('/rest/v1/course-catalog') ? { ok: true, status: 200, json: async () => [] } : null) });
  const up = [];
  s.w.CLOUD.uid = 'u1'; s.w.CLOUD.staff = true; s.w.sbGet = (cb) => cb({ from: () => fakeQ(up), rpc: () => Promise.resolve({ data: true, error: null }) });
  s.w.cxEdit(2); await sleep(10);
  s.w.$('cxj_t').value = 'Data Intern'; s.w.cxJobAdd();
  s.w.cxSave(0); await sleep(250);
  assert.ok(up.some((r) => r.id == 2 && r.data.jobs), 'course row');
  const jr = up.find((r) => r.id == 999999);
  assert.ok(jr && jr.data.kind == 'jobs' && jr.data.jobs.some((j) => j[0] == 'Data Intern'), 'job listings row');

  // learner page already open: the next check (tab focus) applies the new rows
  let rows = [];
  const pre = s.w.mods(s.w.cf(2)).find((x) => x.cmi === 0).ls.filter((l) => !l.qz).map((l) => l.id);
  const L = await loadSite({ api: SB, url: 'https://site.test/#learn', storage: { ...learner([2], { 2: pre }), 'ingage-auth': JSON.stringify({ token_type: 'cookie', expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: 'u2' } }) }, net: async (u) => (u.includes('/rest/v1/course-catalog') ? { ok: true, status: 200, json: async () => apiRows('site_courses', rows) } : null) });
  await sleep(80);
  const c2 = JSON.parse(JSON.stringify(up.find((r) => r.id == 2)));
  c2.data.cur[0].t = 'Live updated module';
  rows = [c2, jr];
  L.w.COURSE_SYNC.at = 0; L.w.dispatchEvent(new L.w.Event('focus')); await sleep(80);
  assert.equal(L.w.cf(2).cur[0].t, 'Live updated module');
  assert.ok(L.w.JOBS.some((j) => j[0] == 'Data Intern'));
  assert.match(L.w.$('lw').textContent, /Live updated module/);
  // a learner with answers ticked in a test is not interrupted
  const qz = L.w.mods(L.w.cf(2)).flatMap((m) => m.ls).find((l) => l.qz);
  await open(L, 2, qz.id);
  L.w.document.querySelector('input[name=lq0]').checked = true;
  rows = [JSON.parse(JSON.stringify(c2))]; rows[0].data.cur[0].t = 'Second update';
  L.w.COURSE_SYNC.at = 0; L.w.dispatchEvent(new L.w.Event('focus')); await sleep(80);
  assert.equal(L.w.cf(2).cur[0].t, 'Second update');
  assert.ok(L.w.document.querySelector('input[name=lq0]').checked, 'ticked answer kept');
  assert.deepEqual(L.errors, []);
});

test('the InGage admin login also signs in its staff email (CFG.admins email) so changes save online', async () => {
  const s = await loadSite({ api: SB, net: async (u) => (u.includes('/rest/v1/') || u.includes('/auth/v1/') ? { ok: true, status: 200, json: async () => [] } : null) });
  s.w.Element.prototype.scrollIntoView = () => {};
  s.w.CFG.admins[0].email = 'staff@ingage.test';
  const seen = [];
  const client = { auth: { signInWithPassword: (o) => { seen.push(o); return Promise.resolve({ data: { user: { id: 'staff-1', isStaff: true } }, error: null }); }, signOut() {} },
    rpc: () => Promise.resolve({ data: true, error: null }), from: () => fakeQ() };
  s.w.sbGet = (cb) => cb(client); s.w.sbClient = (cb) => cb(client);
  s.w.adminLogin(); await sleep(10);
  s.w.$('adm_e').value = 'InGage'; s.w.$('adm_p').value = 'InGage'; s.w.adminAuth(); await sleep(80);
  assert.equal(s.w.US.role, 'a', 'admin dashboard opens at once');
  assert.deepEqual({ ...seen[0] }, { email: 'staff@ingage.test', password: 'ingage'.replace('i', 'I').replace('g', 'G') });
  assert.equal(s.w.CLOUD.staff, true);
});
