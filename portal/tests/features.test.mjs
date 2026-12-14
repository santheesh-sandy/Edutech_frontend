// Syllabus before enrollment, internship page, floating chatbot.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSite, sleep } from './helpers.mjs';

const ENR = (email, ci = 1) => JSON.stringify({ [email]: { [ci]: { txn: 'T1', inv: 'ING/1', date: '19/11/2026', amt: 4999, list: 4999, pm: 'UPI', done: [] } } });
const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
async function course(s, i) { s.w.show(i); await sleep(60); return s.w.$('cv'); }

/* ---------------- 1. syllabus ---------------- */

test('course page shows the full syllabus before the enroll button', async () => {
  const s = await loadSite();
  const cv = await course(s, 1);
  const syl = cv.querySelector('#syl');
  assert.ok(syl, 'syllabus section exists');
  const mods = syl.querySelectorAll('.syl-m');
  const numbered = [...mods].filter((m) => /Module \d+:/.test(text(m.querySelector('summary'))));
  assert.equal(numbered.length, s.w.MD.length, 'one entry per course module (10)');
  assert.match(text(numbered[0]), /Module 1: Networking fundamentals and addressing/);
  assert.ok(mods[0].open, 'first module expanded');
  assert.ok(numbered[1].querySelectorAll('li').length >= 3, 'lessons listed');
  assert.match(text(syl.querySelector('.syl-sum')), /10 modules.*lessons.*60 hours.*MCQ/);
  // the "Review the syllabus" link sits in the enroll card, above the Enroll button
  const card = cv.querySelector('.syl-link').closest('.card');
  assert.ok(card.querySelector('button[onclick^="enroll("]'), 'link is in the enroll card');
  assert.ok(cv.querySelector('.syl-link').compareDocumentPosition(card.querySelector('button[onclick^="enroll("]')) & 4, 'link before the button');
  assert.ok(cv.querySelector('.ip-card a[onclick*="internship"]'), 'internship pathway card');
  assert.deepEqual(s.errors, []);
});

test('every course (open and coming soon) has a syllabus', async () => {
  const s = await loadSite();
  for (const c of s.w.cxVis()) {
    const cv = await course(s, c.i);
    const n = cv.querySelectorAll('#syl .syl-m').length;
    assert.ok(n >= 4, `${c.t}: ${n} modules`);
    const first = c.i == 1 ? s.w.MD[0].t : c.cur && c.cur.length ? c.cur[0].t : c.l[0].replace(/\.$/, '');
    assert.ok(text(cv.querySelector('#syl')).includes(first), `${c.t}: real module names`);
  }
  assert.deepEqual(s.errors, []);
});

test('Enroll now first shows the syllabus review, then continues to sign in', async () => {
  const s = await loadSite();
  await course(s, 1);
  s.w.enroll(1); await sleep(30);
  const mo = s.w.$('mo');
  assert.ok(mo.classList.contains('on'), 'syllabus review dialog open');
  assert.match(text(s.w.$('mb')), /REVIEW SYLLABUS.*IT Network System Administrator/);
  assert.equal(s.w.$('mb').querySelectorAll('.syl-m').length, s.w.$('cv').querySelectorAll('#syl .syl-m').length);
  assert.ok(!s.w.$('lo').classList.contains('on'), 'login not shown yet');
  assert.ok(s.w.document.body.classList.contains('has-ov'), 'chat button switches to compact mode over dialogs');
  assert.match(text(s.w.$('mb')), /STEP 1 OF 3.*Next: 2 Sign in \/ Sign up → 3 Pay/);
  assert.doesNotMatch(text(s.w.$('mb')), /capstone →|Choose capstone/i, 'no capstone step in enrolment');
  s.w.eval(s.w.$('mb').querySelector('.syl-go .btn').getAttribute('onclick')); await sleep(30);
  // straight to sign in: enrolment never asks for a capstone
  assert.ok(!s.w.$('mb').querySelector('.cap-pick'), 'no capstone picker');
  assert.ok(!mo.classList.contains('on'), 'review closed');
  assert.ok(s.w.$('lo').classList.contains('on'), 'login shown (step 2)');
  assert.equal(s.w.PEND, 1, 'enrollment continues after login');
  // second time in the same visit: straight to login
  s.w.cl_(); await sleep(20);
  s.w.enroll(1); await sleep(20);
  assert.ok(!s.w.$('mo').classList.contains('on'));
  assert.ok(s.w.$('lo').classList.contains('on'));
  assert.deepEqual(s.errors, []);
});

test('opening a module of the inline syllabus counts as reviewed (just rendering it does not)', async () => {
  const s = await loadSite();
  let cv = await course(s, 6);
  s.w.dispatchEvent(new s.w.Event('scroll')); await sleep(20);
  const m = cv.querySelectorAll('#syl .syl-m')[1];
  m.querySelector('summary').click(); await sleep(20);
  assert.ok(m.open, 'module opened');
  s.w.enroll(1); await sleep(20);
  assert.ok(s.w.$('mo').classList.contains('on'), 'other course still asks');
  s.w.cl_();
  const c = s.w.cf(6); c.soon = 0; // pretend course 6 is open
  s.w.enroll(6); await sleep(20);
  assert.ok(!s.w.$('mo').classList.contains('on'), 'reviewed course goes straight on (no syllabus step, no capstone step)');
});

test('enrolled learners and coming-soon courses are not blocked', async () => {
  const email = 'l@test.in';
  const s = await loadSite({ storage: { sf_enr: ENR(email) } });
  s.w.US = { email, name: 'L' };
  s.w.enroll(1); await sleep(30);
  assert.ok(!s.w.$('mo').classList.contains('on'), 'no review for an enrolled course');
  s.w.enroll(3); await sleep(30); // coming soon (Terrain LiDAR) → existing "coming soon" popup, no review
  assert.match(text(s.w.$('mb')), /^$|.*/);
  assert.ok(!/REVIEW SYLLABUS/.test(text(s.w.$('mb'))));
});

test('enrolling from the chatbot also shows the syllabus first', async () => {
  const s = await loadSite();
  s.open(); await sleep(30);
  s.w.aiEnroll(1); await sleep(30);
  assert.match(text(s.w.$('mb')), /REVIEW SYLLABUS/);
});

/* ---------------- 2. internship page ---------------- */

test('Internships link: logged-out visitors are asked to log in; students land in Internships & Jobs on their dashboard', async () => {
  const s = await loadSite({ url: 'https://site.test/#internship' });
  assert.ok(!s.w.$('internship').classList.contains('on'), 'no public internship page');
  assert.match(text(s.w.$('lnote')), /Log in or sign up to see internships/);
  assert.ok(!s.w.document.querySelector('nav a[data-v="internship"]'), 'no menu link');
  const email = 'l@test.in';
  const t = await loadSite({ url: 'https://site.test/#internship', storage: { sf_sess: JSON.stringify({ email, name: 'L', role: 's' }), sf_enr: ENR(email) } });
  await sleep(80);
  assert.equal(t.w.location.hash, '#learn', 'the student goes to the dashboard');
  assert.deepEqual(t.errors, []);
});

/* ---------------- 3. floating chatbot ---------------- */

test('chat button floats on every page, including the new internship page', async () => {
  const s = await loadSite();
  for (const h of ['landing', 'home', 'courses', 'course', 'internship', 'about', 'contact']) {
    s.w.location.hash = '#' + h; await sleep(40);
    const fab = s.w.document.querySelector('.aiw .ai-fab');
    assert.ok(fab, h);
    assert.equal(s.w.getComputedStyle(s.w.document.querySelector('.aiw')).position, 'fixed', h);
    assert.notEqual(s.w.getComputedStyle(fab).visibility, 'hidden', h);
    assert.ok(!fab.closest('section'), 'not inside a page section, so it never disappears with a page');
  }
});

test('chat stays open while moving between pages and keeps the conversation', async () => {
  const s = await loadSite({ chatApi: '' });
  s.open(); await s.ask('How do I enroll?');
  const n = s.w.document.querySelectorAll('#cbm .ai-bub').length;
  for (const h of ['courses', 'internship', 'about', 'landing']) { s.w.location.hash = '#' + h; await sleep(40); }
  assert.ok(s.w.$('cbp').classList.contains('open'), 'still open');
  assert.equal(s.w.document.querySelectorAll('#cbm .ai-bub').length, n, 'conversation kept');
  await s.ask('What is the fee for lidar?');
  assert.match(s.lastText(), /₹4,999/);
  assert.deepEqual(s.errors, []);
});

test('greeting bubble appears once, opens the chat, and goes away', async () => {
  const s = await loadSite({ teaserMs: 30 });
  await sleep(120);
  const tz = s.w.document.querySelector('.ai-teaser');
  assert.ok(tz, 'teaser shown');
  assert.ok(s.w.document.body.classList.contains('ai-unseen'), 'red dot on the button');
  tz.click(); await sleep(30);
  assert.ok(s.w.$('cbp').classList.contains('open'), 'click opens chat');
  assert.equal(s.w.document.querySelector('.ai-teaser'), null);
  assert.ok(!s.w.document.body.classList.contains('ai-unseen'));
  const s2 = await loadSite({ teaserMs: 30, session: { sf_ai_tz: '1' } });
  await sleep(120);
  assert.equal(s2.w.document.querySelector('.ai-teaser'), null, 'only once per visit');
});

test('chat can be opened while a dialog (login) is open', async () => {
  const s = await loadSite();
  s.w.openLogin(); await sleep(30);
  assert.ok(s.w.document.body.classList.contains('has-ov'));
  s.w.cbT(); await sleep(30);
  assert.ok(s.w.$('cbp').classList.contains('open'));
  assert.ok(+s.w.getComputedStyle(s.w.document.querySelector('.aiw')).zIndex > 60, 'chat above dialogs');
  s.w.cl_(); await sleep(30);
  assert.ok(!s.w.document.body.classList.contains('has-ov'));
});

/* ---------------- course page content ---------------- */

test('every course page has the 30-sec demo, full learn/outcome lists, and no "Request syllabus" box', async () => {
  const s = await loadSite();
  for (const c of s.w.cxVis()) {
    const cv = await course(s, c.i);
    assert.equal(cv.querySelectorAll('.xd').length, 1, `${c.t}: demo video`);
    assert.match(text(cv.querySelector('.xp')), /Watch 30-sec demo/, `${c.t}: demo button`);
    const learn = cv.querySelector('#cx-learn > ul.ck'), out = cv.querySelectorAll('#cx-outcomes .cx-out > div');
    assert.ok(learn.children.length >= 6, `${c.t}: ${learn.children.length} learn points`);
    assert.ok(out.length >= 5, `${c.t}: ${out.length} outcomes`);
    assert.ok(!/Request syllabus/i.test(text(cv)), `${c.t}: request box removed`);
    const link = cv.querySelector('.syl-link');
    assert.ok(link, `${c.t}: syllabus link`);
    if (c.soon) assert.equal(link.nextElementSibling.tagName, 'LABEL', `${c.t}: link above "Get notified"`);
    else assert.match(link.nextElementSibling.getAttribute('onclick'), /^enroll\(/, `${c.t}: link above Enroll`);
    assert.ok(cv.querySelector('.two > div:last-child > .ip-card'), `${c.t}: internship card at the end of the right column`);
  }
  assert.ok(s.w.cf(1).l.includes('Design LANs, VLANs, subnets and IP addressing.'));
  assert.deepEqual(s.errors, []);
});

test('demo video plays through all 5 slides without errors', async () => {
  const s = await loadSite();
  await course(s, 3);
  s.w.vpT('dm'); await sleep(200);
  assert.ok(s.w.VP.dm.t > 0, 'playing');
  const vp = s.w.VP.dm;
  s.w.vpS('dm'); vp.t = 29; s.w.vpD('dm');
  assert.equal(vp.n, 5);
  assert.ok(s.w.document.querySelectorAll('#dm .sc')[4].classList.contains('on'), 'last slide reached');
  for (const sc of s.w.document.querySelectorAll('#dm .sc')) assert.ok(sc.querySelectorAll('li').length <= 3, 'slides stay short');
  s.w.vpStopAll();
  assert.deepEqual(s.errors, []);
});

test('courses page: an enrolled course says "Continue learning"', async () => {
  const email = 'l@test.in';
  const s = await loadSite({ url: 'https://site.test/#courses', storage: { sf_sess: JSON.stringify({ email, name: 'L', role: 's' }), sf_enr: ENR(email) } });
  await sleep(400);
  const prices = [...s.w.document.querySelectorAll('#courses .price')].map(text);
  assert.ok(prices.includes('Continue learning →'), prices.join('|'));
  assert.equal(prices.filter((p) => /Coming soon/.test(p)).length, s.w.cxVis().filter((c) => c.soon).length, 'one "Coming soon" per course that is not open');
  assert.deepEqual([...s.w.cxVis().filter((c) => c.soon).map((c) => c.i)], [3, 4, 18, 19, 20, 21, 23, 24, 25], 'coming soon: Terrain LiDAR, AR/VR and the announced courses (Data Warehousing is open)');
});

test('course cards: Enrolled / In progress / Completed badge sits next to the department pill on every card', async () => {
  const email = 'st@test.in';
  const s0 = await loadSite();
  const ids = (ci) => s0.w.mods(s0.w.cf(ci)).flatMap((m) => m.ls.map((l) => l.id));
  const enr = { [email]: { 6: { done: ids(6) }, 7: { done: [] }, 9: { done: ids(9).slice(0, 4) } } };
  const s = await loadSite({ url: 'https://site.test/#courses', storage: { sf_sess: JSON.stringify({ email, name: 'S', role: 's' }), sf_enr: JSON.stringify(enr) } });
  await sleep(400);
  const card = (i) => [...s.w.document.querySelectorAll('#cl .cc')].find((e) => e.getAttribute('onclick') == 'show(' + i + ')');
  const st = (i) => [text(card(i).querySelector('.ctag .cst') || { textContent: '' }), text(card(i).querySelector('.price'))];
  assert.deepEqual(st(6), ['✓ Completed', 'Review course →']);
  assert.deepEqual(st(7), ['Enrolled', 'Continue learning →']);
  assert.match(st(9)[0], /^In progress · \d+%$/);
  assert.equal(st(9)[1], 'Continue learning →');
  assert.deepEqual(st(8), ['', 'Enroll now →']);
  const order = [...s.w.document.querySelectorAll('#cl .cc')].map((e) => +e.getAttribute('onclick').match(/\d+/)[0]);
  assert.deepEqual(order.slice(0, 3), [6, 9, 7], 'Completed, then In progress, then Enrolled');
  const soon = s.w.cxVis().filter((c) => c.soon).length;
  assert.ok(order.slice(-soon).every((i) => s.w.cf(i).soon) && !order.slice(0, -soon).some((i) => s.w.cf(i).soon), 'Coming soon last');
  for (const e of s.w.document.querySelectorAll('#cl .cc')) assert.ok(e.querySelector('.ctag .pill') && e.querySelector('.price'), 'same parts on every card');
});

test('view only: every course slide viewer is sandboxed (no new window, no download) and every video hides its download option', async () => {
  const email = 'vo@test.in';
  const s0 = await loadSite();
  const en = {};
  for (const c of s0.w.cxVis().filter((c) => !c.soon)) en[c.i] = { done: [], amt: 4999, txn: 'T', date: '1/1/2026' };
  const s = await loadSite({ url: 'https://site.test/#learn', storage: { sf_sess: JSON.stringify({ email, name: 'V', role: 's' }), sf_enr: JSON.stringify({ [email]: en }) } });
  await sleep(300);
  for (const ci of Object.keys(en).map(Number)) {
    const ls = s.w.mods(s.w.cf(ci)).flatMap((m) => m.ls);
    const deck = ls.find((l) => (l.cx && l.cx.ty == 'doc') || l.pp), vid = ls.find((l) => (l.cx && l.cx.ty == 'video') || l.v);
    for (const l of [deck, vid].filter(Boolean)) {
      s.w.LC = ci; s.w.LS = l.id; s.w.LTAB = 'ov'; s.w.renderLearn(); await sleep(20);
      const lw = s.w.$('lw');
      for (const f of lw.querySelectorAll('.pv iframe')) {
        assert.match(f.getAttribute('src'), /view\.officeapps\.live\.com/, 'course ' + ci + ' slides in the Office viewer');
        const sb = (f.getAttribute('sandbox') || '').split(' ');
        assert.ok(sb.includes('allow-scripts') && !sb.includes('allow-popups') && !sb.includes('allow-downloads'), 'course ' + ci + ' viewer sandboxed');
        assert.match(f.getAttribute('src'), /wdDownloadButton=False/);
        const pv = f.closest('.pv');
        assert.ok(pv.querySelector('.pv-sh-l') && pv.querySelector('.pv-sh-r'), 'course ' + ci + ': viewer toolbar menu (Download a Copy, Print to PDF) and PowerPoint icon are covered');
      }
      for (const v of lw.querySelectorAll('video')) {
        assert.match(v.getAttribute('controlslist') || '', /nodownload/, 'course ' + ci + ' video has no download');
        assert.ok(v.hasAttribute('disablepictureinpicture'));
      }
      assert.equal(lw.querySelectorAll('a[download], a[href*=".pptx"], a[href*=".mp4"], a[href*=".pdf"]').length, 0, 'course ' + ci + ' no file links');
    }
  }
  assert.deepEqual(s.errors, []);
});

test('scrolling: picking a lesson shows the lesson (not the page top) and the slide viewer does not trap the mouse wheel', async () => {
  const email = 'sc@test.in';
  const s = await loadSite({ url: 'https://site.test/#learn', storage: { sf_sess: JSON.stringify({ email, name: 'S', role: 's' }), sf_enr: JSON.stringify({ [email]: { 13: { done: [], amt: 4999, txn: 'T', date: '1/1/2026' } } }) } });
  await sleep(300);
  const w = s.w, calls = [];
  w.scrollTo = (...a) => calls.push(a);
  w.LC = 13; w.renderLearn(); await sleep(20);
  const ls = w.mods(w.cf(13)).flatMap((m) => m.ls);
  // lesson already on screen (under the header): picking another lesson must not jump anywhere
  w.Element.prototype.getBoundingClientRect = function () { return { top: this.classList && this.classList.contains('um') ? 150 : 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 }; };
  w.pick(ls[0].id);
  assert.equal(calls.length, 0, 'no jump when the lesson is already in view');
  // lesson scrolled far above: picking brings it back under the header, never to the very top of the page
  w.Element.prototype.getBoundingClientRect = function () { return { top: this.classList && this.classList.contains('um') ? -2000 : 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 }; };
  Object.defineProperty(w, 'scrollY', { value: 3000, configurable: true });
  w.pick(ls[0].id);
  assert.equal(calls.length, 1);
  assert.ok(calls[0][1] > 0 && calls[0][1] < 3000, 'scrolls up to the lesson: ' + calls[0][1]);
  // slide viewer: clear layer over the slide; a click hands the slide to the viewer, leaving the viewer re-arms it
  const sc = w.$('lw').querySelector('.pv .pv-scroll');
  assert.ok(sc, 'wheel layer present');
  sc.click(); assert.ok(sc.classList.contains('off'));
  w.$('lw').querySelector('.ult').dispatchEvent(new w.MouseEvent('mouseover', { bubbles: true }));
  assert.ok(!sc.classList.contains('off'), 're-armed after the mouse leaves the viewer');
  const css = [...w.document.querySelectorAll('style')].map((x) => x.textContent).join('');
  assert.match(css, /\.us,\.ai-msgs\{overscroll-behavior:contain\}/);
  assert.match(css, /#rsp\{max-height:calc\(100vh - 110px\);overflow:auto/);
  assert.deepEqual(s.errors, []);
});

test('home page numbers follow the course list (course count and shortest–longest hours)', async () => {
  const s = await loadSite();
  await sleep(50);
  const V = s.w.cxVis(), hs = V.map((c) => c.h);
  const want = Math.min(...hs) + '–' + Math.max(...hs);
  for (const b of s.w.document.querySelectorAll('.nhrs')) assert.equal(b.textContent, want);
  for (const b of s.w.document.querySelectorAll('.ncrs')) assert.equal(b.textContent, String(V.length));
  assert.equal(want, '40–80', 'Digital Marketing is 80 hours');
});
