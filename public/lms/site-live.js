/* ingage EduTech – live updates between Admin and learners (the backend).
 *
 * 1. Learners: course changes saved in Admin appear on pages that are already open, without a reload. The page listens
 *    for changes to site_courses (live updates) and also re-reads the course list every 60 seconds while it
 *    is visible and whenever the learner comes back to the tab, so it works even where Realtime is not switched on.
 * 2. Admin: a form sent on the site (College registration, Career Readiness, Fee payment, QR payment, mentor doubt)
 *    shows up in Admin at once: a notice "New … from …" with View, and the open list refreshes itself (Realtime, plus
 *    a check every 15 seconds while Admin is open). A page is never redrawn while the admin is typing in it.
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

  var CACHE = 'sf_cx_srv';
  function readJ(k, dflt) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? dflt : v; } catch (e) { return dflt; } }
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
  function rows() { var S = w.COURSE_SYNC; return (S && Array.isArray(S.rows) && S.rows.length ? S.rows : readJ(CACHE, [])) || []; }
  function client(cb) { try { w.sbGet(cb); } catch (e) { /* offline */ } }

  /* ---------- 1. learners: course changes without a reload ---------- */
  var lastSig = '';
  function sigRows() { return rows().map(function (r) { return r.id + ':' + (r.deleted ? 1 : 0) + ':' + JSON.stringify(r.data || {}).length; }).join(','); }
  // the course page a learner has open: draw it again with the new details, at the same scroll position
  function redrawCourse() {
    try {
      var cv = d.getElementById('cv');
      if ((w.location.hash || '') != '#course' || !cv || !cv.innerHTML || !w.cvHtml || w.CVI == null || !w.cf(w.CVI)) return;
      var a = d.activeElement; if (a && cv.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
      var y = w.scrollY; cv.innerHTML = w.cvHtml(w.CVI); w.scrollTo(0, y);
    } catch (e) { /* the page is changing */ }
  }
  var pullT = null;
  function pullCourses(soon) {
    clearTimeout(pullT);
    pullT = setTimeout(function () {
      if (!w.courseSyncLoad) return;
      var S = w.COURSE_SYNC, before = S && S.sig;
      w.courseSyncLoad();
      // course-sync redraws the course lists and My Learning; the open course page and the intro video are redrawn here
      setTimeout(function () {
        lastSig = sigRows();
        if (S && S.sig && S.sig !== before) redrawCourse();
      }, 2500);
    }, soon ? 300 : 0);
  }
  // every 5 minutes (unchanged lists answer "304 not changed"), and on coming back to the tab when the last check is over a minute old
  w.SITE_LIVE_POLL = 1;
  var recent = function () { var S = w.COURSE_SYNC; return S && S.at && Date.now() - S.at < 60000; };
  setInterval(function () { if (visible()) pullCourses(); }, 300000);
  d.addEventListener('visibilitychange', function () { if (visible() && !recent()) pullCourses(); });

  /* ---------- 2. Admin: new form submissions at once ---------- */
  var KIND = { college: 'College registration', readiness: 'Career Readiness', registration: 'Fee payment', student: 'Student', batch: 'Batch', user: 'User' };
  var SRC = [
    { t: 'hub_records', cols: 'id,kind,data,created_at', label: function (r) { return (KIND[r.kind] || 'Form') + (who(r.data) ? ' from ' + who(r.data) : ''); }, open: hubOpen(function (r) { return r.kind; }) },
    { t: 'payment_requests', cols: 'id,email,course_title,created_at', label: function (r) { return 'QR payment' + (r.email ? ' from ' + r.email : '') + (r.course_title ? ' · ' + r.course_title : ''); }, open: function () { w.AT = 'qr'; } },
    { t: 'doubts', cols: 'id,question,created_at', label: function (r) { return 'Mentor doubt: ' + String(r.question || '').slice(0, 60); }, open: function () { w.AT = 'dbt'; } },
  ];
  function who(x) { x = x || {}; return String(x.name || x.college || x.full_name || x.email || '').slice(0, 60); }
  var HUBTAB = { college: 'hcol', readiness: 'hcr', registration: 'hreg' };
  function hubOpen(kindOf) { return function (r) { var k = kindOf(r); w.AT = HUBTAB[k] || w.AT; }; }
  var since = {}, ticking = false, pendingRedraw = false, startedAt = new Date().toISOString();
  function redraw() {
    if (!inAdmin() || !w.adRender) return;
    if (busyUser()) { pendingRedraw = true; return; }
    pendingRedraw = false;
    try {
      if (w.CLOUD) w.CLOUD.adT = 0;     // doubts + QR payments: reload them on this draw
      if (w.hubReload) w.hubReload();   // Career Hub lists: reload (it redraws Admin)
      else w.adRender();
    } catch (e) { /* not ready */ }
  }
  function notify(list) {
    var first = list[0], n = list.length, title = n == 1 ? '🔔 New: ' + first.text : '🔔 ' + n + ' new submissions · latest: ' + first.text;
    if (!w.Swal || (w.Swal.isVisible() && !d.querySelector('.swal2-toast'))) { if (w.console) w.console.info(title); return; }
    w.Swal.fire({ toast: true, position: 'top-end', icon: 'info', title: title, showConfirmButton: true, confirmButtonText: 'View', showCloseButton: true, timer: 12000, timerProgressBar: true, background: '#ffffff', color: '#0f1f3d', confirmButtonColor: '#12306b' })
      .then(function (r) { if (r && r.isConfirmed) { try { first.open(first.row); if (w.location.hash != '#admin') w.location.hash = '#admin'; pendingRedraw = false; if (w.hubResetView) w.hubResetView(); redraw(); } catch (e) { /* none */ } } });
  }
  function check() {
    if (ticking || !isStaff() || !visible()) return;
    ticking = true;
    var left = SRC.length, fresh = [];
    client(function (c) {
      SRC.forEach(function (s) {
        var from = since[s.t] || startedAt;
        c.from(s.t).select(s.cols).gt('created_at', from).order('created_at', { ascending: false }).limit(20).then(function (r) {
          if (r && !r.error && Array.isArray(r.data) && r.data.length) {
            since[s.t] = r.data[0].created_at;
            r.data.forEach(function (row) { fresh.push({ text: s.label(row), row: row, open: s.open, at: row.created_at }); });
          }
          done();
        }, done);
      });
    });
    function done() {
      if (--left > 0) return;
      ticking = false;
      if (!fresh.length) return;
      fresh.sort(function (a, b) { return a.at < b.at ? 1 : -1; });
      notify(fresh);
      redraw();
    }
  }
  setInterval(function () { if (inAdmin()) check(); }, 15000);
  setInterval(function () { if (pendingRedraw && !busyUser()) redraw(); }, 2000);
  d.addEventListener('visibilitychange', function () { if (visible() && inAdmin()) check(); });
  w.addEventListener('hashchange', function () { if (inAdmin()) setTimeout(check, 500); });

  /* ---------- Realtime: instant, where it is switched on ---------- */
  var live = null;
  function subscribe() {
    client(function (c) {
      if (!c || !c.channel || live) return;
      try {
        live = c.channel('ingage-live');
        live.on('postgres_changes', { event: '*', schema: 'public', table: 'site_courses' }, function () { pullCourses(true); });
        ['hub_records', 'payment_requests', 'doubts'].forEach(function (t) {
          live.on('postgres_changes', { event: 'INSERT', schema: 'public', table: t }, function () { if (isStaff()) setTimeout(check, 300); });
        });
        live.subscribe();
      } catch (e) { live = null; }
    });
  }
  // after a staff login the channel is opened again, so it uses the staff session (Realtime follows table access rules)
  if (typeof w.go == 'function') {
    var _go = w.go;
    w.go = function (s) {
      var r = _go.apply(this, arguments);
      if (s && s.role == 'a') setTimeout(function () { client(function (c) { try { if (live && c.removeChannel) c.removeChannel(live); } catch (e) { /* none */ } live = null; subscribe(); }); }, 1500);
      return r;
    };
  }
  subscribe();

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
          var f = d.getElementById('cx_iv'); if (f) { f.scrollIntoView({ block: 'center' }); f.focus(); }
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
  w.addEventListener('load', function () { hookAll(); lastSig = sigRows(); });
})(window);
