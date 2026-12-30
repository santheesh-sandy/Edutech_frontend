/* ingage EduTech – courses from Admin → Courses, shared online (server collection site_courses)
 * - Every visitor: on page load the site reads the online course list and adds / updates those courses, so a course
 *   added or edited in Admin appears for all learners. A copy is kept in the browser for a fast start.
 * - Staff signed in with the backend: every save, status change or delete in Admin → Courses is uploaded. Changes made
 *   earlier that exist only in this browser are uploaded the next time a staff member opens the Admin dashboard.
 * - Without the backend (demo mode) Admin changes stay in this browser only, as before, and the course list says so.
 * Courses written in the code (the *-course.js files) show first; the online copy (MongoDB) overrides them. MongoDB is the
 * source of truth: a course deleted there disappears for everyone (built-in ones too), and a course added in Admin that is
 * no longer in MongoDB is removed from the page and from the browser's saved copies, so it cannot come back.
 * Job & internship listings (Admin → Jobs & internships, or a course's editor) are shared the same way, in row 999999.
 * Learners who keep the site open get changes too: the list is checked again when they come back to the tab (at most
 * once a minute) and every 5 minutes.
 * Lesson videos and slides are on Amazon S3. The server sends their links only to learners enrolled in that course
 * (and to staff), as short-lived links to the backend (/api/media/…) that open the file on S3. So the list is read with
 * the learner's own sign-in, and read again when they log in or out or a new course is added to their enrolments.
 * Loaded after cloud-sync.js.
 */
(function (w) {
  'use strict';
  var CACHE = 'sf_cx_srv', TAG = 'sf_cx_tag', SYNCED = 'sf_cx_synced', JOBID = 999999, JSYNC = 'sf_jobs_synced', HACKID = 999998, HSYNC = 'sf_hack_synced';
  var S = { rows: [], known: {}, loaded: false, pushing: false, lastError: '' };
  w.COURSE_SYNC = S;
  function on() { return !!(w.sbOn && w.sbOn()); }
  function readJ(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function writeJ(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  // signature that ignores the media link tokens (they change on every read): new tokens alone do not redraw the page
  function msig(rows) { return sig(JSON.parse(JSON.stringify(rows).replace(/\/api\/media\/[^\/"]+\//g, '/api/media/T/'))); }
  function tok() { return w.CLOUD && w.CLOUD.uid || w.SBTOKEN || ''; }
  function who() { var e = {}; try { e = (w.myE && w.myE()) || {}; } catch (x) {} return tok() + '|' + Object.keys(e).sort().join(','); }
  function sig(o) { var s = JSON.stringify(o), h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return s.length + ':' + h; }
  function localList() { var x = readJ('sf_cx', null); return (x && x.list) || []; }
  // job listings changed in this browser (Admin) and their upload state
  function localJobs() { var j = readJ('sf_jobs', null), r = readJ('sf_jr', null); return j || r ? { kind: 'jobs', jobs: j || w.JOBS, jr: r || w.JR || {} } : null; }
  function jobsPending() { var o = localJobs(); return !!(o && readJ(JSYNC, '') !== sig(o)); }
  // hackathons (Admin → Hackathons) are shared the same way, in row 999998
  function localHack() { var h = readJ('sf_hack', null); return h ? { kind: 'hackathons', list: h } : null; }
  function hackPending() { var o = localHack(); return !!(o && readJ(HSYNC, '') !== sig(o)); }
  function setHack(d) {
    if (!d || !Array.isArray(d.list) || JSON.stringify(d.list) == JSON.stringify(readJ('sf_hack', []))) return false;
    writeJ('sf_hack', d.list); writeJ(HSYNC, sig({ kind: 'hackathons', list: d.list })); return true;
  }
  function setJobs(d) {
    if (!d || !Array.isArray(d.jobs)) return false;
    var same = JSON.stringify(d.jobs) == JSON.stringify(w.JOBS) && JSON.stringify(d.jr || {}) == JSON.stringify(w.JR || {});
    if (same) return false;
    if (Array.isArray(w.JOBS)) { w.JOBS.length = 0; d.jobs.forEach(function (x) { w.JOBS.push(x); }); } else w.JOBS = d.jobs.slice();
    if (d.jr && typeof d.jr == 'object') { var R = w.JR || (w.JR = {}); Object.keys(R).forEach(function (k) { delete R[k]; }); Object.keys(d.jr).forEach(function (k) { R[k] = d.jr[k]; }); }
    return true;
  }
  function isStaff() { return !!(w.CLOUD && w.CLOUD.uid && w.CLOUD.staff); }
  // a course this browser changed but has not uploaded yet: keep the local version on screen
  function pendingIds() {
    var done = readJ(SYNCED, {}), p = {};
    localList().forEach(function (o) { if (o && o.i && done[o.i] !== sig(o)) p[o.i] = 1; });
    return p;
  }

  function forgetLocal(id) {
    var x = readJ('sf_cx', null);
    if (x && Array.isArray(x.list) && x.list.some(function (o) { return o && o.i == id; })) { x.list = x.list.filter(function (o) { return !o || o.i != id; }); writeJ('sf_cx', x); if (w.MEM) w.MEM.sf_cx = x; }
    var done = readJ(SYNCED, {}); if (done[id] != null) { delete done[id]; writeJ(SYNCED, done); }
  }
  function drop(id) { var c = w.cf && w.cf(id); forgetLocal(id); if (c && w.C.indexOf(c) > -1) { w.C.splice(w.C.indexOf(c), 1); return true; } return false; }

  /* ---------- read: everyone ---------- */
  function apply(rows) {
    var C = w.C, pend = pendingIds(), changed = false;
    if (!C) return false;
    rows.forEach(function (r) {
      var id = +r.id; if (!id) return;
      // deleted in MongoDB: gone for everyone, even when this browser still has an old copy waiting to upload
      if (r.deleted && id != HACKID && id != JOBID) { if (drop(id)) changed = true; return; }
      if (pend[id]) return;
      if (id == HACKID) { if (!r.deleted && !hackPending() && setHack(r.data)) changed = true; return; }
      if (id == JOBID) { if (!r.deleted && !jobsPending() && setJobs(r.data)) changed = true; return; }
      var c = w.cf(id);
      var o = Object.assign({}, r.data || {}); o.i = id;
      // capstone projects and course 1's S3 folder (its lessons are built from it by drive-media.js)
      if (o.caps) { w.CAPS = w.CAPS || {}; w.CAPS[id] = o.caps; delete o.caps; }
      if ('mediaBase' in o) { if (w.DRIVE_MEDIA) w.DRIVE_MEDIA.s3 = o.mediaBase; delete o.mediaBase; }
      if ('mediaFiles' in o) { if (w.DRIVE_MEDIA) w.DRIVE_MEDIA.files = o.mediaFiles || null; delete o.mediaFiles; }
      S.known[id] = 1; // its start date is known now (course-start.js)
      if (c) { Object.assign(c, o); changed = true; }
      else if (o.t && o.d) { if (!o.cx) o.cx = 1; C.push(o); changed = true; }
    });
    return changed;
  }
  // after a full answer from the server: a course added in Admin that MongoDB no longer has is removed here too
  function prune(rows) {
    var have = {}, pend = pendingIds(), changed = false;
    rows.forEach(function (r) { have[+r.id] = 1; });
    (w.C || []).slice().forEach(function (c) { if (c && c.cx && !have[c.i] && !pend[c.i] && drop(c.i)) changed = true; });
    return changed;
  }
  function refresh() {
    try { if (w.rebuildD) w.rebuildD(); if (w.render) w.render(); if (w.track) w.track(0); } catch (e) {}
    // an open course page drawn before the server's copy arrived (outline only, made-up capstones) shows the real content now;
    // only the page body is drawn again, so the learner stays where they were
    try { var cv = w.document.getElementById('cv'); if (location.hash == '#course' && cv && w.cvHtml && w.CVI) { var y = w.scrollY; cv.innerHTML = w.cvHtml(w.CVI); w.scrollTo(0, y); } } catch (e) {}
    // a learner in the middle of a test keeps their ticked answers: the page updates on their next step instead
    try { if (location.hash == '#learn' && w.renderLearn && w.US && !w.document.querySelector('#lw input[type=radio]:checked')) w.renderLearn(); } catch (e) {}
  }
  // a course the learner is enrolled in that still came with locked tests: the list was read while their new enrolment
  // was being saved on the server. Read it again shortly (a few times), so the tests open without waiting for the next check.
  function lockedMine(rows) {
    var e = {}; try { e = (w.myE && w.myE()) || {}; } catch (x) {}
    return rows.some(function (r) { return e[r.id] && r.data && !(w.courseWait && w.courseWait(r.data)) && (r.data.cur || []).some(function (m) { return (m && m.qs || []).some(function (q) { return q && q.locked; }); }); });
  }
  function recheck(rows) {
    if (!lockedMine(rows)) { S.retry = 0; return; }
    if ((S.retry || 0) >= 5) return;
    S.retry = (S.retry || 0) + 1;
    setTimeout(function () { S.etag = null; load(); }, 1500 * S.retry);
  }
  function needsCatalog() {
    if (/^#(college-registration|set-password)$/.test(location.hash)) return false;
    if (document.querySelector('#lo.on')) return false;
    try { if (sessionStorage.getItem('lms-auth-pending') === '1') return false; } catch (e) {}
    return true;
  }
  // the saved copy keeps no video links. A list without any (visitors) is saved whole, with its tag: after a reload the
  // server only says "not changed" instead of sending it again. The tag is for this caller and this build of the page.
  var build = function () { return w.document.lastModified; };
  function saveCopy(rows) {
    var full = JSON.stringify(rows), copy = full.replace(/https?:\/\/[^"]*\/api\/media\/[^"]*/g, '');
    try {
      localStorage.removeItem(TAG); localStorage.setItem(CACHE, copy);
      if (copy === full && S.etag) writeJ(TAG, { tag: S.etag, who: S.who, build: build() });
    } catch (e) {}
  }
  function savedTag() { var t = readJ(TAG, null); return t && t.who === S.who && t.build === build() && Array.isArray(readJ(CACHE, null)) ? t.tag : null; }
  function load() {
    if (!on() || !w.CFG || !w.fetch || !needsCatalog()) return;
    if (S.loading && S.who === who()) return;
    S.loading = true;
    var u = w.CFG.api.url.replace(/\/$/, '') + '/rest/v1/course-catalog';
    S.who = who();
    var my = S.seq = (S.seq || 0) + 1; // only the newest request counts (an older, signed-out answer may arrive later)
    // send the tag of the last answer: when this caller would get exactly the same list (the tag is a hash of it),
    // "304 not changed" comes back without the list
    // signed in: the login cookie goes with the request (credentials); signed out: the public key
    var hd = { apikey: w.CFG.api.key, Authorization: 'Bearer ' + w.CFG.api.key };
    var kept = S.loaded ? null : savedTag(), tag = S.loaded ? S.etag : kept;
    if (tag) hd['If-None-Match'] = tag;
    w.fetch(u, { cache: 'no-store', headers: hd, credentials: 'include' })
      .then(function (r) {
        if (r.status == 304) return r.text().then(function () { return null; }); // read the empty answer so the request ends normally
        if (!r.ok) throw new Error('HTTP ' + r.status);
        kept = null;
        S.etag = (r.headers && r.headers.get && r.headers.get('ETag')) || null;
        return r.json();
      })
      .then(function (rows) {
        // first answer of this page is "not changed": the saved copy is the server's list
        var again = rows === null && !!kept && !S.loaded;
        if (again && my === S.seq) S.etag = kept;
        if (rows === null && !again && my === S.seq) { S.at = Date.now(); recheck(S.rows || []); return; } // not changed since the last answer
        if (again) rows = readJ(CACHE, null);
        if (!Array.isArray(rows) || my !== S.seq) return;
        if (!again) rows = w.API_NAMES.rows('site_courses', rows);
        var g = msig(rows), same = g === S.sig;
        S.rows = rows; S.loaded = true; S.sig = g; S.at = Date.now();
        if (!again) saveCopy(rows);
        if (!same) { var ch = apply(rows); if (prune(rows) || ch) refresh(); }
        else apply(rows); // same courses, fresh video links: swap them in quietly (a playing video keeps playing)
        recheck(rows);
      })
      .catch(function (e) {
        if (my !== S.seq) return; S.lastError = String(e && e.message || e);
        // the server was not reachable (restarting …): the courses shown may be the locked copy from before sign-in
        if (S.rows && S.rows.length) recheck(S.rows); else { var c = readJ(CACHE, null); if (Array.isArray(c)) recheck(c); }
      })
      .finally(function () { if (my === S.seq) S.loading = false; }); // offline / table missing: the cached copy (if any) stays
  }
  // fast start from the copy saved last time, then refresh from the server
  var cached = readJ(CACHE, null);
  if (on() && Array.isArray(cached) && cached.length && apply(cached)) refresh();
  function enterPage(e) {
    if (!needsCatalog() || (w.CLOUD && w.CLOUD.pulling)) return;
    // moving between pages of the portal: the list is already here, no new request
    var moving = e && e.type == 'hashchange';
    if (!S.loaded || S.who !== who() || (!moving && Date.now() - S.at > 60000)) load();
  }
  // Wait for the session and any login overlay before choosing the catalog.
  setTimeout(enterPage, 0);
  w.addEventListener('hashchange', enterPage);
  w.addEventListener('learner-sync-complete', enterPage);
  var dialog = document.getElementById('lo');
  if (dialog && w.MutationObserver) new w.MutationObserver(function () {
    if (!dialog.classList.contains('on')) setTimeout(enterPage, 0);
  }).observe(dialog, { attributes: true, attributeFilter: ['class'] });
  w.courseSyncLoad = load;
  // learners with the site open: check again when they come back to the tab, and every 5 minutes
  try {
    w.document.addEventListener('visibilitychange', function () { if (!w.document.hidden) enterPage(); });
    w.addEventListener('focus', enterPage);
    // (the 5-minute check runs in site-live.js, which also redraws the open course page; this one runs only without it)
    if (on()) setInterval(function () { if (!w.document.hidden && !w.SITE_LIVE_POLL) load(); }, 300000);
    // logged in / out, or a course was added to "My courses": read again so the right video links come
    // (wait while the learner's data is loading after sign-in: one read with the final list of their courses, not two)
    if (on()) setInterval(function () { if (who() !== S.who && !(w.CLOUD && w.CLOUD.pulling) && needsCatalog()) load(); }, 2000);
  } catch (e) {}

  /* ---------- write: staff only ---------- */
  function toast(icon, title) { try { w.sw({ toast: true, position: 'top-end', icon: icon, title: title, timer: 2600, showConfirmButton: false }); } catch (e) {} }
  function push(quiet) {
    // an upload that never got an answer (dropped connection) must not block later saves: give it 20 seconds
    if (!on() || !isStaff() || (S.pushing && Date.now() - S.pushing < 20000)) return;
    // S.hackOnly: course-cloud.js uploads the courses and job listings itself and empties the local list afterwards. Doing
    // it here too would read the emptied list as "every course was deleted". Only the hackathons are left to this file.
    var done = S.hackOnly ? {} : readJ(SYNCED, {}), now = {}, up = [];
    (S.hackOnly ? [] : localList()).forEach(function (o) {
      if (!o || !o.i) return;
      now[o.i] = sig(o);
      if (done[o.i] !== now[o.i]) up.push({ id: +o.i, data: o, deleted: false });
    });
    Object.keys(done).forEach(function (id) { if (!now[id]) up.push({ id: +id, data: {}, deleted: true }); });
    var lj = S.hackOnly ? null : localJobs(), js = lj && sig(lj);
    if (lj && readJ(JSYNC, '') !== js) up.push({ id: JOBID, data: lj, deleted: false });
    var lh = localHack(), hs = lh && sig(lh);
    if (lh && readJ(HSYNC, '') !== hs) up.push({ id: HACKID, data: lh, deleted: false });
    if (!up.length) return;
    S.pushing = Date.now();
    w.sbGet(function (c) {
      c.from('site_courses').upsert(up).then(function (r) {
        S.pushing = false;
        if (r && r.error) { S.lastError = r.error.message; toast('error', 'Not saved online: ' + r.error.message); return; }
        if (!S.hackOnly) writeJ(SYNCED, now); if (js) writeJ(JSYNC, js); if (hs) writeJ(HSYNC, hs); S.lastError = '';
        if (!quiet) toast('success', 'Saved online – every learner now sees this');
        if (w.AT == 'crs' && w.adRender && !w.CE) w.adRender();
      }, function (e) { S.pushing = false; S.lastError = String(e && e.message || e); toast('error', 'Not saved online – check your connection'); });
    });
  }
  w.courseSyncPush = push;
  // Delete forever: the server erases the course with its modules, lessons, quiz, capstones and uploaded files
  // (DELETE /rest/v1/course-catalog). It refuses while a learner is enrolled; the course then stays here too.
  w.courseSyncDelete = function (id, cb) {
    cb = cb || function () {};
    if (!on()) return cb(null); // demo mode: the browser copy only
    var fail = function (m) {
      if (w.Swal) w.Swal.fire({ icon: 'error', title: 'Not deleted', text: m, confirmButtonText: 'OK' }); else toast('error', m);
      cb(m);
    };
    if (!isStaff()) return fail('Please log in to Admin with your staff email to delete courses.');
    w.sbGet(function (c) {
      c.from('site_courses').delete().in('id', [+id]).then(function (r) {
        if (r && r.error) return fail(r.error.message || 'The server did not delete the course.');
        forgetLocal(id); S.etag = null; toast('success', 'Deleted for every learner, with all its content'); cb(null);
      }, function () { fail('Could not reach the server. Check your internet connection; nothing was deleted.'); });
    });
  };
  ['cxSave', 'cxStatus', 'cxStartSave', 'adJobSave', 'adJobHide', 'adJobReset', 'adHackSave', 'adHackDel'].forEach(function (n) {
    var f = w[n]; if (typeof f != 'function') return;
    w[n] = function () { var r = f.apply(this, arguments); setTimeout(function () { push(false); }, 50); return r; };
  });
  // opening the Admin dashboard uploads anything that was only saved in this browser
  var _ad = w.adRender;
  if (typeof _ad == 'function') w.adRender = function () { var r = _ad.apply(this, arguments); if (isStaff()) setTimeout(function () { push(true); }, 0); return r; };
  // Admin → Courses: say where changes are saved
  var _list = w.cxList;
  if (typeof _list == 'function') w.cxList = function () {
    var note = on() && isStaff()
      ? '<div class="cx-sync ok">✅ <b>Saved online.</b> Courses you add or change here are shown to every learner.' + (Object.keys(pendingIds()).length ? ' <span class="meta">Uploading your latest changes…</span>' : '') + (S.lastError ? ' <span style="color:#b3261e">Last upload failed: ' + w.esc(S.lastError) + '</span>' : '') + '</div>'
      : '<div class="cx-sync warn">⚠️ <b>Saved in this browser only.</b> ' + (on() ? 'Log in to Admin with your staff email so learners see the courses you add or change.' : 'Connect the InGage backend (CFG.api.url) so learners see the courses you add or change.') + '</div>';
    return note + _list.apply(this, arguments);
  };
})(window);
