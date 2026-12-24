// A course on sale before its learning opens (course-start.js, field "start"; MIRP: 2 January 2027): buying works, an
// enrolled learner sees a countdown instead of the lessons until that day.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadSite, sleep } from './helpers.mjs';

const EM = 'm@test.in', DAY = 864e5;
const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const day = (n) => new Date(Date.now() + n * DAY).toISOString().slice(0, 10);
async function site(start, enrolled = true) {
  const s = await loadSite({ url: 'https://site.test/#home', storage: enrolled ? { sf_enr: JSON.stringify({ [EM]: { 27: { txn: 'T', inv: 'I', date: '24/12/2026', amt: 4999, list: 4999, pm: 'UPI', done: [] } } }) } : {} }), w = s.w;
  w.cf(27).start = start; w.US = { email: EM, name: 'Mani', role: 's' }; w.upd();
  return s;
}

test('MIRP is on sale and starts on 2 January 2027; other courses are open', async () => {
  const { w } = await loadSite();
  assert.equal(w.cf(27).start, '2027-01-02'); assert.ok(!w.cf(27).soon); assert.equal(w.courseStartDay(w.cf(27)), '<span data-keep>2 January 2027</span>');
  assert.equal(w.courseWait(w.cf(1)), 0); assert.equal(w.courseWait(undefined), 0); assert.equal(w.courseWait({ start: 'x' }), 0);
});

test('the site removes dates from learners\' pages (embed.js), but not the start date', async () => {
  const { w } = await site(day(5), false);
  w.eval(readFileSync(new URL('../../public/lms/embed.js', import.meta.url), 'utf8').replace('return w.self !== w.top;', 'return true;'));
  w.show(27); await sleep(700);
  assert.match(text(w.$('cv').querySelector('.csbox')), /^Learning starts on \d{1,2} [A-Z][a-z]+ \d{4}/);
  assert.equal(typeof w.embScrub, 'function', 'the cleaner ran');
});

test('not enrolled: the course page counts down and still sells; the checkout says when learning starts', async () => {
  const { w, errors } = await site(day(5), false);
  w.show(27); await sleep(60);
  assert.match(text(w.$('cv')), /Learning starts on .*days.*hours.*minutes.*seconds.*Enroll now/);
  w.sylContinue(27); await sleep(30);
  assert.ok(w.$('ck').classList.contains('on')); assert.match(text(w.$('ckb')), /Your order.*Learning starts on/); assert.match(text(w.$('pbtn')), /Pay/);
  assert.deepEqual(errors, []);
});

test('enrolled: every way into the course shows the countdown, never a lesson; it opens on the day', async () => {
  const { w, errors } = await site(day(5)); const lw = () => text(w.$('lw'));
  w.location.hash = '#learn'; await sleep(80);
  assert.match(lw(), /You are enrolled.*Learning starts on/); assert.doesNotMatch(lw(), /Start learning|Next lesson/);
  w.sdTab('mine'); assert.match(lw(), /Learning starts on.*days.*seconds/); assert.ok(w.document.querySelector('#lw .sdcm [data-cst]'), 'My courses counts down');
  w.sdTab('mirp'); assert.match(lw(), /Learning starts on/); assert.doesNotMatch(lw(), /Start Module 1|Up next/);
  w.sdOpen(27); assert.match(lw(), /You are enrolled\. Your lessons and tests open here on/); assert.equal(w.document.querySelector('#lw .ur'), null, 'no lesson list');
  const secs = () => w.document.querySelector('.cst').textContent, was = secs(); await sleep(2400); assert.notEqual(secs(), was, 'it runs');
  w.cf(27).start = day(-1); w.sdOpen(27);
  assert.ok(w.document.querySelector('#lw .ur'), 'the lessons'); assert.doesNotMatch(lw(), /Learning starts on/);
  assert.deepEqual(errors, []);
});

test('an open course comes before one that has not started on the dashboard', async () => {
  const { w } = await site(day(5)), e = JSON.parse(w.localStorage.getItem('sf_enr'));
  e[EM][8] = { ...e[EM][27] }; w.sv('sf_enr', e); w.LC = 27;
  w.location.hash = '#learn'; await sleep(80); w.sdTab('home');
  assert.equal(text(w.document.querySelector('#lw .sdhero h2')), w.cf(8).t);
  assert.match(text(w.$('lw')), /Starts \d/, 'the other one says when it starts');
});

test('Admin: the start date can be added, changed and cleared, in the course list and in the editor', async () => {
  const { w, errors } = await loadSite(); w.Element.prototype.scrollIntoView = () => {};
  w.go({ email: 'admin', name: 'Admin', role: 'a' }); await sleep(20); w.AT = 'crs'; w.adRender();
  const saved = (i) => (JSON.parse(w.localStorage.getItem('sf_cx') || '{"list":[]}').list.find((x) => x.i === i) || {}).start;
  const box = (i) => w.document.querySelector(`#adb input[onchange^="cxStart(${i},"]`);
  assert.equal(box(27).value, '2027-01-02'); assert.equal(box(8).value, '');
  w.cxStart(8, '0002-02-01'); w.cxStart(8, '2099-02-01'); await sleep(1000);
  assert.equal(saved(8), '2099-02-01'); assert.ok(w.courseWait(w.cf(8)) > 0);
  w.cxStart(27, ''); await sleep(1000);
  assert.equal(saved(27), ''); assert.equal(w.courseWait(w.cf(27)), 0, 'cleared: open');
  // the editor opens with the date and saves a change; another edit leaves it as it is
  w.cxEdit(8); await sleep(20); assert.equal(w.$('cx_start').value, '2099-02-01');
  w.$('cx_start').value = '2099-03-05'; w.$('cx_start').onchange(); w.cxSave(); await sleep(20);
  assert.equal(w.CED, null, 'saved'); assert.equal(saved(8), '2099-03-05'); assert.equal(w.cf(8).start, '2099-03-05');
  w.cxEdit(5); await sleep(20); w.cxSave(); assert.equal(saved(5), undefined, 'not touched: the server\'s date stays');
  assert.deepEqual(errors, []);
});

test('live Admin: a new date is merged onto the course on the server; its lessons stay', async () => {
  const { w } = await loadSite({ api: { url: 'https://proj.api.test', key: 'pk_test' } }), ups = [];
  for (const f of ['flow', 'course-cloud']) w.eval(readFileSync(new URL(`../../public/lms/${f}.js`, import.meta.url), 'utf8'));
  const q = new Proxy({}, { get: (_, k) => (k == 'then' ? (ok) => ok({ data: [{ id: 5, deleted: false, data: { t: 'Digital Twin', cur: [{ t: 'M1' }] } }], error: null }) : () => q) });
  w.sbGet = (cb) => cb({ from: () => ({ select: () => q, upsert: (rows) => { ups.push(...rows); return Promise.resolve({ data: rows, error: null }); } }), auth: { getSession: () => new Promise(() => {}), onAuthStateChange: () => {} } });
  w.COURSE_CLOUD.state = 'ok'; w.COURSE_CLOUD.at = Date.now(); w.CLOUD.uid = 'u1'; w.CLOUD.staff = true;
  w.cf(5).start = '2027-01-10'; w.AT = 'crs'; w.dispatchEvent(new w.Event('load')); const list = w.document.createRange().createContextualFragment(w.cxList());
  assert.equal([...list.querySelectorAll('.cxsw .cxsd')].map((x) => [x.getAttribute('onchange'), x.value]).find((x) => x[0] === 'cxStart(5,this.value)')?.[1], '2027-01-10', 'the live course list has the date box');
  w.cxStart(5, '2099-01-15'); await sleep(1100);
  assert.equal(ups.length, 1); const { id, data } = JSON.parse(JSON.stringify(ups[0]));
  assert.deepEqual([id, data.start, data.t, data.cur], [5, '2099-01-15', 'Digital Twin', [{ t: 'M1' }]]);
});

test('course cards and the course page say when lessons open; a course not on sale says nothing', async () => {
  const { w } = await site(day(5), false);
  for (const h of [w.card(w.cf(27)), w.cvHtml(27)]) assert.match(h, /class="cso wait">📅 Learning starts on /);
  for (const h of [w.card(w.cf(8)), w.cvHtml(8)]) assert.match(h, /class="cso">✅ Open now/);
  const soon = { ...w.cf(8), soon: 1 }; assert.equal(w.courseOpens(soon), ''); assert.doesNotMatch(w.card(soon), /class="cso/);
  // live site: nothing is promised before the server's list is here
  const live = (await loadSite({ api: { url: 'https://proj.api.test', key: 'pk_test' } })).w; live.COURSE_SYNC.known = {};
  assert.equal(live.courseOpens(live.cf(5)), ''); live.COURSE_SYNC.known[5] = 1; assert.match(live.courseOpens(live.cf(5)), /Open now/);
});
