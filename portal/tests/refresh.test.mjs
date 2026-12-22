// A refresh opens the same page again (public/page-memory.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSite, sleep } from './helpers.mjs';

const email = 'r@test.in';
const learner = { sf_sess: JSON.stringify({ email, name: 'Ravi', role: 's' }), sf_enr: JSON.stringify({ [email]: { 1: { done: [], amt: 4999 }, 2: { done: [], amt: 4999 } } }) };
const admin = { sf_sess: JSON.stringify({ email, name: 'Admin', role: 'a' }) };
const note = (w) => JSON.parse(w.sessionStorage.getItem('sf_here'));

async function open(hash, storage) {
  const s = await loadSite({ url: 'https://site.test/#home', storage });
  s.w.location.hash = hash; await sleep(40);
  return s;
}
// the same browser tab, loaded again
async function refresh(s, storage) {
  s.w.dispatchEvent(new s.w.Event('pagehide'));
  const n = note(s.w), b = await loadSite({ url: 'https://site.test/' + n.hash, storage, session: { sf_here: JSON.stringify(n) } });
  await sleep(60);
  assert.deepEqual(b.errors, []);
  return b;
}

for (const tab of ['home', 'mine', 'explore', 'resume', 'jobs', 'prep', 'cert', 'alumni', 'profile']) {
  test('refresh on the dashboard page "' + tab + '" stays there', async () => {
    const a = await open('learn', learner);
    a.w.sdTab(tab); await sleep(20);
    const b = await refresh(a, learner);
    assert.equal(b.w.location.hash, '#learn');
    assert.equal(b.w.dashHere().tab, tab);
    assert.equal(b.w.dashHere().play, false);
  });
}

test('refresh in a lesson opens the same course and lesson tab', async () => {
  const a = await open('learn', learner);
  a.w.sdOpen(2); await sleep(20);
  a.w.setTab('res'); await sleep(20);
  const before = a.w.dashHere(), text = a.w.document.querySelector('#lw .ult').textContent;
  assert.equal(before.course, 2);
  const b = await refresh(a, learner), after = b.w.dashHere();
  assert.deepEqual([after.tab, after.play, after.course, after.lesson, after.lessonTab], ['mine', true, 2, before.lesson, 'res']);
  assert.equal(b.w.document.querySelector('#lw .ult').textContent, text);
});

test('refresh on a course page shows the same course, not the first one', async () => {
  const a = await open('courses', {});
  const c = a.w.C.filter((x) => !x.soon && !x.hid)[3];
  a.w.show(c.i); await sleep(30);
  const b = await refresh(a, {});
  assert.equal(b.w.location.hash, '#course');
  assert.equal(b.w.CVI, c.i);
  assert.ok(b.w.document.getElementById('cv').textContent.includes(c.t));
});

test('refresh in the dashboard on a course that is not bought keeps its details open', async () => {
  const a = await open('learn', learner), c = a.w.C.filter((x) => !x.soon && !x.hid && x.i > 2)[0];
  a.w.show(c.i); await sleep(20);
  assert.equal(a.w.dashHere().tab, 'view');
  const b = await refresh(a, learner);
  assert.equal(b.w.dashHere().view, c.i);
  assert.ok(b.w.document.querySelector('.sdview').textContent.includes(c.t));
});

for (const at of ['crs', 'dbt', 'pay', 'hcol', 'ln', 'ov']) {
  test('refresh on the Admin page "' + at + '" stays there', async () => {
    const a = await open('admin', admin);
    a.w.AT = at; a.w.adRender(); await sleep(20);
    const b = await refresh(a, admin);
    assert.equal(b.w.location.hash, '#admin');
    assert.equal(b.w.AT, at);
  });
}

test('the note is used only for the same address and the same account', async () => {
  const a = await open('learn', learner);
  a.w.sdTab('profile'); await sleep(20);
  const n = JSON.stringify(note(a.w));
  const other = { ...learner, sf_sess: JSON.stringify({ email: 'other@test.in', name: 'Other', role: 's' }) };
  const b = await loadSite({ url: 'https://site.test/#learn', storage: other, session: { sf_here: n } });
  assert.equal(b.w.dashHere().tab, 'home');
  const c = await loadSite({ url: 'https://site.test/#courses', storage: learner, session: { sf_here: n } });
  assert.equal(c.w.pageBack('dash'), undefined);
  c.w.nav('learn'); await sleep(40);
  assert.equal(c.w.dashHere().tab, 'home', 'opened from the menu: the dashboard home');
});
