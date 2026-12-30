/* ingage EduTech – live updates between Admin and learners (the backend).
 *
 * 1. Learners: course changes saved in Admin appear on pages that are already open, without a reload. The course
 *    list is checked every 5 minutes while the page is visible and whenever the learner comes back to the tab.
 * 2. Admin: a form sent on the site (College registration, mentor doubt)
 *    shows up in Admin: a notice "New … from …" with View, and the open list refreshes itself (one
 *    request a minute while Admin is open and visible). A page is never redrawn while the admin is typing in it.
 * 3. Each course can have its own intro video: Admin → Courses → Edit course → "Course intro video link" (YouTube,
 *    Vimeo, Google Drive or .mp4). It is saved with the course and plays at the top of that course's page; without a
 *    link the animated intro slides show, as before.
 * 4. Course editor → Jobs & internships: each listing of the course has "Remove this listing".
 * 5. Admin → Doubts: "Delete" on each doubt and "Clear answered" for all answered doubts (deleted in the backend too).
 * Without the backend nothing here runs. Loaded after course-cloud.js.
 */
(function (w) {
  'use strict';
  var d = w.document;
  function on() { return !!(w.sbOn && w.sbOn()); }
  if (!on()) return;

  function esc(v) { return w.esc ? w.esc(v) : String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function isAdmin() { return !!(w.US && w.US.role == 'a'); }
  function isStaff() { return isAdmin() && !!(w.CLOUD && w.CLOUD.staff); }
  function inAdmin() { return (w.location.hash || '') == '#admin'; }
  function visible() { return !d.hidden; }
  // the admin is typing or a dialog is open: do not redraw now
  function busyUser() {
    var a = d.activeElement;
    if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type != 'button') return true;
    if (a && a.isContentEditable) return true;
    try { if (w.Swal && w.Swal.isVisible() && !d.querySelector('.swal2-toast')) return true; } catch (e) { /* none */ }
    return !!w.CE; // course editor open
  }
  function client(cb) { try { w.sbGet(cb); } catch (e) { /* offline */ } }

  /* ---------- 1. learners: course changes without a reload ---------- */
  // the course page a learner has open: draw it again with the new details, at the same scroll position
  function redrawCourse() {
    try {
      var cv = d.getElementById('cv');
      if ((w.location.hash || '') != '#course' || !cv || !cv.innerHTML || !w.cvHtml || w.CVI == null || !w.cf(w.CVI)) return;
      var a = d.activeElement; if (a && cv.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
      var y = w.scrollY; cv.innerHTML = w.cvHtml(w.CVI); w.scrollTo(0, y);
    } catch (e) { /* the page is changing */ }
  }
  function pullCourses() {
    if (!w.courseSyncLoad) return;
    var S = w.COURSE_SYNC, before = S && S.sig;
    w.courseSyncLoad();
    // course-sync redraws the course lists and My Learning; the open course page and the intro video are redrawn here
    setTimeout(function () {
      if (S && S.sig && S.sig !== before) redrawCourse();
    }, 2500);
  }
  // every 5 minutes (unchanged lists answer "304 not changed"), and on coming back to the tab when the last check is over a minute old
  w.SITE_LIVE_POLL = 1;
  var recent = function () { var S = w.COURSE_SYNC; return S && S.at && Date.now() - S.at < 60000; };
  setInterval(function () { if (visible()) pullCourses(); }, 300000);
  d.addEventListener('visibilitychange', function () { if (visible() && !recent()) pullCourses(); });

  /* ---------- 2. Admin: new form submissions at once ---------- */
  // kind of form → where Admin shows it
  var KIND = { college: { tab: 'hcol', label: 'College registration from ' }, question: { tab: 'dbt', label: 'Mentor doubt: ' } };
  var since = new Date().toISOString(), askedAt = 0, ticking = false, pendingRedraw = false;
  function redraw() {
    if (!inAdmin() || !w.adRender) return;
    if (busyUser()) { pendingRedraw = true; return; }
    pendingRedraw = false;
    try {
      if (w.CLOUD) w.CLOUD.adT = 0;     // learners, payments and doubts: reload them on this draw
      if (w.hubReload) w.hubReload();   // Users, College registrations, Batches: reload (it redraws Admin)
      else w.adRender();
    } catch (e) { /* not ready */ }
  }
  function notify(list) {
    var label = function (x) { return KIND[x.kind].label + x.text; }, first = list[0], n = list.length, title = n == 1 ? '🔔 New: ' + label(first) : '🔔 ' + n + ' new submissions · latest: ' + label(first);
    if (!w.Swal || (w.Swal.isVisible() && !d.querySelector('.swal2-toast'))) { if (w.console) w.console.info(title); return; }
    w.Swal.fire({ toast: true, position: 'top-end', icon: 'info', title: title, showConfirmButton: true, confirmButtonText: 'View', showCloseButton: true, timer: 12000, timerProgressBar: true, background: '#ffffff', color: '#0f1f3d', confirmButtonColor: '#12306b' })
      .then(function (r) { if (r && r.isConfirmed) { try { w.AT = KIND[first.kind].tab; if (w.location.hash != '#admin') w.location.hash = '#admin'; pendingRedraw = false; if (w.hubResetView) w.hubResetView(); redraw(); } catch (e) { /* none */ } } });
  }
  // one request a minute while Admin is open; coming back to it asks again only after 30 seconds
  function check() {
    if (ticking || !inAdmin() || !isStaff() || !visible() || Date.now() - askedAt < 30000) return;
    ticking = true; askedAt = Date.now();
    var done = function () { ticking = false; };
    client(function (c) {
      if (!c || !c.admin) return done();
      c.admin('new-forms', { since: since }).then(function (r) {
        done();
        var list = (!r.error && r.data && r.data.data || []).filter(function (x) { return KIND[x.kind]; });
        if (!list.length) return;
        since = list[0].sentAt; // newest first
        notify(list);
        redraw();
      }, done);
    });
  }
  setInterval(check, 60000);
  setInterval(function () { if (pendingRedraw && !busyUser()) redraw(); }, 2000);
  d.addEventListener('visibilitychange', check);
  w.addEventListener('hashchange', function () { setTimeout(check, 500); });

  /* ---------- 3. course intro video (one per course) ---------- */
  // Admin → Courses → Edit course → "Course intro video link". Saved with the course (field iv), so every learner gets
  // it like any other course change. The course page plays it in place of the animated intro slides.
  function player(u, title) {
    var e = w.cxEmbed ? w.cxEmbed(u) : null;
    if (e && e.v) return '<video src="' + esc(e.v) + '" controls playsinline preload="metadata" controlslist="nodownload" style="width:100%;aspect-ratio:16/9;border-radius:14px;background:#000;display:block;margin-bottom:14px"></video>';
    if (e && e.f) return '<div style="position:relative;width:100%;aspect-ratio:16/9;border-radius:14px;overflow:hidden;background:#000;margin-bottom:14px"><iframe src="' + esc(e.f) + '" title="' + esc(title) + '" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen loading="lazy" style="position:absolute;inset:0;width:100%;height:100%;border:0"></iframe></div>';
    return '';
  }
  function isVideo(u) { var e = w.cxEmbed && u ? w.cxEmbed(u) : null; return !!(e && (e.f || e.v)); }
  if (typeof w.demo == 'function') {
    var _demo = w.demo;
    w.demo = function (c) {
      var u = c && String(c.iv || '').trim();
      return (u && player(u, (c.t || 'Course') + ' – intro video')) || _demo.apply(this, arguments);
    };
  }
  // the editor field, in "1. Basic details" under the short summary
  function ivField() {
    var c = w.CED, top = d.getElementById('cx_top'); if (!c || !top || d.getElementById('cx_iv')) return;
    if (c.iv === undefined) { var o = c.i && w.cf ? w.cf(c.i) : null; c.iv = (o && o.iv) || ''; }
    var at = d.getElementById('cx_s'); if (!at || !top.contains(at)) return;
    at.insertAdjacentHTML('afterend', '<div class="cxiv" style="margin-top:12px"><label for="cx_iv">Course intro video link</label>' +
      '<input id="cx_iv" value="' + esc(c.iv) + '" placeholder="YouTube, Vimeo, Google Drive or .mp4 link (about 30 seconds)" oninput="liveIv(this.value)">' +
      '<p class="meta" style="font-size:12.5px;margin:4px 0 0">Shown at the top of this course’s page. Leave empty to show the animated intro slides.</p>' +
      '<div id="cx_ivp" style="max-width:360px;margin-top:8px">' + (c.iv ? player(c.iv, 'Preview') : '') + '</div></div>');
  }
  var ivT = null;
  w.liveIv = function (v) {
    if (w.CED) w.CED.iv = String(v || '');
    clearTimeout(ivT);
    ivT = setTimeout(function () {
      var p = d.getElementById('cx_ivp'), u = String(v || '').trim(); if (!p) return;
      p.innerHTML = !u ? '' : isVideo(u) ? player(u, 'Preview') : '<p class="meta" style="color:#b3261e;margin:0">This is not a video link. Use a YouTube, Vimeo or Google Drive link, or a link ending in .mp4.</p>';
    }, 400);
  };
  // saved with the course; a link that is not a video stops the save with a message
  function hookSave() {
    var x = w.cxExtra;
    if (typeof x == 'function' && !x.__iv) {
      var nx = function (c, o) { var r = x.apply(this, arguments); if (c && c.iv !== undefined) o.iv = String(c.iv || '').trim(); return r; };
      nx.__iv = 1; w.cxExtra = nx;
    }
    var s = w.cxSave;
    if (typeof s == 'function' && !s.__iv) {
      var ns = function () {
        var u = w.CED && String(w.CED.iv || '').trim();
        if (u && !isVideo(u)) {
          w.sw({ icon: 'warning', title: 'Check the intro video link', text: 'Use a YouTube, Vimeo or Google Drive link, or a link ending in .mp4. Or leave it empty.', confirmButtonText: 'OK' });
          var f = d.getElementById('cx_iv'); if (f) { if (w.cxTabFor) w.cxTabFor(f); f.scrollIntoView({ block: 'center' }); f.focus(); }
          return;
        }
        return s.apply(this, arguments);
      };
      ns.__iv = 1; w.cxSave = ns;
    }
  }

  /* ---------- 4. course editor: remove a job / internship listing ---------- */
  function jobOf(row) {
    var i = row.querySelector('input[oninput^="CEJ["]'); if (!i) return -1;
    var m = /^CEJ\[(\d+)\]/.exec(i.getAttribute('oninput')); return m ? +m[1] : -1;
  }
  function jobButtons() {
    d.querySelectorAll('.cxjd > .cxl').forEach(function (row) {
      if (row.querySelector('.cxjdel')) return;
      var ji = jobOf(row); if (ji < 0) return;
      row.style.position = 'relative';
      row.insertAdjacentHTML('beforeend', '<div style="display:flex;justify-content:flex-end;margin-top:8px"><button type="button" class="btn o cxjdel" style="color:#a12626;border-color:#f1c4c4" onclick="liveJobDel(' + ji + ')">🗑 Remove this listing</button></div>');
    });
  }
  w.liveJobDel = function (ji) {
    var J = w.CEJ, j = J && J[ji]; if (!j) return;
    w.Swal.fire({ icon: 'warning', title: 'Remove this listing?', html: '<b>' + esc(j[0]) + '</b><br><span style="font-size:14px">It is taken off this course. Learners stop seeing it once you save the course.</span>', showCancelButton: true, confirmButtonText: 'Remove', cancelButtonText: 'Keep', confirmButtonColor: '#b3261e' })
      .then(function (r) {
        if (!r.isConfirmed) return;
        var c = w.CED;
        if (w.CE == 1 && w.CEJR) Object.keys(w.CEJR).forEach(function (k) { w.CEJR[k] = (w.CEJR[k] || []).filter(function (x) { return x != ji; }); });
        if (c && Array.isArray(c.jobs)) c.jobs = c.jobs.filter(function (x) { return x != ji; });
        // used by no other course: hide it everywhere too (index numbers stay, so other links do not move)
        var used = (w.C || []).some(function (x) { return x.i != (c && c.i) && x.i != 1 && (x.jobs || []).indexOf(ji) > -1; }) ||
          (w.CE != 1 && w.JR && Object.keys(w.JR).some(function (k) { return (w.JR[k] || []).indexOf(ji) > -1; }));
        if (!used) j[3] = 1;
        w.adRender();
        w.sw({ toast: true, position: 'top-end', icon: 'success', title: 'Removed. Save the course to publish it.', timer: 2400, showConfirmButton: false });
      });
  };

  /* ---------- 5. Admin → Doubts: delete one doubt, or clear all answered ones ---------- */
  function keyOf(el) { // k = email + '_' + index
    var i = el.querySelector('input[id^="adr_"]'), a = el.querySelector('a[onclick^="ADE="]');
    var k = i ? i.id.slice(4) : a ? (/^ADE='([^']*)'/.exec(a.getAttribute('onclick')) || [])[1] : '';
    if (!k) return null; k = k.replace(/&amp;/g, '&'); var p = k.lastIndexOf('_');
    return p > 0 ? { e: k.slice(0, p), i: +k.slice(p + 1) } : null;
  }
  function doubtButtons() {
    if (w.AT != 'dbt' || !inAdmin()) return;
    var card = Array.prototype.filter.call(d.querySelectorAll('#adb .card'), function (c) { var b = c.querySelector('.jb > b'); return b && /Student doubts/.test(b.textContent); })[0];
    if (!card) return;
    if (!card.querySelector('.dbclr')) {
      var bar = card.querySelector('.jb .xo');
      if (bar) bar.insertAdjacentHTML('beforeend', '<button type="button" class="btn o dbclr" style="margin-left:6px;padding:6px 12px;font-size:13px;color:#a12626;border-color:#f1c4c4" onclick="liveDoubtClear()">🧹 Clear answered</button>');
    }
    Array.prototype.forEach.call(card.children, function (row) {
      if (row.querySelector('.dbdel')) return;
      var k = keyOf(row); if (!k) return;
      var head = row.querySelector('.meta'); if (!head) return;
      head.insertAdjacentHTML('afterend', ' <a class="lk dbdel" style="font-size:13px;margin-left:8px;color:#a12626;cursor:pointer" onclick="liveDoubtDel(\'' + esc(k.e).replace(/'/g, '&#39;') + '\',' + k.i + ')">Delete</a>');
    });
  }
  function doubtsOf(e) { var all = w.ld('sf_lms', {}); return ((all[e] || {}).doubts || []); }
  // deletes online first (ids), then here; a doubt not deleted online stays, so it does not come back on the next load
  function removeDoubts(list, done) {
    var ids = list.map(function (x) { return x.d.id; }).filter(Boolean), local = list.filter(function (x) { return !x.d.id; });
    var finish = function (goneIds, err) {
      var all = w.ld('sf_lms', {}), gone = {}; goneIds.forEach(function (id) { gone[id] = 1; });
      var drop = {}; local.forEach(function (x) { (drop[x.e] = drop[x.e] || {})[x.i] = 1; });
      Object.keys(all).forEach(function (e) {
        if (!all[e] || !all[e].doubts) return;
        all[e].doubts = all[e].doubts.filter(function (d, i) { return !(d.id && gone[d.id]) && !(drop[e] && drop[e][i]); });
      });
      w.sv('sf_lms', all);
      done(goneIds.length + local.length, ids.length - goneIds.length, err);
    };
    if (!ids.length) return finish([], null);
    if (!isStaff()) return finish([], 'Log in to Admin with your staff email to delete doubts.');
    client(function (c) {
      c.from('doubts').delete().in('id', ids).then(function (r) {
        if (r && r.error) return finish([], r.error.message);
        finish((r.data || []).map(function (x) { return x.id; }), null);
      }, function () { finish([], 'Could not reach the server. Check your internet connection.'); });
    });
  }
  function report(n, left, err) {
    if (w.CLOUD) w.CLOUD.adT = Date.now(); // the list just changed here: no reload over it right now
    w.adRender();
    if (left) w.sw({ icon: 'error', title: left == 1 ? 'Not deleted online' : left + ' doubts not deleted online', text: (err || 'The server did not allow it.') + ' Check that you are signed in to Admin with a staff account.', confirmButtonText: 'OK' });
    else w.sw({ toast: true, position: 'top-end', icon: 'success', title: n ? (n == 1 ? 'Doubt deleted' : n + ' doubts deleted') : 'Nothing to clear', timer: 2200, showConfirmButton: false });
  }
  w.liveDoubtDel = function (e, i) {
    var d0 = doubtsOf(e)[i]; if (!d0) return;
    w.Swal.fire({ icon: 'warning', title: 'Delete this doubt?', html: '<span style="font-size:14px">❓ ' + esc(String(d0.q || '').slice(0, 200)) + '</span><br><span style="font-size:13px;color:#6b7686">The learner no longer sees it under My doubts. This cannot be undone.</span>', showCancelButton: true, confirmButtonText: 'Delete', cancelButtonText: 'Keep', confirmButtonColor: '#b3261e' })
      .then(function (r) { if (r.isConfirmed) removeDoubts([{ e: e, i: i, d: d0 }], report); });
  };
  w.liveDoubtClear = function () {
    var all = w.ld('sf_lms', {}), list = [];
    Object.keys(all).forEach(function (e) { ((all[e] || {}).doubts || []).forEach(function (d0, i) { if (d0 && d0.a) list.push({ e: e, i: i, d: d0 }); }); });
    if (!list.length) { w.sw({ icon: 'info', title: 'No answered doubts', text: 'Only answered doubts are cleared. Open doubts stay until you reply.', confirmButtonText: 'OK' }); return; }
    w.Swal.fire({ icon: 'warning', title: 'Clear ' + list.length + ' answered doubt' + (list.length == 1 ? '' : 's') + '?', html: '<span style="font-size:14px">Open doubts (not answered yet) stay. Learners no longer see the cleared ones under My doubts. This cannot be undone.</span>', showCancelButton: true, confirmButtonText: 'Clear', cancelButtonText: 'Cancel', confirmButtonColor: '#b3261e' })
      .then(function (r) { if (r.isConfirmed) removeDoubts(list, report); });
  };

  /* ---------- hooks: after each Admin redraw ---------- */
  var mo = null;
  function extras() { try { ivField(); jobButtons(); doubtButtons(); } catch (e) { /* layout changing */ } }
  function hookAll() {
    hookSave();
    var adb = d.getElementById('adb') || d.body;
    if (!mo && w.MutationObserver && adb) { mo = new w.MutationObserver(extras); mo.observe(adb, { childList: true, subtree: true }); }
    extras();
  }
  hookAll();
  w.addEventListener('load', function () { hookAll(); });
})(window);
