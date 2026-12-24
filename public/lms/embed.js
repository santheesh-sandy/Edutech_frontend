/* InGage EduTech – learning portal shown inside the Courses page (/courses).
 * The portal (public/lms/index.html, copied by `npm run sync-lms`) is the same app as skillingwithingage.com.
 * This file only adapts it to the Courses page; the portal's data, server sync and admin features are unchanged.
 *  1. Only the course parts are shown: landing, courses, course details, log in / sign up, My Learning, Admin,
 *     internships & jobs and the AI chatbot. About, Contact, Why Us and Career links are hidden and their pages
 *     open the landing page instead. The site's own header and footer (React) stay around it.
 *  2. Learners do not see email IDs, dates or timestamps (staff in Admin still do). Slides and videos show the
 *     original file with no name watermark (embed.css); they stay view-only.
 *  3. Google / social sign-in cannot run inside a frame: it opens in the full window and comes back to /courses.
 *  4. The address bar follows the portal: /courses#learn, /courses#course-3 … can be bookmarked and shared.
 *  5. One scrollbar: this page's. At its end the scroll goes on to the site footer, and comes back the same way.
 */
(function (w) {
  'use strict';
  var d = w.document;
  var framed = (function () { try { return w.self !== w.top; } catch (e) { return true; } })();
  var HOME = '/courses';
  var OFF = { home: 1, about: 1, contact: 1, next: 1 }; // Why Us, About, Contact, Career

  /* ---------- opened on its own (not inside /courses) ---------- */
  if (!framed) {
    var q = w.location.search, back = /[?&](code|error)=/.test(q) || /access_token=|signed_in=/.test(w.location.hash) || /[?&]embedReturn=1/.test(q);
    if (!back) { w.location.replace(HOME + (w.location.hash || '')); return; }
    // back from Google / social sign-in: let the portal finish signing in here, then return to the Courses page
    var t0 = Date.now();
    (function wait() {
      var done = w.US && w.US.email, late = Date.now() - t0 > 9000;
      if (done || late) {
        // signed up from a course page ("Sign Up to Continue"): back to Registration & payment with that course picked
        if (done && w.REG_LAST != null) {
          try { sessionStorage.setItem('lms-regn', w.REG_LAST); } catch (e) { /* storage blocked */ }
          return w.location.replace('/fee-payment');
        }
        w.location.replace(HOME + (done ? '#learn' : ''));
      }
      else setTimeout(wait, 250);
    })();
    return;
  }
  d.documentElement.classList.add('emb');

  /* ---------- 1. course parts only ---------- */
  function offHash(h) { return OFF[String(h || '').replace(/^#/, '')]; }
  // hidden pages, and unknown hashes (the portal would show "Why Us" for those), open the landing page
  function guard() {
    var h = String(w.location.hash || '').replace(/^#/, '');
    if (h && (offHash(h) || !d.getElementById(h))) w.location.replace('#landing');
  }
  w.addEventListener('hashchange', guard);
  guard();
  // links to hidden pages anywhere (nav, landing buttons, chatbot answers) are hidden by embed.css; clicks on any that
  // slip through go to the landing page
  d.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('a[href^="#"]');
    if (a && offHash(a.getAttribute('href'))) { e.preventDefault(); w.location.hash = '#landing'; }
  }, true);

  /* ---------- email links: always the live site ----------
     A sign-in, sign-up or password email sent while the page runs elsewhere (localhost while testing, a preview
     address) used that address as the return link. the backend only accepts addresses on its Redirect URLs list and
     otherwise sends the learner to its Site URL (http://localhost:3000 by default), so the link "could not be reached".
     Email links now use the live site's address; the path (/set-password, /lms/index.html …) stays the same. */
  var LIVE = 'https://ingageedutech.com';
  function live(u) {
    try {
      var x = new URL(u, w.location.href);
      if (/(^|\.)ingageedutech\.com$/i.test(x.hostname) && x.protocol == 'https:') return x.href; // already the live site (www or not)
      return LIVE + x.pathname + x.search + x.hash;
    } catch (e) { return LIVE + '/'; }
  }
  w.lmsLiveLink = live;
  if (typeof w.setPwLink == 'function') { var _pw = w.setPwLink; w.setPwLink = function () { return live(_pw.apply(this, arguments)); }; }

  /* ---------- 3. social sign-in in the full window ---------- */
  var _sbGet = w.sbGet;
  if (typeof _sbGet == 'function') w.sbGet = function (cb) {
    return _sbGet.call(this, function (c) {
      if (c && c.auth && !c.__emb) {
        c.__emb = 1;
        var f = c.auth.signInWithOAuth.bind(c.auth);
        c.auth.signInWithOAuth = function (o) {
          o = o || {};
          o.options = Object.assign({}, o.options, { skipBrowserRedirect: true, redirectTo: w.location.origin + '/lms/index.html?embedReturn=1' });
          return f(o).then(function (r) { if (r && r.data && r.data.url) w.top.location.href = r.data.url; return r; });
        };
        // links in emails (confirm sign-up, reset password) always open the live site
        var su = c.auth.signUp.bind(c.auth), rp = c.auth.resetPasswordForEmail.bind(c.auth), otp = c.auth.signInWithOtp.bind(c.auth);
        c.auth.signUp = function (o) { o = o || {}; if (o.options && o.options.emailRedirectTo) o.options.emailRedirectTo = live(o.options.emailRedirectTo); return su(o); };
        c.auth.resetPasswordForEmail = function (e, o) { o = o || {}; if (o.redirectTo) o.redirectTo = live(o.redirectTo); return rp(e, o); };
        c.auth.signInWithOtp = function (o) { o = o || {}; if (o.options && o.options.emailRedirectTo) o.options.emailRedirectTo = live(o.options.emailRedirectTo); return otp(o); };
      }
      return cb(c);
    });
  };

  /* ---------- 4. address bar follows the portal ---------- */
  function syncUrl() {
    try {
      var p = w.parent, h = w.location.hash;
      if (p.location.pathname.replace(/\/$/, '') != HOME) return;
      if (p.location.hash != h) p.history.replaceState(p.history.state, '', p.location.pathname + p.location.search + (h && h != '#landing' ? h : ''));
    } catch (e) { /* other origin: leave it */ }
  }
  w.addEventListener('hashchange', syncUrl);
  syncUrl();

  /* ---------- one scrollbar ----------
     The Courses page around this frame is taller only by the site footer, and hides its scrollbar (LearningPortal.css).
     Scrolling down past the end here moves it on to the footer (browsers do that themselves). While the footer shows,
     scrolling up first moves the footer away, and any other move in here (keys, touch) brings this page back. */
  try {
    var P = w.parent, bound = false;
    var outer = function (y, how) { P.scrollTo({ top: y, behavior: how }); };
    var wheel = function (e) {
      if (e.deltaY >= 0 || e.ctrlKey || P.scrollY <= 0) return;
      e.preventDefault(); outer(P.scrollY + e.deltaY * (e.deltaMode ? 32 : 1), 'instant');
    };
    var watch = function () { // listens to the wheel only while the footer shows, so normal scrolling stays smooth
      var on = P.scrollY > 0; if (on === bound) return; bound = on;
      w[on ? 'addEventListener' : 'removeEventListener']('wheel', wheel, { passive: false });
    };
    P.addEventListener('scroll', watch, { passive: true });
    w.addEventListener('pagehide', function () { P.removeEventListener('scroll', watch); });
    w.addEventListener('scroll', function () {
      var r = d.documentElement;
      if (P.scrollY > 0 && r.scrollHeight - r.clientHeight - w.scrollY > 40) outer(0, 'smooth');
    }, { passive: true });
    w.addEventListener('hashchange', function () { if (P.scrollY > 0) outer(0, 'instant'); });
  } catch (e) { /* other origin: both scroll on their own */ }

  /* ---------- one header: the site header shows the portal menu ---------- */
  // The portal's own bar is hidden (embed.css). Its links (minus hidden pages), the Log in / Log out button and the
  // current page are sent to the Courses page, whose header (Navbar.jsx) shows them and sends clicks back.
  var sent = '';
  function report() {
    var hd = d.querySelector('body > header'), hb = d.getElementById('hb');
    var links = Array.prototype.map.call(hd ? hd.querySelectorAll('nav a[href^="#"]') : [], function (a) {
      return { href: a.getAttribute('href'), label: String(a.textContent || '').trim(), off: a.style.display == 'none' };
    }).filter(function (l) { return !l.off && l.label && !offHash(l.href); }).map(function (l) { return { href: l.href, label: l.label }; });
    var cs = [];
    try { cs = (w.cxVis ? w.cxVis() : []).filter(function (c) { return !c.hid; }).map(function (c) { return { i: c.i, t: String(c.t), c: w.catOf ? w.catOf(c) : c.d, soon: !!c.soon }; }); } catch (e) { /* not ready */ }
    var st = { type: 'lms-state', links: links, auth: hb ? String(hb.textContent || '').trim() : '', hash: w.location.hash || '#landing', courses: cs };
    var k = JSON.stringify(st);
    if (k === sent) return;
    sent = k;
    try { w.parent.postMessage(st, w.location.origin); } catch (e) { /* no parent */ }
  }
  var rq = 0;
  function later() { if (!rq) rq = setTimeout(function () { rq = 0; report(); }, 60); }
  w.addEventListener('hashchange', later);
  w.addEventListener('load', later);
  try {
    var hdr = d.querySelector('body > header');
    if (hdr) new MutationObserver(later).observe(hdr, { subtree: true, childList: true, attributes: true, characterData: true });
  } catch (e) { /* no observer */ }
  report();
  setTimeout(later, 4000); // courses published from Admin arrive a little after load

  /* ---------- 2. no email IDs, dates or timestamps for learners ---------- */
  var EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
  var DATES = [
    /\b\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?\b/g, // 2026-12-03, 2026-12-03T10:42:00Z
    /\b\d{1,2}[\/-]\d{1,2}[\/-]\d{4}\b(?:,?\s*\d{1,2}:\d{2}(?::\d{2})?\s*(?:am|pm)?)?/gi,   // 3/12/2026, 03-12-2026, 3/12/2026, 10:42 am
    /\b\d{1,2}(?:st|nd|rd|th)? (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*,? \d{4}\b/gi, // 3 Dec 2026
    /\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]* \d{1,2}(?:st|nd|rd|th)?,? \d{4}\b/gi, // Dec 3, 2026
    /\b\d{1,2}:\d{2}(?::\d{2})?\s?(?:am|pm)\b/gi,                                            // 10:42 am
    /\b\d{1,2}:\d{2}:\d{2}\b/g,                                                              // 10:42:13
  ];
  var SKIP = 'script,style,noscript,textarea,input,select,#admin,.rsm,.rsf,[contenteditable],[data-keep]';
  function student() { var u = w.US; return !(u && (u.role == 'a' || u.role == 'm')); }
  function clean(s) {
    var o = s.replace(EMAIL, '');
    DATES.forEach(function (r) { o = o.replace(r, ''); });
    if (o === s) return s;
    return o.replace(/\(\s*\)/g, '').replace(/(\s*[·|•]\s*){2,}/g, ' · ').replace(/^\s*[·|•,:]\s*|\s*[·|•,:]\s*$/g, '').replace(/\s{2,}/g, ' ');
  }
  function skip(n) { var e = n.nodeType == 1 ? n : n.parentElement; return !e || !!(e.closest && e.closest(SKIP)); }
  function scrub(root) {
    if (!root || !student() || skip(root)) return;
    if (root.nodeType == 3) { var v = clean(root.nodeValue); if (v !== root.nodeValue) root.nodeValue = v; return; }
    if (root.nodeType != 1) return;
    var it = d.createTreeWalker(root, 4, null), n, list = [];
    while ((n = it.nextNode())) list.push(n);
    list.forEach(function (t) { if (!skip(t)) { var v = clean(t.nodeValue); if (v !== t.nodeValue) t.nodeValue = v; } });
    // read-only fields that only repeat the learner's email (e.g. the profile form)
    Array.prototype.forEach.call(root.querySelectorAll ? root.querySelectorAll('input[readonly]') : [], function (i) {
      if (i.closest('#admin,.rsf,[data-keep]') || !EMAIL.test(i.value)) { EMAIL.lastIndex = 0; return; }
      EMAIL.lastIndex = 0; i.style.display = 'none';
      var l = i.previousElementSibling; if (l && l.tagName == 'LABEL') l.style.display = 'none';
    });
    // tooltips
    Array.prototype.forEach.call(root.querySelectorAll ? root.querySelectorAll('[title]') : [], function (e) {
      if (!skip(e)) { var v = clean(e.getAttribute('title')); if (v !== e.getAttribute('title')) e.setAttribute('title', v); }
    });
  }
  w.embScrub = scrub;
  var busy = false;
  function run() { busy = false; scrub(d.body); }
  try {
    new MutationObserver(function (ms) {
      if (!student()) return;
      ms.forEach(function (m) {
        if (m.type == 'characterData') scrub(m.target);
        else Array.prototype.forEach.call(m.addedNodes, function (n) { scrub(n); });
      });
      if (!busy) { busy = true; setTimeout(run, 400); } // late text set by timers (counters, etc.)
    }).observe(d.body, { childList: true, subtree: true, characterData: true });
  } catch (e) { /* very old browser: initial pass only */ }
  run();
})(window);
