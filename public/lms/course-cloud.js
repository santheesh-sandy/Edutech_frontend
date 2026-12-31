/* ingage EduTech – Admin → Courses saved straight to the backend (collection site_courses).
 *
 * Why: Admin could be opened without a server staff session (an in-page admin password, or a session that had ended
 * while the browser still remembered "Admin"). Every course change then stayed in this browser's localStorage (sf_cx)
 * and the upload step skipped it, so learners never saw it ("Saved in this browser only").
 *
 * Now, when the backend is on (CFG.api):
 * - Admin needs a server staff account (server sign-in + a row in staff, verified by the server). The
 *   in-page admin passwords are not accepted, and a remembered Admin login without a live staff session is ended.
 * - Save, status change and delete in Admin → Courses (and job listings) are written to site_courses at once, with a
 *   "Saving online…" state, then a success message or an error with Retry. Each change is merged onto the course's
 *   current row on the server, so fields that were not edited (cover image, extra keys) are kept.
 * - The browser keeps nothing as the course store: a change stays in localStorage only while it has not reached the
 *   server (outbox after an error), is shown only to that admin, and is listed with Retry / Discard.
 * - Course changes that earlier versions kept in this browser only are not lost: the course list offers to upload them.
 * - Learners read site_courses on every page load, when they come back to the tab, and every 5 minutes (course-sync).
 * Without the backend (demo mode) nothing here runs and Admin keeps saving in the browser, as before.
 * Loaded after flow.js.
 */
(function (w) {
  'use strict';
  var d = w.document;
  var TABLE = 'site_courses', JOBID = 999999;
  var K = { cx: 'sf_cx', del: 'sf_cx_del', jobs: 'sf_jobs', jr: 'sf_jr', synced: 'sf_cx_synced', jsynced: 'sf_jobs_synced', cache: 'sf_cx_srv' };
  var V = { state: 'idle', why: '', uid: null, at: 0 }; // staff check: idle | checking | ok | no | offline
  var busy = false;
  w.COURSE_CLOUD = V;

  function on() { return !!(w.sbOn && w.sbOn()); }
  if (!on()) return;

  /* ---------- small helpers ---------- */
  function readJ(k, dflt) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? dflt : v; } catch (e) { return dflt; } }
  function writeJ(k, v) { try { if (w.sv) w.sv(k, v); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage full */ } }
  function drop(k) { try { localStorage.removeItem(k); } catch (e) { /* blocked */ } try { if (w.MEM) delete w.MEM[k]; } catch (e) { /* none */ } }
  function sig(o) { var s = JSON.stringify(o), h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return s.length + ':' + h; } // same as course-sync
  function list() { var x = readJ(K.cx, null); return (x && Array.isArray(x.list)) ? x.list : []; }
  function setList(l) { var x = readJ(K.cx, null) || {}; x.list = l; if (l.length) writeJ(K.cx, x); else drop(K.cx); }
  function dels() { var x = readJ(K.del, []); return Array.isArray(x) ? x : []; }
  function setDels(a) { if (a.length) writeJ(K.del, a); else drop(K.del); }
  function localJobs() { var j = readJ(K.jobs, null), r = readJ(K.jr, null); return j || r ? { kind: 'jobs', jobs: j || w.JOBS, jr: r || w.JR || {} } : null; }
  function isAdmin() { return !!(w.US && w.US.role == 'a'); }
  function esc(v) { return w.esc ? w.esc(v) : String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function pendingCount() { return list().length + dels().length + (localJobs() ? 1 : 0); }
  function sw(o) { return w.sw ? w.sw(o) : Promise.resolve({ isConfirmed: true }); }
  function toast(icon, title) { sw({ toast: true, position: 'top-end', icon: icon, title: title, timer: 2600, showConfirmButton: false }); }
  function loading(title) {
    if (w.Swal) w.Swal.fire({ title: title, allowOutsideClick: false, allowEscapeKey: false, showConfirmButton: false, background: '#ffffff', color: '#0f1f3d', didOpen: function () { w.Swal.showLoading(); } });
  }
  function closeLoading() { try { if (w.Swal && w.Swal.isLoading && w.Swal.isLoading()) w.Swal.close(); } catch (e) { /* none */ } }
  // the server client, or an error after 20 s (library blocked or offline)
  function client(cb, fail) {
    var done = false, t = setTimeout(function () { if (!done) { done = true; fail({ message: 'Could not reach the server. Check your internet connection.' }); } }, 20000);
    try { w.sbGet(function (c) { if (done) return; done = true; clearTimeout(t); cb(c); }); } catch (e) { done = true; clearTimeout(t); fail(e); }
  }
  function redrawAdmin() { try { if ((w.location.hash || '') == '#admin' && w.adRender && !w.CE) w.adRender(); } catch (e) { /* not ready */ } }

  /* ---------- 1. Admin = the backend staff only ---------- */
  // in-page admin passwords (CFG.admin / CFG.admins "pass") are not accepted; usernames linked to a staff email still work
  w.isAdm = function () { return false; };

  function demote(msg) {
    V.state = 'no'; V.why = msg || '';
    if (!isAdmin()) return;
    w.US = null; try { w.sv('sf_sess', null); } catch (e) { /* none */ }
    if (w.CLOUD) { w.CLOUD.staff = false; }
    try { if (w.upd) w.upd(); } catch (e) { /* none */ }
    if ((w.location.hash || '') == '#admin' && w.route) {
      w.route();
      setTimeout(function () {
        try { if (w.step) w.step(5); if (msg && w.err) w.err(msg); } catch (e) { /* none */ }
      }, 0);
    } else if (msg) toast('info', msg);
  }
  // the role saved in this browser follows the server
  function setRole(role) {
    var t = w.STF && w.STF[role], co = role === 'coordinator' ? 1 : 0;
    if (!t || !isAdmin() || ((w.US.co || 0) === co && w.US.ttl === t[1])) return;
    w.US.co = co; w.US.ttl = t[1];
    try { w.sv('sf_sess', w.US); } catch (e) { /* none */ }
  }
  // check that the signed-in admin has a live server session and is staff
  function verify(cb) {
    cb = cb || function () {};
    if (V.state == 'checking') { V.wait = (V.wait || []).concat(cb); return; }
    V.state = 'checking'; V.wait = [cb];
    function end(state, why) {
      V.state = state; V.why = why || ''; V.at = Date.now();
      var q = V.wait || []; V.wait = [];
      if (state == 'ok' && w.CLOUD) w.CLOUD.staff = !(w.US && w.US.co); // a coordinator reads Admin → Ambassadors only
      if (state == 'no') demote(why);
      q.forEach(function (f) { try { f(state == 'ok'); } catch (e) { /* none */ } });
      if (state === 'ok' || w.AT === 'crs') redrawAdmin();
    }
    client(function (c) {
      c.auth.getSession().then(function (r) {
        var ses = r && r.data && r.data.session;
        if (!ses || !ses.user) return end('no', 'Please log in to Admin with your staff email to manage courses.');
        V.uid = ses.user.id;
        // A restored session comes from local storage. Confirm it with the current cookie.
        c.auth.getUser().then(function (s) {
          var account = s && s.data && s.data.user;
          if (account && account.id === ses.user.id && account.isStaff === true) {
            if (w.CLOUD && !w.CLOUD.uid) w.CLOUD.uid = ses.user.id;
            setRole(account.role);
            return end('ok');
          }
          if (s && s.error && s.error.status !== 401 && s.error.status !== 403) return end('offline', 'Could not check your staff account: ' + s.error.message);
          try { c.auth.signOut(); } catch (e) { /* none */ }
          end('no', 'This account is not set up as ingage staff yet. Ask the site owner to add it.');
        }, function () { end('offline', 'Could not reach the server. Check your internet connection.'); });
      }, function () { end('offline', 'Could not reach the server. Check your internet connection.'); });
    }, function (e) { end('offline', e && e.message); });
  }
  function staffOk() { return V.state == 'ok' && !!(w.CLOUD && w.CLOUD.staff); }
  // run fn only for verified staff (checks first when needed)
  function asStaff(fn) {
    if (staffOk()) return fn();
    loading('Checking your staff login…');
    verify(function (ok) {
      closeLoading();
      if (ok) return fn();
      if (V.state == 'offline') sw({ icon: 'error', title: 'Not saved', text: (V.why || 'Could not reach the server.') + ' Your change was not saved. Try again.', confirmButtonText: 'OK' });
      // state "no": demote() already sent the admin to the Admin login with the reason
    });
  }
  // a fresh staff login (staffSignIn) or a learner signing in: check again; a session that ends while in Admin logs out
  try {
    client(function (c) {
      c.auth.onAuthStateChange(function (ev, ses) {
        if (!ses && isAdmin()) {
          if (ev == 'SIGNED_OUT') { V.state = 'idle'; demote('Your staff session has ended. Please log in again.'); }
          else checkNow(); // no session when the page opened: verify() says to log in with the staff email
        }
        else if (ses && isAdmin() && V.state != 'checking' && (V.state != 'ok' || V.uid != ses.user.id)) verify();
      });
    }, function () { /* offline: checked again before every save */ });
  } catch (e) { /* none */ }
  function checkNow() { if (isAdmin() && V.state != 'checking' && (V.state != 'ok' || Date.now() - V.at > 600000)) verify(); }
  w.addEventListener('hashchange', function () { if ((w.location.hash || '') == '#admin') setTimeout(checkNow, 0); });
  // Staff password login just verified this session. Restored sessions still use verify().
  if (typeof w.go == 'function') {
    var _go = w.go;
    w.go = function (s) {
      var C = w.CLOUD;
      if (s && s.role === 'a') {
        if (C && C.staff && C.uid && C.verifiedLogin === C.uid) {
          V.uid = C.uid; V.state = 'ok'; V.why = ''; V.at = Date.now();
        } else { V.state = 'idle'; setTimeout(checkNow, 0); }
      }
      return _go.apply(this, arguments);
    };
  }

  /* ---------- 2. existing browser-only course changes: keep them, never lose them ---------- */
  (function migrate() {
    var syn = readJ(K.synced, {}), keep = [], ids = {};
    // a change that earlier versions already uploaded (same signature) is on the server: drop the browser copy
    list().forEach(function (o) { if (!o || !o.i) return; ids[o.i] = 1; if (syn[o.i] !== sig(o)) keep.push(o); });
    // a course deleted here after the last upload, but never deleted online
    var del = dels();
    Object.keys(syn).forEach(function (id) { if (!ids[id] && del.indexOf(+id) < 0) del.push(+id); });
    var lj = localJobs(), js = readJ(K.jsynced, '');
    if (lj && js && js === sig(lj)) { drop(K.jobs); drop(K.jr); }
    if (keep.length != list().length) setList(keep);
    setDels(del);
    // course-sync compares against these: with them empty, everything left in the outbox counts as "not uploaded"
    drop(K.synced); drop(K.jsynced);
  })();
  // course-sync's own uploader is replaced by the one below (it only ran for staff, quietly, after the change)
  if (w.COURSE_SYNC) w.COURSE_SYNC.hackOnly = true;

  /* ---------- 3. write: straight to the backend ---------- */
  function friendly(err) {
    var m = String((err && (err.message || err.error_description)) || err || 'Unknown error'), code = err && err.code;
    if (code == '42501' || /row-level security|permission denied|not allowed/i.test(m)) return 'Your account is not allowed to change courses. Ask the site owner to add it to the staff list.';
    if (/jwt|token|expired|auth/i.test(m)) return 'Your staff session has ended. Please log in again.';
    if (/fetch|network|failed to|timeout|connect/i.test(m)) return 'Could not reach the server. Check your internet connection.';
    if (/payload|too large|413/i.test(m)) return 'This course is too large to save (often a big cover image or uploaded file). Use a smaller image or a link.';
    return m;
  }
  function updateCache(rows) {
    var S = w.COURSE_SYNC, all = (S && Array.isArray(S.rows) && S.rows.length ? S.rows : readJ(K.cache, [])) || [], by = {};
    all.forEach(function (r) { by[r.id] = r; });
    rows.forEach(function (r) { by[r.id] = { id: r.id, data: r.data, deleted: r.deleted }; });
    var out = Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return a.id - b.id; });
    if (S) { S.rows = out; S.sig = null; S.lastError = ''; }
    try { localStorage.setItem(K.cache, JSON.stringify(out)); } catch (e) { /* storage full: next load refetches */ }
  }
  // upload everything in the outbox; opt.jobsReset: delete the shared job listings (back to the defaults)
  function upload(opt, done) {
    opt = opt || {}; done = done || function () {};
    if (busy) { setTimeout(function () { upload(opt, done); }, 400); return; }
    // opt.only: just what one Admin action changed (older changes waiting here are sent with "Save online now" only)
    var only = opt.only;
    var items = list().filter(function (o) { return o && o.i && (!only || only.ids[o.i]); });
    var del = dels().filter(function (id) { return !only || (only.dels || []).indexOf(id) > -1; });
    var lj = !only || only.jobs ? localJobs() : null;
    if (!items.length && !del.length && !lj && !opt.jobsReset) { done(true); return; }
    busy = true;
    loading(opt.title || 'Saving online…');
    var sent = { items: items.map(function (o) { return [o.i, sig(o)]; }), del: del.slice(), jobs: lj ? sig(lj) : '' };
    function fail(err) {
      busy = false; closeLoading();
      var why = friendly(err);
      if (/session has ended/.test(why)) { demote(why); done(false); return; }
      redrawAdmin();
      sw({ icon: 'error', title: 'Not saved online', text: why + ' Learners still see the previous version. Your change is kept on this computer only until it is saved.', showCancelButton: true, confirmButtonText: 'Retry', cancelButtonText: 'Later' })
        .then(function (r) { if (r && r.isConfirmed) upload(opt, done); else done(false); });
    }
    client(function (c) {
      var ids = items.map(function (o) { return +o.i; }).concat(del).concat(lj || opt.jobsReset ? [JOBID] : []);
      c.from(TABLE).select().in('id', ids).then(function (q) {
        if (q && q.error) return fail(q.error);
        // a deleted row's old data is never mixed into a course saved under that id
        var srv = {}, gone = {};
        ((q && q.data) || []).forEach(function (r) { if (r.deleted) gone[r.id] = r.data || {}; else srv[r.id] = r.data || {}; });
        del.forEach(function (id) { if (!srv[id] && gone[id]) srv[id] = gone[id]; });
        var rows = [];
        items.forEach(function (o) { var id = +o.i; rows.push({ id: id, data: Object.assign({}, srv[id] || {}, o, { i: id }), deleted: false }); });
        // deleted courses keep their data on the server (deleted = true), so a delete can be undone there
        del.forEach(function (id) { if (!items.some(function (o) { return +o.i == id; })) rows.push({ id: id, data: srv[id] || {}, deleted: true }); });
        if (opt.jobsReset) rows.push({ id: JOBID, data: srv[JOBID] || {}, deleted: true });
        else if (lj) rows.push({ id: JOBID, data: lj, deleted: false });
        c.from(TABLE).upsert(rows).then(function (r) {
          if (r && r.error) return fail(r.error);
          if (!r || !Array.isArray(r.data) || r.data.length < rows.length) return fail({ message: 'The server did not confirm the save. Your account may not be allowed to change courses.', code: '42501' });
          // saved: remove what was sent from the outbox (a change made meanwhile stays for the next upload)
          var sentSig = {}; sent.items.forEach(function (p) { sentSig[p[0]] = p[1]; });
          setList(list().filter(function (o) { return sentSig[o.i] !== sig(o); }));
          setDels(dels().filter(function (id) { return sent.del.indexOf(id) < 0; }));
          var now = localJobs();
          if (opt.jobsReset || (now && sig(now) === sent.jobs)) { drop(K.jobs); drop(K.jr); }
          updateCache(rows);
          busy = false; closeLoading();
          toast('success', opt.ok || 'Saved online – every learner now sees this');
          redrawAdmin();
          done(true);
        }, fail);
      }, fail);
    }, fail);
  }
  // flow.js: Remove / Restore (and other one-course flag changes) are written to MongoDB at once, like Save
  w.courseCloudSave = function (i, okText) {
    var ids = {}; ids[+i] = 1;
    asStaff(function () { upload({ ok: okText || 'Saved online – every learner now sees this', only: { ids: ids, jobs: false, dels: [] } }); });
  };
  w.courseCloudRetry = function () { asStaff(function () { upload({}); }); };
  w.courseCloudDiscard = function () {
    sw({ icon: 'warning', title: 'Discard changes not saved online?', text: 'They exist only on this computer. The courses will show what is saved online.', showCancelButton: true, confirmButtonText: 'Discard', cancelButtonText: 'Keep' })
      .then(function (r) { if (!r || !r.isConfirmed) return; drop(K.cx); drop(K.del); drop(K.jobs); drop(K.jr); w.location.reload(); });
  };

  function snapshot() { var m = {}; list().forEach(function (o) { if (o && o.i) m[o.i] = JSON.stringify(o); }); return { m: m, jobs: JSON.stringify(localJobs()) }; }
  function changed(a, b) {
    var ids = {}; Object.keys(b.m).forEach(function (k) { if (a.m[k] !== b.m[k]) ids[k] = 1; });
    var jobs = a.jobs !== b.jobs;
    return Object.keys(ids).length || jobs ? { ids: ids, jobs: jobs, dels: [] } : null;
  }
  // wrap an Admin action that changes courses in this browser: staff only, then upload what it changed
  function wrapSync(name, okText) {
    var f = w[name]; if (typeof f != 'function' || f.__cc) return;
    var g = function () {
      var self = this, args = arguments, r;
      asStaff(function () {
        var a = snapshot(); r = f.apply(self, args); var ch = changed(a, snapshot());
        if (ch) upload({ ok: okText, only: ch });
      });
      return r;
    };
    g.__cc = 1; w[name] = g;
  }
  function wrapDelete() {
    var f = w.cxDel; if (typeof f != 'function' || f.__cc) return;
    var g = function (i) {
      var self = this, args = arguments;
      // the portal asks "Delete …?" and then deletes on the server itself (course-sync.js courseSyncDelete): nothing to upload
      if (w.courseSyncDelete) return asStaff(function () { f.apply(self, args); });
      asStaff(function () {
        var c = w.cf && w.cf(i); f.apply(self, args); if (!c) return;
        // the portal asks "Delete …?" first: upload once the course is gone, stop if the admin cancelled
        var n = 0, t = setInterval(function () {
          n++;
          var gone = w.C && w.C.indexOf(c) < 0;
          var open = w.Swal && w.Swal.isVisible && w.Swal.isVisible();
          if (gone) { clearInterval(t); var a = dels(); if (a.indexOf(+i) < 0) a.push(+i); setDels(a); upload({ title: 'Deleting online…', ok: 'Course deleted for every learner', only: { ids: {}, jobs: false, dels: [+i] } }); }
          else if ((!open && n > 3) || n > 600) clearInterval(t);
        }, 200);
      });
    };
    g.__cc = 1; w.cxDel = g;
  }
  function wrapJobsReset() {
    var f = w.adJobReset; if (typeof f != 'function' || f.__cc) return;
    var g = function () {
      asStaff(function () {
        sw({ icon: 'question', title: 'Restore default listings?', text: 'Your added or edited listings and module links will be replaced by the originals for every learner. Learner applications stay.', showCancelButton: true, confirmButtonText: 'Restore', cancelButtonText: 'Cancel' })
          .then(function (r) {
            if (!r || !r.isConfirmed) return;
            upload({ jobsReset: true, title: 'Restoring listings…', ok: 'Default listings restored' }, function (ok) { if (ok) w.location.reload(); });
          });
      });
    };
    g.__cc = 1; w.adJobReset = g;
  }

  /* ---------- 4. Admin → Courses: where changes are saved ---------- */
  function note() {
    var n = pendingCount(), h;
    if (V.state == 'ok') h = '<div class="cx-sync ok">✅ <b>Saved online.</b> Courses you add, edit or delete here are saved to the database and every learner sees them.';
    else if (V.state == 'offline') h = '<div class="cx-sync warn">⚠️ <b>Offline.</b> ' + esc(V.why || 'Could not reach the server.') + ' Changes are saved online once the connection is back.';
    else h = '<div class="cx-sync">⏳ Checking your staff login…';
    if (n) h += '<br><span style="color:#b3261e"><b>' + n + (n == 1 ? ' change is' : ' changes are') + ' not saved online yet</b> – only this computer has ' + (n == 1 ? 'it' : 'them') + '; learners do not see ' + (n == 1 ? 'it' : 'them') + '.</span> ' +
      '<button type="button" class="btn" onclick="courseCloudRetry()">Save online now</button> <button type="button" class="btn o" onclick="courseCloudDiscard()">Discard</button>';
    return h + '</div>';
  }
  function wrapList() {
    var f = w.cxList; if (typeof f != 'function' || f.__cc) return;
    var g = function () {
      var html = f.apply(this, arguments);
      if (V.state == 'idle' && isAdmin()) setTimeout(checkNow, 0);
      return note() + String(html).replace(/^\s*<div class="cx-sync[^"]*">[\s\S]*?<\/div>/, '');
    };
    g.__cc = 1; w.cxList = g;
  }

  // a new course gets an id never used online (deleted courses included): learners enrolled in a deleted course must
  // not end up enrolled in a new one, and progress kept under an old id must not carry over
  function wrapNew() {
    var f = w.cxNew; if (typeof f != 'function' || f.__cc) return;
    var g = function () {
      var r = f.apply(this, arguments), S = w.COURSE_SYNC, rows = (S && S.rows && S.rows.length ? S.rows : readJ(K.cache, [])) || [];
      // ids from 999000 up are site settings (999999 job listings, 999998 intro video), never courses
      var mx = 0; rows.forEach(function (x) { var id = +x.id; if (id && id < 999000 && id > mx) mx = id; });
      list().concat(dels().map(function (id) { return { i: id }; })).forEach(function (o) { if (+o.i > mx) mx = +o.i; });
      if (w.CED && w.CE == 'new' && +w.CED.i <= mx) w.CED.i = mx + 1;
      return r;
    };
    g.__cc = 1; w.cxNew = g;
  }

  function hook() {
    wrapNew();
    wrapSync('cxSave', 'Course saved online – every learner now sees it');
    wrapSync('cxStatus', 'Status saved online');
    wrapSync('cxStartSave', 'Start date saved online');
    wrapSync('adJobSave', 'Listing saved online');
    wrapSync('adJobHide', 'Listing saved online');
    wrapDelete(); wrapJobsReset(); wrapList();
  }
  hook();
  d.addEventListener('DOMContentLoaded', hook);
  w.addEventListener('load', function () { hook(); checkNow(); });
  checkNow();
})(window);
