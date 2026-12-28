// Module explanation videos, admin uploads (private server file storage), view-only protection, My Learning course switcher.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSite, sleep } from './helpers.mjs';

const EM = 'm@test.in';
const EV = 'https://media.test/explain.mp4';
function learner(courses, done = {}) {
  const enr = { [EM]: Object.fromEntries(courses.map((i) => [i, { done: done[i] || [], amt: 4999 }])) };
  return { sf_sess: JSON.stringify({ email: EM, name: 'M Learner', role: 's' }), sf_enr: JSON.stringify(enr) };
}
const open = async (s, ci, id) => { s.w.LC = ci; s.w.LS = id; s.w.LTAB = undefined; s.w.renderLearn(); await sleep(60); };
const ids = (s, ci) => s.w.mods(s.w.cf(ci)).flatMap((m) => m.ls);

test('My Learning: many enrolled courses show as an even grid of buttons and switch the course', async () => {
  const s0 = await loadSite();
  const many = s0.w.cxVis().filter((c) => !c.soon).map((c) => c.i);
  const s = await loadSite({ url: 'https://site.test/#learn', storage: learner(many) });
  await sleep(100);
  const btns = [...s.w.document.querySelectorAll('.cpk .cpk-i')];
  assert.equal(btns.length, many.length);
  assert.equal(s.w.document.querySelectorAll('#lw .xo .chip').length, 0, 'old squeezed pills gone');
  assert.equal(btns.filter((b) => b.classList.contains('on')).length, 1);
  btns[2].click(); await sleep(30);
  assert.equal(s.w.LC, many[2]);
  assert.equal(s.w.document.querySelector('.cpk-i.on').getAttribute('aria-selected'), 'true');
  assert.deepEqual(s.errors, []);
});

test('a module explanation video comes first; that module’s slides become optional view-only attachments', async () => {
  const s = await loadSite({ url: 'https://site.test/#learn', storage: learner([2]) });
  const c = s.w.cf(2); c.cur[0].ev = EV;
  const m0 = s.w.mods(c).find((m) => m.cmi === 0);
  const [first, ...rest] = m0.ls;
  assert.equal(first.evx, 1); assert.equal(first.cx.url, EV); assert.match(first.t, /^Explanation video: /);
  const slides = rest.filter((l) => l.cx && l.cx.ty == 'doc');
  assert.ok(slides.length && slides.every((l) => l.opt && l.att && /^Attached slides: /.test(l.t)));
  // totals include the new video; attached slides never block the next step
  assert.equal(s.w.nTot(2), ids(s, 2).length);
  // the video is the first unlocked step and plays as a protected video
  await open(s, 2, first.id);
  const v = s.w.document.querySelector('#lw video');
  assert.ok(v, 'video shown'); assert.equal(v.getAttribute('src'), EV);
  assert.match(s.w.$('lw').textContent, /Explanation video/);
  assert.deepEqual(s.errors, []);
});

test('learners who already passed a module are not re-locked when an explanation video is added', async () => {
  const s0 = await loadSite();
  const c0 = s0.w.cf(2), mods0 = s0.w.mods(c0);
  const done = mods0.filter((m) => m.cmi === 0).flatMap((m) => m.ls.map((l) => l.id)).concat(mods0.filter((m) => m.cmi === 1)[0].ls[0].id);
  const s = await loadSite({ url: 'https://site.test/#learn', storage: learner([2], { 2: done }) });
  const before = s.w.dnCnt(s.w.myE()[2], 2) / s.w.nTot(2);
  s.w.cf(2).cur[0].ev = EV;
  const m1 = s.w.mods(s.w.cf(2)).find((m) => m.cmi === 1);
  await open(s, 2, m1.ls[1].id);
  assert.ok(!s.w.document.querySelector('#lw .ur.on.lkd'), 'module 2 step still open');
  const locked = [...s.w.document.querySelectorAll('#lw .ur.lkd')].map((e) => e.textContent);
  assert.ok(!locked.some((t) => /Explanation video/.test(t)), 'passed module video is not locked');
  const after = s.w.dnCnt(s.w.myE()[2], 2) / s.w.nTot(2);
  assert.ok(after >= before - 1e-9, 'progress does not drop: ' + before + ' → ' + after);
});

test('IT Network System Administrator (course 1): module explanation videos from Admin come first in that module', async () => {
  const s = await loadSite({ url: 'https://site.test/#learn', storage: learner([1], { 1: ['s0'] }) });
  s.w.cf(1).mv = { 0: EV };
  const m = s.w.mods(s.w.cf(1)).find((x) => x.mi === 0);
  assert.equal(m.ls[0].id, 'm1ev');
  assert.ok(m.ls.filter((l) => l.pp).every((l) => l.opt && /^Attached slides: /.test(l.t)));
  await open(s, 1, 'm1ev');
  assert.equal(s.w.document.querySelector('#lw video').getAttribute('src'), EV);
  assert.deepEqual(s.errors, []);
});

/* ---------- admin editor ---------- */
async function admin(opts) {
  const s = await loadSite(opts);
  s.w.Element.prototype.scrollIntoView = () => {};
  s.w.go({ email: 'admin', name: 'Admin', role: 'a' }); await sleep(20);
  s.w.Swal.fire = (o) => { s.pop = o; return Promise.resolve({ isConfirmed: true }); };
  return s;
}
test('admin can set a module explanation video for any course and it is saved', async () => {
  const s = await admin();
  s.w.cxEdit(2); await sleep(20);
  const adb = s.w.$('adb');
  assert.match(adb.textContent, /Module explanation video/);
  s.w.cxLs(0, 0);
  assert.equal(adb.querySelectorAll('.cxup input[type=file]').length, s.w.CED.cur.length * 2 + 2, 'a video and a materials upload on every module; the file and the materials of the lesson being edited');
  assert.equal(adb.querySelectorAll('.cxup input[type=file][multiple]').length, s.w.CED.cur.length + 1, 'one materials upload in each module, and one in the lesson being edited');
  s.w.cxSet('cur.0.ev', 'not a link'); s.w.cxSave(0); await sleep(20);
  assert.match(s.w.$('cx_err').textContent, /explanation video needs a full link/);
  s.w.cxSet('cur.0.ev', ' ' + EV + ' '); s.w.cxSave(0); await sleep(20);
  const saved = JSON.parse(s.w.localStorage.getItem('sf_cx')).list.find((x) => x.i == 2);
  assert.equal(saved.cur[0].ev, EV);
  assert.equal(s.w.cf(2).cur[0].ev, EV);
  // course 1: per-module fields
  s.w.cxEdit(1); await sleep(20);
  assert.ok(s.w.$('cx_mv0'), 'course 1 module fields');
  s.w.cxSet('mv.2', EV); s.w.cxSave(0); await sleep(20);
  assert.deepEqual(JSON.parse(s.w.localStorage.getItem('sf_cx')).list.find((x) => x.i == 1).mv, { 2: EV });
  assert.deepEqual(s.errors, []);
});

function file(name, type, size) { return { name, type, size }; }
function pick(s, path, f, accept = 'video/*') { const inp = { files: [f], value: 'x', accept }; s.w.cxUp(inp, path); return inp; }
test('uploads: wrong type and too-large files are refused; without a staff session the admin is told to log in as staff', async () => {
  const s = await admin();
  s.w.cxEdit(2); await sleep(10);
  pick(s, 'cur.0.ev', file('notes.txt', 'text/plain', 10));
  assert.match(s.pop.title, /Choose a video/);
  pick(s, 'cur.0.ev', file('big.mp4', 'video/mp4', 80 * 1048576));
  assert.match(s.pop.title, /too large \(80 MB\)/);
  pick(s, 'cur.0.ev', file('ok.mp4', 'video/mp4', 5 * 1048576));
  assert.match(s.pop.title, /Staff sign-in needed/);
});

function fakeStorage({ upErr = null, signErr = null } = {}) {
  const log = [];
  const bucket = (b) => ({
    upload: (key, f, o) => { log.push({ op: 'upload', b, key, o }); return Promise.resolve(upErr ? { error: { message: upErr } } : { data: { path: key }, error: null }); },
    createSignedUrl: (key, ttl) => { log.push({ op: 'sign', b, key, ttl }); return Promise.resolve(signErr ? { data: null, error: { message: signErr } } : { data: { signedUrl: 'https://sb.test/storage/v1/object/sign/course-media/' + key + '?token=abc' }, error: null }); },
  });
  const q = () => { const a = { select: () => a, upsert: () => a, insert: () => a, update: () => a, eq: () => a, order: () => a, limit: () => a, single: () => a, maybeSingle: () => a, then: (ok) => Promise.resolve({ data: [], error: null }).then(ok) }; return a; };
  return { log, client: { storage: { from: bucket }, from: q, rpc: () => Promise.resolve({ data: true, error: null }) } };
}
test('staff upload goes to the private course-media bucket and the lesson link becomes sbm:…', async () => {
  const s = await admin();
  const st = fakeStorage();
  s.w.sbOn = () => true; s.w.CLOUD.staff = true; s.w.sbGet = (cb) => cb(st.client);
  s.w.cxEdit(2); await sleep(10);
  pick(s, 'cur.0.ls.0.url', file('Intro Deck (v2).PPTX', '', 2 * 1048576), '.ppt,.pptx,.pdf,application/pdf');
  await sleep(30);
  const up = st.log.find((x) => x.op == 'upload');
  assert.equal(up.b, 'course-media');
  assert.match(up.key, /^c2\/[a-z0-9]+-intro-deck-v2-\.pptx$/);
  assert.equal(up.o.contentType, 'application/vnd.openxmlformats-officedocument.presentationml.presentation');
  assert.equal(s.w.CED.cur[0].ls[0].url, 'sbm:' + up.key);
  assert.match(s.pop.title, /Uploaded/);
  // a missing bucket gives a clear message
  const s2 = await admin(); const st2 = fakeStorage({ upErr: 'Bucket not found' });
  s2.w.sbOn = () => true; s2.w.CLOUD.staff = true; s2.w.sbGet = (cb) => cb(st2.client);
  s2.w.cxEdit(2); await sleep(10);
  pick(s2, 'cur.0.ev', file('a.mp4', 'video/mp4', 1000)); await sleep(30);
  assert.match(s2.pop.text, /File storage is not set up/);
});

test('learners play uploaded files through a signed link; without access they see a lock message', async () => {
  for (const denied of [false, true]) {
    const s = await loadSite({ url: 'https://site.test/#learn', storage: learner([2]) });
    const st = fakeStorage({ signErr: denied ? 'Object not found' : null });
    s.w.sbOn = () => true; s.w.sbGet = (cb) => cb(st.client);
    s.w.cf(2).cur[0].ev = 'sbm:c2/abc-explain.mp4';
    const first = s.w.mods(s.w.cf(2)).find((m) => m.cmi === 0).ls[0];
    await open(s, 2, first.id); await sleep(60);
    if (!denied) {
      assert.equal(st.log[0].key, 'c2/abc-explain.mp4'); assert.equal(st.log[0].ttl, 3600);
      assert.match(s.w.document.querySelector('#lw video').getAttribute('src'), /^https:\/\/sb\.test\/storage\/v1\/object\/sign\/course-media\/c2\/abc-explain\.mp4\?token=/);
    } else {
      assert.equal(s.w.document.querySelector('#lw video'), null);
      assert.match(s.w.$('lw').textContent, /opens only for enrolled learners/);
    }
    assert.deepEqual(s.errors, []);
  }
});

/* ---------- view-only protection ---------- */
test('videos are wrapped with a watermark, no download / PiP / native full screen, and shortcuts are blocked', async () => {
  const s = await loadSite({ url: 'https://site.test/#learn', storage: learner([2]) });
  s.w.cf(2).cur[0].ev = EV;
  const first = s.w.mods(s.w.cf(2)).find((m) => m.cmi === 0).ls[0];
  await open(s, 2, first.id); await sleep(80);
  const v = s.w.document.querySelector('#lw video');
  assert.ok(v.parentNode.classList.contains('ptw'));
  assert.match(v.getAttribute('controlslist'), /nodownload/); assert.match(v.getAttribute('controlslist'), /nofullscreen/);
  assert.ok(v.hasAttribute('disablepictureinpicture')); assert.ok(v.hasAttribute('disableremoteplayback'));
  const wm = v.parentNode.querySelector('.wm');
  assert.ok(wm && wm.textContent.includes(EM), 'watermark shows the learner email');
  assert.ok(v.parentNode.querySelector('.ptfs'), 'own full-screen button keeps the watermark');
  for (const k of [{ key: 's', ctrlKey: true }, { key: 'p', ctrlKey: true }, { key: 'u', ctrlKey: true }, { key: 'I', ctrlKey: true, shiftKey: true }, { key: 'F12' }]) {
    const e = new s.w.KeyboardEvent('keydown', { ...k, bubbles: true, cancelable: true });
    s.w.document.dispatchEvent(e);
    assert.ok(e.defaultPrevented, 'blocked ' + JSON.stringify(k));
  }
  const ctx = new s.w.MouseEvent('contextmenu', { bubbles: true, cancelable: true });
  v.dispatchEvent(ctx); assert.ok(ctx.defaultPrevented, 'no right-click menu on the video');
  // window in the background → media blurred and paused; back → clear
  let paused = 0; v.pause = () => { paused++; }; Object.defineProperty(v, 'paused', { value: false, configurable: true });
  s.w.dispatchEvent(new s.w.Event('blur')); await sleep(10);
  assert.ok(s.w.document.body.classList.contains('pt-hide')); assert.equal(paused, 1);
  s.w.dispatchEvent(new s.w.Event('focus'));
  assert.ok(!s.w.document.body.classList.contains('pt-hide'));
  assert.deepEqual(s.errors, []);
});

test('outside My Learning the shortcuts work normally', async () => {
  const s = await loadSite({ url: 'https://site.test/#courses' });
  const e = new s.w.KeyboardEvent('keydown', { key: 's', ctrlKey: true, bubbles: true, cancelable: true });
  s.w.document.dispatchEvent(e);
  assert.equal(e.defaultPrevented, false);
});

test('a lesson saved as slides whose file is a video plays as a video, not an empty slide box', async () => {
  const s = await loadSite({ url: 'https://site.test/#home' }), w = s.w, c = w.cf(14);
  const ls = [{ u: 'a1', ty: 'doc', t: 'Intro', du: '20 min', url: 'https://x.test/Intro%20one.mp4?X-Amz-Signature=abc' }, { u: 'a2', ty: 'doc', t: 'Deck', du: '', url: 'https://x.test/Deck.pptx' }];
  const m = w.cxMods(Object.assign({}, c, { cur: [{ u: 'm1', t: 'One', ls, qs: [], ev: 'https://x.test/ev.mp4' }] }))[0];
  const [, video, deck] = m.ls;
  assert.equal(video.t, 'Intro'); assert.match(video.m, /Video · 20 min/); assert.ok(!video.opt, 'a normal lesson');
  assert.match(w.cxPlayer(video), /^<video /);
  assert.equal(deck.t, 'Attached slides: Deck'); assert.match(w.cxPlayer(deck), /<iframe/);
});
