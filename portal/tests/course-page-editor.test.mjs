// Admin → Courses → Edit → 2. Course page: every tab of the course page (Overview, Learn, Syllabus, Capstones, Industry,
// Outcomes, Careers, Placement) can be edited, is saved with the course and shows on the course page.
// No backend here: the admin is local and courses are saved in the test browser only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSite, sleep } from './helpers.mjs';

const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
async function admin() {
  const s = await loadSite();
  s.w.Element.prototype.scrollIntoView = () => {};
  s.w.confirm = () => true;
  s.w.go({ email: 'admin', name: 'Admin', role: 'a' }); await sleep(20);
  s.w.Swal.fire = (o) => { s.pop = o; return Promise.resolve({ isConfirmed: true }); };
  return s;
}
const set = (s, id, v) => { const e = s.w.$(id); assert.ok(e, 'field ' + id); e.value = v; e.dispatchEvent(new s.w.Event('input', { bubbles: true })); };
const page = async (s, i) => { s.w.show(i); await sleep(40); return s.w.$('cv'); };

test('the editor has a panel for every course page tab, filled in with what the page shows now', async () => {
  const s = await admin(); const w = s.w;
  w.cxEdit(2); await sleep(30);
  assert.deepEqual([...w.document.querySelectorAll('.cxtabs button')].map(text), ['Overview', 'Learn', 'Syllabus', 'Capstones', 'Industry', 'Outcomes', 'Careers', 'Placement']);
  assert.deepEqual([...w.document.querySelectorAll('.cxp h4')].map(text), ['📘 Overview', '🎯 Learn', '📄 Syllabus', '🛠️ Capstones', '🏭 Industry', '✅ Outcomes', '💼 Careers', '🚀 Placement']);
  assert.equal(w.$('cx_ov').value, w.COURSE_OVERVIEW[2].intro);
  assert.equal(w.$('cx_why').value, w.COURSE_INFO[2].why);
  assert.equal(w.$('cx_tech').value, w.COURSE_INFO[2].tech.join(', '));
  assert.equal(w.$('cx_apps').value, w.COURSE_INFO[2].apps.join('\n'));
  assert.equal(w.document.querySelectorAll('[id^="cx_cap"][id$="_t"]').length, w.capList(2).length, 'capstone projects');
  assert.match(w.$('cx_pst').value, /^100% \| Placement assistance/);
  for (const id of ['cx_l', 'cx_k', 'cx_o', 'cx_jr', 'cx_ind', 'cx_sal', 'cx_pre', 'cx_mode']) assert.ok(w.$(id), 'existing field ' + id + ' kept');
  // saving without changes stores none of the page texts (built-in texts stay in charge)
  w.cxSave(0); await sleep(20);
  const st = JSON.parse(w.localStorage.getItem('sf_cx')).list.find((x) => x.i == 2);
  for (const k of ['ov', 'biz', 'tech', 'why', 'apps', 'caps', 'plc']) assert.equal(st[k], undefined, k + ' not stored');
});

test('every tab edited in Admin shows on the course page', async () => {
  const s = await admin(); const w = s.w;
  const keepId = w.capList(2)[0].id;
  w.cxEdit(2); await sleep(30);
  set(s, 'cx_ov', 'Edited intro for the course.');
  set(s, 'cx_biz', 'Edited business use.');
  set(s, 'cx_tech', 'ToolOne, ToolTwo');
  set(s, 'cx_why', 'Edited industry relevance.');
  set(s, 'cx_apps', 'App A\nApp B');
  set(s, 'cx_o', 'Outcome one\nOutcome two');
  set(s, 'cx_jr', 'Board Designer');
  set(s, 'cx_sal', 'Board Designer | 3 | 6');
  set(s, 'cx_cap0_t', 'Edited Capstone One');
  set(s, 'cx_cap0_b', 'Build an edited board.');
  set(s, 'cx_pst', '99% | Edited stat');
  set(s, 'cx_ppt', '⭐ | Edited point | Point text');
  set(s, 'cx_pnote', 'Edited note');
  w.cxCapAct('add'); await sleep(10);
  const n = w.CED.caps.length - 1;
  set(s, 'cx_cap' + n + '_t', 'Brand new project'); set(s, 'cx_cap' + n + '_b', 'A new one.'); set(s, 'cx_cap' + n + '_m', '1, 2');
  w.cxSave(0); await sleep(30);
  assert.equal(w.CED, null, 'saved: ' + w.$('cx_err')?.textContent);
  const c = w.cf(2);
  assert.equal(c.caps[0].id, keepId, 'learners keep their chosen project');
  assert.equal(JSON.stringify(c.caps[n].mods), "[1,2]");
  const cv = await page(s, 2), t = text(cv);
  assert.match(text(cv.querySelector('#cx-overview')), /Edited intro for the course\..*Edited business use\..*Outcome one/);
  assert.match(text(cv.querySelector('#cx-learn')), /ToolOne.*ToolTwo/);
  assert.match(text(cv.querySelector('#cx-capstones')), /Edited Capstone One.*Build an edited board\..*Brand new project/);
  assert.match(text(cv.querySelector('#cx-industry')), /Edited industry relevance\..*App A.*App B/);
  assert.match(text(cv.querySelector('#cx-outcomes')), /Outcome one.*Outcome two/);
  assert.match(text(cv.querySelector('#cx-careers')), /Board Designer.*₹3–6 LPA/);
  assert.match(text(cv.querySelector('#cx-placement')), /99%.*Edited stat.*Edited point.*Point text.*Edited note/);
  assert.ok(!/Placements a year/.test(text(cv.querySelector('#cx-placement'))), 'this course uses its own placement text');
  // other courses keep the shared placement text
  const cv3 = await page(s, 6);
  assert.match(text(cv3.querySelector('#cx-placement')), /Placements a year/);
  // the edits are kept for the next visit (and synced with the course)
  const st = JSON.parse(w.localStorage.getItem('sf_cx')).list.find((x) => x.i == 2);
  assert.equal(st.ov, 'Edited intro for the course.');
  assert.deepEqual(st.apps, ['App A', 'App B']);
  assert.equal(st.plc.note, 'Edited note');
  assert.ok(t.length > 0);
});

test('a capstone project needs a title and a description', async () => {
  const s = await admin(); const w = s.w;
  w.cxEdit(2); await sleep(30);
  set(s, 'cx_cap1_t', '');
  w.cxSave(0); await sleep(10);
  assert.match(w.$('cx_err').textContent, /Capstone project 2: add a title/);
  set(s, 'cx_cap1_t', 'Back again'); set(s, 'cx_cap1_b', '');
  w.cxSave(0); await sleep(10);
  assert.match(w.$('cx_err').textContent, /Capstone project 2: add a short description/);
});

test('a course with a generated syllabus can be made editable from the Syllabus panel', async () => {
  const s = await admin(); const w = s.w;
  const auto = w.C.find((c) => c.i != 1 && !(c.cur && c.cur.length));
  assert.ok(auto, 'a course with a generated syllabus');
  const before = w.mods(auto).map((m) => m.t.replace(/^Module \d+:\s*/, ''));
  w.cxEdit(auto.i); await sleep(30);
  const btn = [...w.document.querySelectorAll('#cx_pane_syl button')].find((b) => /Make the syllabus editable/.test(b.textContent));
  assert.ok(btn, 'button shown');
  btn.click(); await sleep(20);
  assert.deepEqual(w.CED.cur.map((m) => m.t), before, 'same modules');
  assert.ok(w.document.querySelectorAll('details.cxm').length == before.length, 'now in the curriculum editor');
  set(s, 'cx_l', w.$('cx_l').value || 'Something');
  w.CED.cur[0].t = 'Renamed first module';
  w.cxSave(0); await sleep(30);
  assert.equal(w.CED, null, 'saved: ' + w.$('cx_err')?.textContent);
  const cv = await page(s, auto.i);
  assert.match(text(cv.querySelector('#syl')), /Renamed first module/);
});

test('a new course starts with empty page texts and the shared placement text', async () => {
  const s = await admin(); const w = s.w;
  w.cxNew(); await sleep(20);
  assert.equal(w.$('cx_ov').value, '');
  assert.equal(w.$('cx_why').value, '');
  assert.equal(w.document.querySelectorAll('[id^="cx_cap"][id$="_t"]').length, 0);
  assert.match(w.$('cx_pst').value, /Placement assistance/);
  assert.ok(!w.document.querySelector('#cxp_syl button.btn'), 'no generated syllabus to load');
});
