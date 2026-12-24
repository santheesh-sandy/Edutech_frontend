// Manufacturing Industry Readiness Program, MIRP (course 27): 10 days / 80 hours, daily tests, the weighted skill
// scorecard, the dashboard's MIRP Program page and Admin → MIRP.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSite, sleep } from './helpers.mjs';

const EMAIL = 'mirp.learner@test.in';
const plain = (o) => JSON.parse(JSON.stringify(o));
const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const enr = (ci) => ({ [ci]: { txn: 'T' + ci, inv: 'ING/' + ci, date: '18/12/2026', amt: 4999, list: 4999, pm: 'UPI', done: [] } });
async function learner(courses, lq) {
  const s = await loadSite({ url: 'https://site.test/#home', storage: { sf_enr: JSON.stringify({ [EMAIL]: Object.assign({}, ...courses.map(enr)) }), sf_lms: JSON.stringify({ [EMAIL]: { lq: lq || {} } }) } });
  s.w.cf(27).start = ''; // learning is open (before that day: course-start.test.mjs)
  s.w.US = { email: EMAIL, name: 'Mirp Learner', role: 's' }; s.w.upd();
  s.w.location.hash = '#learn'; await sleep(80);
  return s;
}
const menu = (w) => [...w.document.querySelectorAll('.sdt button')].map((b) => text(b));

test('MIRP is course 27: 7 modules + 3 practicals (10 days, 80 hours), a reading session list and a 5-question test in each, no capstones', async () => {
  const s = await loadSite(); const w = s.w;
  const c = w.cf(27);
  assert.equal(c.t, 'Manufacturing Industry Readiness Program (MIRP)');
  assert.equal(c.h, 80); assert.equal(c.f, 4999);
  assert.ok(!c.soon && !c.hid && w.cxVis().includes(c), 'open for sale, so packages (e.g. Bronze) can open it');
  assert.equal(w.catOf(c), 'IoT, Robotics & Industry 4.0', 'with the Industry 4.0 courses');
  const ms = w.mods(c);
  assert.equal(ms.length, 10);
  assert.match(ms[0].t, /^Module 1: Applied Mathematics/); assert.match(ms[6].t, /^Module 7: /);
  assert.match(ms[7].t, /^Practical 1: Measurement/); assert.match(ms[9].t, /^Practical 3: Fuel injection/);
  assert.deepEqual(ms.map((m) => m.pr ? 'P' : 'M').join(''), 'MMMMMMMPPP');
  const q = ms.flatMap((m, i) => { const id = 'c27_m' + (i + 1) + 'q'; assert.equal(w.QSET[id].length, 5, id); return w.QSET[id]; });
  assert.equal(new Set(q.map((x) => x[0])).size, 50, 'no repeated question');
  for (const [t, o, a] of q) assert.ok(t && o.length == 4 && new Set(o).size == 4 && a >= 0 && a < 4, t);
  assert.ok(ms.every((m) => m.ls.some((l) => l.cx && l.cx.ty == 'read' && l.cx.tx)), 'each day has reading sessions');
  assert.equal(w.MIRP.days.reduce((n, d) => n + d.hours, 0), 80);
  assert.equal(w.MIRP.days.filter((d) => /On-site/.test(d.mode)).length, 3, 'Days 8–10 on the shop floor');
  assert.equal(w.MIRP.areas.reduce((n, a) => n + a[2], 0), 100, 'weightages add up to 100%');
  assert.equal(w.capList(27).length, 0, 'no capstone projects: the practicals take their place');
  assert.ok(!w.CAPS[27]);
  assert.deepEqual(plain(c.pk), ['silver', 'gold', 'platinum'], 'opened only by Silver, Gold or Platinum');
  // the course page: 7 modules, 3 practicals, no capstone section
  w.show(27); await sleep(60);
  const cv = w.$('cv');
  assert.match(text(cv.querySelector('.syl-sum')), /7 modules.*3 practicals/);
  assert.doesNotMatch(text(cv.querySelector('.syl-sum')), /Capstone/);
  assert.equal(cv.querySelector('#cx-capstones'), null);
  assert.match(text(cv.querySelector('.syl-mods')), /Module 1: Applied Mathematics.*Module 7:.*Practical 1: Measurement.*Practical 3: Fuel injection/);
  assert.doesNotMatch(text(cv.querySelector('.syl-mods')), /Day \d+:/);
  assert.deepEqual(s.errors, []);
});

test('the skill scorecard weighs each area as in the assessment framework', async () => {
  const s = await loadSite(); const M = s.w.MIRP;
  const none = M.score({});
  assert.deepEqual([none.readiness, none.assessed, none.ready], [0, 0, false]);
  const one = M.score({ c27_m1q: { s: 5 } }); // Day 1, Applied Mathematics 15%
  assert.deepEqual([one.readiness, one.assessed, one.areas[0].percent, one.areas[1].percent], [15, 1, 100, null]);
  const all = {}; for (let d = 1; d <= 10; d++) all['c27_m' + d + 'q'] = { s: 4 };
  const r = M.score(all);
  assert.deepEqual([r.readiness, r.assessed, r.band, r.ready], [80, 8, 'Ready for placement', true]);
  // Manufacturing Practical Skills (25%) is the average of Days 8–10
  const mix = M.score({ ...all, c27_m8q: { s: 5 }, c27_m9q: { s: 2 }, c27_m10q: { s: 2 } });
  assert.equal(mix.areas.find((a) => a.key == 'mfg').percent, 60);
  assert.equal(mix.readiness, 75);
});

test('an enrolled learner gets the MIRP Program page: 10-day plan, progress, scorecard, internships and placement', async () => {
  const s = await learner([1, 27], { c27_m1q: { s: 5 }, c27_m2q: { s: 3 } }); const w = s.w;
  assert.ok(menu(w).includes('MIRP Program'), menu(w).join('|'));
  w.sdTab('mirp'); await sleep(20);
  const p = text(w.document.querySelector('.sdpanel'));
  assert.match(p, /Manufacturing Industry Readiness Program.*10 days · 80 hours/);
  assert.match(p, /Readiness score\s*22%\s*Getting started\s*2 of 8 areas assessed/, p.slice(0, 400));
  assert.equal(w.document.querySelectorAll('.mrpt tbody tr').length, 10);
  assert.match(text(w.document.querySelector('.mrpt')), /Module 1.*Day 1.*Test 5\/5.*Practical 1.*Day 8.*On-site practical/);
  assert.match(p, /Applied Mathematics\s*Weightage 15%\s*100%.*Applied Chemistry\s*Weightage 8%\s*Not assessed yet/);
  assert.match(p, /Internships & roles.*Production Trainee.*Assured placement.*75% or more/);
  w.document.querySelector('.mrph .sdbtn').click(); await sleep(30);
  assert.match(text(w.$('lw')), /Module 1: Applied Mathematics/, 'opens the program lessons');
  assert.deepEqual(s.errors, []);
});

test('no MIRP Program menu without the enrolment; an old link opens the dashboard', async () => {
  const s = await learner([1]); const w = s.w;
  assert.ok(!menu(w).includes('MIRP Program'));
  w.sdTab('mirp'); await sleep(20);
  assert.ok(w.document.querySelector('.sdwel'));
});

test('Admin → MIRP: enrolled learners with progress, every area and the readiness score; CSV download', async () => {
  const s = await learner([27], { c27_m1q: { s: 4 } }); const w = s.w;
  const h = w.document.createElement('div'); h.innerHTML = w.adMirp(w.adData()); w.document.body.appendChild(h);
  assert.match(text(h), /1 enrolled · 0 placement-ready/);
  assert.match(text(h), /Mirp Learner|mirp\.learner/);
  assert.equal(h.querySelectorAll('tbody tr').length, 1);
  assert.equal(h.querySelectorAll('thead th').length, 11, 'learner, progress, 8 areas, readiness');
  assert.match(text(h.querySelector('tbody tr')), /80%.*12%/);
  let csv = null; const dl = w.csvDl; w.csvDl = (n, rows) => { csv = [n, rows]; }; w.adMirpCsv(); w.csvDl = dl;
  assert.equal(csv[0], 'mirp-scorecards.csv');
  assert.deepEqual(JSON.parse(JSON.stringify(csv[1][0].slice(0, 4))), ['Learner', 'Email', 'Progress %', 'Applied Mathematics (15%)']);
  assert.equal(csv[1][1][1], EMAIL);
});

test('the MIRP program (scorecard, banner, Admin report) is in mirp.js, which a backend build keeps; mirp-course.js is content only', async () => {
  const { readFile } = await import('node:fs/promises');
  const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
  const build = await readFile(new URL('../scripts/build.mjs', import.meta.url), 'utf8');
  assert.ok(html.indexOf('<script src="mirp.js">') > -1 && html.indexOf('<script src="mirp.js">') < html.indexOf('<script src="mirp-course.js">'), 'mirp.js loads first');
  // the backend build removes the course files (…-course.js): mirp.js must not look like one
  assert.match(build, /\[\\w\]\+-course\|upcoming-courses/);
  assert.doesNotMatch('mirp.js', /^(?:[\w]+-course|upcoming-courses)\.js$/);
  const prog = await readFile(new URL('../public/mirp.js', import.meta.url), 'utf8');
  assert.match(prog, /w\.MIRP = \{/); assert.match(prog, /w\.adMirp = /);
  assert.doesNotMatch(await readFile(new URL('../public/mirp-course.js', import.meta.url), 'utf8'), /w\.MIRP = |w\.adMirp/);
});
