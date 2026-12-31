/* ingage EduTech – learner data on the server (the backend), when CFG.api is set and the person signs in with the backend.
 * - Enrollments and LMS progress (sf_enr / sf_lms in the browser) are pulled on sign-in and saved back on every change.
 * - Mentor doubts go to the "doubts" table, so mentors see them from any device; answers come back the same way.
 * - Profile (situation, goal, hours per week) is stored in "profiles" and given to the course guide.
 * - Admin login with the backend requires a staff row (collection staff); the old in-page admin password is not accepted.
 * Without the backend (demo mode) nothing here runs and the site keeps using browser storage only.
 */
(function (w) {
  'use strict';
  var C = { uid: null, user: null, staff: false, pulling: 0, pushT: null, adT: 0, sent: null };
  w.CLOUD = C;
  w.SBTOKEN = '';
  function on() { return !!(w.sbOn && w.sbOn()); }
  function cli(cb) { if (on()) w.sbGet(cb); }
  function email() { return w.US && w.US.email; }
  var rawSv = w.sv, leaving = false;
  function save(k, v) { rawSv(k, v); } // write locally without triggering a push

  /* ---------- session tracking ---------- */
  function setSession(ses) {
    // the login itself is an HttpOnly cookie: SBTOKEN only says "signed in" (requests carry the cookie)
    w.SBTOKEN = ses && ses.user ? 'cookie' : '';
    var uid = ses && ses.user ? ses.user.id : null;
    if (uid !== C.uid) {
      C.uid = uid; C.user = uid ? ses.user : null;
      C.staff = false; C.pulling = 0; C.loaded = false; C.student = undefined; C.ambassador = null; C.adT = 0; C.sent = null;
      clearTimeout(C.pushT);
    }
    if (uid) Promise.resolve().then(loadLearner);
  }
  function start() {
    cli(function (c) {
      c.auth.getSession().then(function (r) { setSession(r.data && r.data.session); });
      c.auth.onAuthStateChange(function (ev, ses) { setSession(ses); if (!ses) ended(ev); });
    });
  }

  // The server no longer accepts the saved login (30 days over, password changed on another device): a learner is asked
  // to log in again instead of seeing an old dashboard. Staff: course-cloud.js. A normal log out does not come here.
  function ended(ev) {
    if (leaving || (ev != 'SIGNED_OUT' && ev != 'INITIAL_SESSION') || !w.US || w.US.role == 'a') return;
    var inside = /^#(learn|portal|next)$/.test(location.hash);
    w.US = null; save('sf_sess', null); w.upd(); w.route();
    if (inside && w.$('lnote')) w.$('lnote').innerHTML = '<div class="ok" style="display:block;margin:0 0 14px">Your login has ended. Please log in again.</div>';
  }

  /* ---------- profile ---------- */
  var PF = ['situation', 'goal', 'hours_per_week', 'education'];
  function pick(o) { var r = {}; PF.forEach(function (k) { if (o && o[k] != null && o[k] !== '') r[k] = o[k]; }); return r; }
  w.cloudProfile = function () {
    var e = email(); if (!e) return null;
    var u = (w.ld('sf_users', {}) || {})[e]; var p = u && u.pf ? pick(u.pf) : {};
    return Object.keys(p).length ? p : null;
  };
  function setLocalProfile(p) {
    var e = email(); if (!e) return;
    var us = w.ld('sf_users', {}); us[e] = us[e] || { n: e.split('@')[0], h: '', p: 'email' };
    us[e].pf = pick(p); save('sf_users', us);
  }

  /* ---------- pull (server → browser) ---------- */
  function mapDoubt(d) {
    return { id: d.id, q: d.question, d: new Date(d.created_at).toLocaleDateString('en-IN'), a: d.answer || undefined,
      ad: d.answered_at ? new Date(d.answered_at).toLocaleDateString('en-IN') : undefined, c: d.course || undefined };
  }
  // A saved login can also be restored on a public form or a staff page.
  function loadLearner() {
    if (!C.uid || C.staffing || C.loaded || C.pulling || !w.US || w.US.role !== 's') return;
    if (!email() || !C.user || (C.user.email && C.user.email.toLowerCase() !== email().toLowerCase())) return;
    if (/^#(learn|portal|next|course|courses|internships?)$/.test(location.hash) || document.querySelector('#ck.on') || (/^#register/.test(location.hash) && document.getElementById('rg_f'))) pull();
  }
  w.addEventListener('hashchange', loadLearner);
  w.loadLearner = loadLearner;
  function pull() {
    var e = email(); if (!C.uid || !e) return;
    var uid = C.uid;
    C.pulling = 1;
    cli(function (c) {
      var dashboard = location.hash === '#learn' && c.learnerDashboard;
      var request = dashboard ? c.learnerDashboard() : Promise.all([
        c.from('profiles').select().eq('id', uid).maybeSingle(),
        c.from('learner_state').select().eq('user_id', uid).maybeSingle(),
      ]).then(function (rows) {
        if (rows[0].error || rows[1].error) throw new Error('Could not load learner data');
        return { profile: rows[0].data, progress: rows[1].data };
      });
      request.then(function (data) {
        if (uid !== C.uid) return;
        if (e !== email()) { C.pulling = 0; return; }
        var prof = data.profile, st = data.progress;
        if (dashboard) { C.student = data.student || null; C.myPays = data.payments || []; C.ambassador = data.ambassador || null; }
        w.CLOUD_AVATAR = { id: C.uid, url: (prof && prof.avatar) || null }; // flow.js uses it instead of asking again
        // enrollments: the server copy only. An enrolment saved earlier in this browser (an old account with the same
        // email, a deleted test account, an unpaid try) is not shown: the server only keeps paid / approved ones.
        var all = w.enr(), srv = (st && st.enrollments) || {}, mergedE = {};
        Object.keys(srv).forEach(function (k) { var v = Object.assign({}, srv[k]); delete v.t; if (!Array.isArray(v.done)) v.done = []; mergedE[k] = v; });
        all[e] = mergedE; save('sf_enr', all);
        // LMS state: server keys win, browser-only keys are kept; doubts come from the doubts table
        var lmsAll = w.ld('sf_lms', {}), lm = lmsAll[e] || {}, sl = (st && st.lms) || {};
        Object.keys(sl).forEach(function (k) { lm[k] = sl[k]; });
        lmsAll[e] = lm; save('sf_lms', lmsAll);
        // profile: server copy wins; a profile typed at sign-up is uploaded once
        var localP = w.cloudProfile() || {};
        var serverP = pick(prof || {}), want = Object.assign({}, localP, serverP);
        setLocalProfile(want);
        // account details (name, phone, college, city) are kept in MongoDB: the server copy is shown on every device
        if (prof) {
          var us = w.ld('sf_users', {}), u = us[e] = us[e] || { n: e.split('@')[0], h: '', p: 'email' };
          if (prof.full_name) u.n = prof.full_name; if (prof.phone) u.ph = prof.phone; if (prof.college) u.org = prof.college; if (prof.city) u.city = prof.city;
          u.addr = prof.addr || ''; u.state = prof.state || ''; u.pin = prof.pin || '';
          save('sf_users', us);
          if (w.ckFill) w.ckFill(); if (w.hubRgFill) w.hubRgFill(); // an open checkout gets the saved address
          if (w.US && w.US.email == e && prof.full_name && w.US.name != prof.full_name) { w.US.name = prof.full_name; save('sf_sess', w.US); }
        }
        if (Object.keys(want).length > Object.keys(serverP).length) c.from('profiles').upsert(want).then(function () {});
        C.pulling = 0; C.loaded = true;
        C.sent = keyOf(srv, sl); // the server copy: nothing to upload unless this browser had more
        C.srvCourses = {}; Object.keys(srv).forEach(function (k) { C.srvCourses[k] = 1; });
        push(true); // upload anything that only existed in this browser (and doubts without an id)
        if (w.cvSync) w.cvSync(c, C.uid); // resume chosen at sign-up → private "resumes" bucket
        if (w.upd) w.upd();
        if (location.hash == '#learn' && w.renderLearn) w.renderLearn();
      }).catch(function () { if (uid === C.uid) C.pulling = 0; })
        .finally(function () { if (uid === C.uid) w.dispatchEvent(new Event('learner-sync-complete')); });
    });
  }

  // Student dashboard → Save profile: saved in MongoDB. Resolves with the profile as the server saved it, or false.
  w.cloudSaveAccount = function (a) {
    var e = email();
    return new Promise(function (res) {
      if (!C.uid || !e) return res(false);
      cli(function (c) {
        // an empty box removes the detail, but only once the saved profile was loaded (until then it may just not be shown yet)
        var v = function (x) { return x || (C.loaded ? null : undefined); };
        var row = { full_name: v(a.name), phone: v(a.phone), college: v(a.college), addr: v(a.addr), city: v(a.city), state: v(a.state), pin: v(a.pin) };
        c.saveProfile(row).then(function (r) { res(!r.error && r.data || false); }, function () { res(false); });
      });
    });
  };

  /* ---------- push (browser → server) ---------- */
  // same text for the same data, whatever the key order: progress is uploaded only when it really changed
  function stable(v) {
    if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
    if (v && typeof v == 'object') return '{' + Object.keys(v).sort().filter(function (k) { return v[k] !== undefined; }).map(function (k) { return JSON.stringify(k) + ':' + stable(v[k]); }).join(',') + '}';
    return JSON.stringify(v === undefined ? null : v);
  }
  // what is compared with the server's copy; the course title is only sent along, the server does not keep it
  function keyOf(ens, lm) {
    var e = {}; Object.keys(ens).forEach(function (k) { e[k] = Object.assign({}, ens[k]); delete e[k].t; });
    return C.uid + stable({ e: e, l: lm });
  }
  function payload(e) {
    var mine = w.enr()[e] || {}, ens = {};
    Object.keys(mine).forEach(function (k) { var c = w.cf(+k); ens[k] = Object.assign({}, mine[k], c ? { t: c.t } : {}); });
    var lm = Object.assign({}, (w.ld('sf_lms', {})[e]) || {}), doubts = lm.doubts || [];
    delete lm.doubts;
    return { ens: ens, lm: lm, doubts: doubts };
  }
  function push(now) {
    clearTimeout(C.pushT);
    C.pushT = setTimeout(doPush, now ? 0 : 1200);
  }
  function doPush() {
    var e = email(); if (!C.uid || !e || C.pulling || C.staffing || !w.US || w.US.role !== 's') return;
    var P = payload(e), ens = P.ens, lm = P.lm, doubts = P.doubts, key = keyOf(ens, lm);
    cli(function (c) {
      if (key !== C.sent) {
        C.sent = key;
        var added = Object.keys(ens).some(function (k) { return !C.srvCourses || !C.srvCourses[k]; });
        c.from('learner_state').upsert({ enrollments: ens, lms: lm }).then(function (r) {
          if (r && r.error) { C.sent = null; return; }
          if (added) pull(); // a new course: read back the invoice number and payment details the server gave it
        }, function () { C.sent = null; });
      }
      var fresh = doubts.filter(function (d) { return !d.id && d.q; });
      if (!fresh.length) return;
      var course = (w.aiCur && w.aiCur()) ? w.aiCur().t : null;
      c.from('doubts').insert(fresh.map(function (d) { return { question: String(d.q).slice(0, 2000), course: d.c || course, source: d.src || 'chat' }; }))
        .then(function (r) {
          if (r.error || !r.data) return;
          var all = w.ld('sf_lms', {}), cur = (all[e] && all[e].doubts) || [];
          r.data.forEach(function (row) { var d = cur.filter(function (x) { return !x.id && x.q === row.question; })[0]; if (d) d.id = row.id; });
          save('sf_lms', all);
        });
    });
  }
  w.sv = function (k, v) {
    rawSv(k, v);
    if ((k == 'sf_enr' || k == 'sf_lms') && C.uid && !C.pulling) push();
  };

  /* ---------- doubts: refresh answers when the learner opens "My doubts" ---------- */
  if (w.hShowDoubts) {
    var _show = w.hShowDoubts;
    w.hShowDoubts = function () {
      var uid = C.uid, e = email();
      if (!uid || !e || !on() || w.US.role !== 's') return _show.apply(this, arguments);
      if (C.questions === uid) return;
      C.questions = uid;
      cli(function (c) {
        c.from('doubts').select().eq('user_id', uid)
          .order('created_at', { ascending: false }).limit(100).then(function (result) {
            if (C.uid !== uid || email() !== e || !Array.isArray(result.data)) return;
            var all = w.ld('sf_lms', {}), lm = all[e] = all[e] || {};
            var pending = (lm.doubts || []).filter(function (d) { return !d.id; });
            lm.doubts = pending.concat(result.data.map(mapDoubt));
            save('sf_lms', all);
          }).catch(function () { /* show saved answers offline */ }).finally(function () {
            if (C.questions === uid) C.questions = null;
            if (C.uid === uid && email() === e) _show.call(w);
          });
      });
    };
  }
  if (w.doubtAsk) {
    var _ask = w.doubtAsk;
    w.doubtAsk = function () {
      var r = _ask.apply(this, arguments), e = email();
      if (e) { var all = w.ld('sf_lms', {}), d = all[e] && all[e].doubts && all[e].doubts[0]; if (d && !d.id) { d.src = 'lms'; save('sf_lms', all); push(true); } }
      return r;
    };
  }

  /* ---------- social sign-in: Google is the only provider of the backend ---------- */
  // The other buttons are hidden. Nothing is asked from the server until someone clicks Google (api-client.js).
  document.querySelectorAll('.au-soc .sb').forEach(function (b) {
    if (!/social\('Google'\)/.test(b.getAttribute('onclick') || '')) b.style.display = on() ? 'none' : '';
  });

  /* ---------- staff (mentor / admin) ---------- */
  // With the backend on, staff sign in with their own account, which must have a row in staff.
  function staffSignIn(v, p, btn) {
    v = String(v || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { w.err('Please enter your staff email.'); return; }
    if (!p) { w.err('Please enter your password.'); return; }
    w.authBusy(btn, 1, 'Checking…');
    C.staffing = 1;
    cli(function (c) {
      c.auth.signInWithPassword({ email: v, password: p }).then(function (r) {
        if (r.error) {
          C.staffing = 0; w.authBusy(btn, 0);
          var down = r.error.status === 0 || r.error.status >= 500;
          w.err(down ? 'The InGage server is not reachable right now, so your log-in could not be checked. Please try again in a minute.' : /confirm/i.test(r.error.message) ? 'Please confirm your email first, then sign in.' : 'Incorrect staff email or password.');
          return;
        }
        C.staffing = 0; w.authBusy(btn, 0);
        var user = r.data.user;
        if (user && r.data.session && C.uid !== user.id) return;
        if (!user || user.isStaff !== true) {
          c.auth.signOut();
          w.err('This account is not set up as ingage staff yet. Ask the site owner to add it.');
          return;
        }
        C.uid = user.id; C.staff = user.role !== 'coordinator'; w.EM = v;
        C.verifiedLogin = user.id;
        try { var um = user.user_metadata || {}, t = w.STF[user.role] || w.STF.admin; w.go({ email: v, name: um.full_name || um.name || t[0], role: 'a', ttl: t[1], co: user.role === 'coordinator' ? 1 : 0 }); }
        finally { C.verifiedLogin = null; }
      }).catch(function () { C.staffing = 0; w.authBusy(btn, 0); w.err('Could not reach the sign-in service. Check your internet connection.'); });
    });
  }
  // An admin username linked to a staff email (CFG.admins entry with "email", no password in the page): the typed
  // password is checked by the backend only, as that staff account, so Admin shows every learner's and visitor's data.
  function linkedAdmin(v) {
    v = String(v || '').trim().toLowerCase();
    var a = ((w.CFG && w.CFG.admins) || []).filter(function (x) { return String(x.user).toLowerCase() == v; })[0];
    return a && /@/.test(String(a.email || '')) ? String(a.email).trim().toLowerCase() : '';
  }
  function localAdmin(v, p, btn) {
    var em = linkedAdmin(v);
    if (em && on()) { staffSignIn(em, p, btn); return true; }
    v = String(v || '').trim().toLowerCase();
    if (v.indexOf('@') >= 0 || !w.isAdm || !w.isAdm(v, p)) return false;
    w.EM = v; w.go({ email: v, name: 'Admin', role: 'a' });
    return true;
  }
  if (w.adminAuth) {
    var _adminAuth = w.adminAuth;
    w.adminAuth = function () {
      if (!on()) return _adminAuth.apply(this, arguments);
      var v = w.$('adm_e').value, p = w.$('adm_p').value;
      if (localAdmin(v, p, 'admbtn')) return;
      if (String(v).indexOf('@') < 0) { w.err('Incorrect admin username or password.'); return; }
      staffSignIn(v, p, 'admbtn');
    };
  }
  if (w.login) {
    var _login = w.login;
    w.login = function () {
      if (w.R != 'a' || !on()) return _login.apply(this, arguments);
      if (localAdmin(w.$('le').value, w.$('lp').value, 'lbtn')) return;
      staffSignIn(w.$('le').value, w.$('lp').value, 'lbtn');
    };
  }
  // The site's own server listener would log a staff member in as a student; skip it during/after staff sign-in.
  if (w.sbUser) {
    var _sbUser = w.sbUser;
    w.sbUser = function (u, quiet) {
      // the listener may have signed the staff member in quietly a moment before: the log-in form still has to open Admin
      if (C.staffing || (w.US && w.US.role == 'a' && (quiet || !u || u.isStaff !== true))) return;
      return _sbUser.apply(this, arguments);
    };
  }
  // Staff see every learner's doubts from the server in the admin dashboard.
  if (w.adRender) {
    var _ad = w.adRender;
    w.adRender = function () {
      var r = _ad.apply(this, arguments);
      if (C.staff && Date.now() - C.adT > 20000) { C.adT = Date.now(); loadStaff(); }
      return r;
    };
  }
  function loadStaff() {
    var uid = C.uid;
    cli(function (c) {
      var read = c.staffDashboard ? c.staffDashboard() : Promise.all([
        c.from('doubts').select('id,user_id,question,course,answer,answered_at,created_at').order('created_at', { ascending: false }).limit(500),
        c.from('profiles').select('id,email,full_name,phone,college,city'),
        c.from('learner_state').select('user_id,enrollments,lms').limit(5000),
        c.from('staff').select('user_id'),
        c.from('student_records').select(),
      ]).then(function (rows) {
        if (rows.some(function (r) { return r.error; })) throw new Error('Staff data unavailable');
        return { questions: rows[0].data || [], profiles: rows[1].data || [], progress: rows[2].data || [], staff: rows[3].data || [], students: rows[4].data || [], payments: [] };
      });
      read.then(function (data) {
        if (!C.staff || uid !== C.uid) return;
        if (c.staffDashboard) w.CLOUD_AVATAR = { id: uid, url: data.avatar || null };
        var ds = data.questions, ps = {}; data.profiles.forEach(function (p) { ps[p.id] = p; });
        var lms = w.ld('sf_lms', {}), us = w.ld('sf_users', {}), en = w.enr(), staffIds = {};
        data.staff.forEach(function (s) { staffIds[s.user_id] = 1; });
        // staff are not learners: they are on Admin → Users only
        C.staffMails = {}; data.staff.forEach(function (s) { if (s.email) C.staffMails[String(s.email).toLowerCase()] = 1; });
        data.profiles.forEach(function (p) { if (staffIds[p.id] && p.email) C.staffMails[String(p.email).toLowerCase()] = 1; });
        if (email()) C.staffMails[String(email()).toLowerCase()] = 1;
        C.feePays = data.payments || []; // paid with the Fee Payment form before signing up (Admin → Payments)
        if (w.hubStudentsIn) w.hubStudentsIn(data.students);
        // every learner account, enrolment and progress from the server, so Admin's totals are the same in any browser
        // (only this browser's copy for display: push() uploads the signed-in account's own data only)
        data.profiles.forEach(function (p) {
          var e = String(p.email || '').toLowerCase(); if (!e || staffIds[p.id]) return;
          var u = us[e] = us[e] || { n: e.split('@')[0], h: '', p: 'email' };
          if (p.full_name) u.n = p.full_name; if (p.phone) u.ph = p.phone; if (p.college) u.org = p.college; if (p.city) u.city = p.city; if (p.registeredAt) u.reg = p.registeredAt;
        });
        data.progress.forEach(function (st) {
          var p = ps[st.user_id], e = p && String(p.email || '').toLowerCase(); if (!e || staffIds[st.user_id]) return;
          var mine = {}, srv = st.enrollments || {}; // the server copy only (see pull())
          Object.keys(srv).forEach(function (k) { var v = Object.assign({}, srv[k]); delete v.t; mine[k] = v; });
          en[e] = mine;
          var lm = lms[e] = {}, sl = st.lms || {}; // the server copy only (job applications, progress …)
          Object.keys(sl).forEach(function (k) { if (k != 'doubts') lm[k] = sl[k]; });
        });
        // enrolments of accounts the server no longer has (deleted test accounts) are dropped from this browser too
        var onServer = {}; data.profiles.forEach(function (p) { onServer[String(p.email || '').toLowerCase()] = 1; });
        // the same for their progress / job applications and the learner list
        [en, lms, us].forEach(function (o) { Object.keys(o).forEach(function (e) { if (!onServer[e] || C.staffMails[e]) delete o[e]; }); });
        save('sf_enr', en);
        Object.keys(lms).forEach(function (e) { if (lms[e]) lms[e].doubts = (lms[e].doubts || []).filter(function (d) { return !d.id; }); });
        ds.forEach(function (d) {
          var p = ps[d.user_id] || {}, e = (p.email || d.user_id).toLowerCase();
          if (!us[e] && !staffIds[d.user_id]) us[e] = { n: p.full_name || e, h: '', p: 'email' };
          lms[e] = lms[e] || {}; (lms[e].doubts = lms[e].doubts || []).push(mapDoubt(d));
        });
        save('sf_lms', lms); save('sf_users', us);
        // redraw with the current admin renderer (it includes the Career Hub pages and the sidebar), not the one saved above
        if (location.hash === '#admin') w.adRender();
      }).catch(function () {
        if (uid === C.uid && w.sw) w.sw({ icon: 'warning', title: 'Could not refresh the staff dashboard', text: 'Showing saved data. Please try again.' });
      });
    });
  }
  // Admin's changes to a learner are saved in MongoDB first and shown as done only after the server said yes
  function staffSave(send, done) {
    var bad = function (m) { w.sw({ icon: 'error', title: 'Not saved', text: m || 'Could not reach the server. Check your internet connection and try again.', confirmButtonText: 'OK' }); if (location.hash === '#admin') w.adRender(); };
    cli(function (c) { send(c).then(function (r) { if (r && r.error) bad(r.error.message); else done(); }, function () { bad(); }); });
  }
  if (w.adReply) {
    var _rep = w.adReply;
    w.adReply = function (e, i, k) {
      var v = String((w.$('adr_' + k) || {}).value || '').trim(), d = ((w.ld('sf_lms', {})[e] || {}).doubts || [])[i];
      if (!C.staff || !d || !d.id || !v) return _rep.apply(this, arguments);
      staffSave(function (c) { return c.from('doubts').update({ answer: v.slice(0, 4000) }).eq('id', d.id); }, function () {
        var all = w.ld('sf_lms', {}), x = ((all[e] || {}).doubts || []).filter(function (y) { return y.id === d.id; })[0];
        if (x) { x.a = v; x.ad = new Date().toLocaleDateString('en-IN'); save('sf_lms', all); }
        w.ADE = ''; w.adRender(); w.sw({ toast: true, position: 'top-end', icon: 'success', title: 'Reply sent', timer: 1500, showConfirmButton: false });
      });
    };
  }
  if (w.adAppSt) {
    var _app = w.adAppSt;
    w.adAppSt = function (e, j, v) {
      if (!C.staff) return _app(e, j, v);
      staffSave(function (c) { return c.learnerStatus({ email: e, jobIndex: +j, status: v }); }, function () { _app(e, j, v); });
    };
  }
  if (w.adReview) {
    var _rev = w.adReview;
    w.adReview = function (e) {
      if (!C.staff) return _rev(e);
      staffSave(function (c) { return c.learnerStatus({ email: e, taskStatus: 'Reviewed' }); }, function () { _rev(e); });
    };
  }

  // A free course (fee 0): the server checks the fee and adds it. Just after signing in the learner's own courses may
  // still be loading, so it waits for them first. cb() enrolled, cb(message) not.
  w.cloudFreeEnrol = function (i, cb) {
    var t0 = Date.now(), lost = 'Could not reach the server. Check your internet connection and try again.';
    (function go() {
      if (!C.uid || C.pulling || !C.loaded) return Date.now() - t0 > 15000 ? cb(lost) : setTimeout(go, 150);
      if (w.myE()[i]) return cb();
      var one = {}; one[i] = { done: [] };
      cli(function (c) {
        c.from('learner_state').upsert({ enrollments: one }).then(function (r) { // the server keeps the other courses as they are
          if (r && r.error) return cb(r.error.message || lost);
          w.addEventListener('learner-sync-complete', function done() {
            w.removeEventListener('learner-sync-complete', done);
            cb(w.myE()[i] ? undefined : 'This course is not open for free enrollment right now. Please refresh the page.');
          });
          pull();
        }, function () { cb(lost); });
      });
    })();
  };

  /* ---------- sign-out also ends the server session ---------- */
  if (w.doLogout) {
    var _out = w.doLogout;
    w.doLogout = function () { leaving = true; w.US = null; // already out: the staff and learner "session has ended" notices stay quiet
      cli(function (c) { c.auth.signOut(); }); leaving = false; setSession(null); return _out.apply(this, arguments); };
  }

  if (on()) start();
})(window);
