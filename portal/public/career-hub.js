/* ingage EduTech – Career Hub in the learning portal.
 * Admin → "Career Hub" row: Registrations (queue + form), College registrations, Students, Users, Batches and Career
 * Readiness — all managed on this website. The Google programs are courses: Admin → Courses → Google & job role pages.
 * - Data: server collection hub_records when a staff account
 *   is signed in; otherwise (demo / local admin login, or the table is not created yet) this browser's storage.
 * - Existing data: every list has "Import Excel / CSV" (use "Export to Excel" on the old portal) and "Export".
 * - Public registration form: #register (link it from the website, e.g. /courses#register). New entries arrive in the
 *   queue as Pending; "Verify payment" creates the student account (ING-000001 …) and a Users entry, saved in the
 *   database; the student logs in with that email. Statuses: Pending, Verified, Rejected (the old "Invited" and
 *   "Password created" become Verified when the list loads, and are saved so). Lists show 20 rows a page with Previous / Next.
 * - Learners see active programs under Explore in their dashboard (student-dash.js) via w.hubPrograms().
 */
(function (w) {
  'use strict';
  var d = w.document, T = 'hub_records', LK = 'sf_hub';
  var esc = function (v) { return w.esc ? w.esc(v) : String(v == null ? '' : v); };
  var $ = function (i) { return d.getElementById(i); };

  /* ---------- Google programs for the demo without the backend (with it, they come from the database: hubPrograms) ---------- */
  var SEED = [
    { title: 'Google Cloud Engineering Program', code: 'CLD-ENG-201', price: 499, category: 'Cloud Computing', desc: 'Designing, deploying, and operating cloud infrastructure.', image: '/assets/courses/gcp-gce.jpg', slug: 'google-cloud-engineering' },
    { title: 'Google Data Analytics Program', code: 'DATA-AN-101', price: 499, category: 'Data & Analytics', desc: 'Turning data into decisions.', image: '/assets/courses/gcp-data.jpg', slug: 'google-data-analytics' },
    { title: 'Google Generative AI Program', code: 'GEN-AI-101', price: 499, category: 'Artificial Intelligence', desc: 'Build and apply generative AI systems.', image: '/assets/courses/gcp-genai.jpg', slug: 'generative-ai' },
    { title: 'Google Cloud Computing Foundations (GCCF) Program', code: '', price: 499, category: 'Cloud Computing', desc: 'Cloud fundamentals on Google Cloud.', image: '/assets/courses/gcp-gccf.jpg', slug: 'google-cloud-computing-foundation' },
    { title: 'Google Cyber Security Program', code: '', price: 499, category: 'Cyber Security', desc: 'Protect systems, networks and data.', image: '/assets/courses/gcp-cyber.jpg', slug: 'google-cyber-security' }
  ];

  /* ---------- the lists ---------- */
  var K = {
    registration: { tab: 'hreg', label: 'Registrations', ico: 'file', title: 'Registration queue', sub: 'Intake from the registration form and the WordPress landing pages',
      st: [['pending', 'Pending'], ['verified', 'Verified'], ['rejected', 'Rejected']],
      f: [['name', 'Full name', 1], ['email', 'Email', 1, 'email'], ['phone', 'Phone', 1, 'tel'], ['course', 'Purchased course', 1, 'course'], ['comp', 'Complimentary course', 0, 'course'],
        ['package', 'Package'], ['amount', 'Amount paid (₹)', 0, 'number'], ['payee', 'Payee name (account holder)'], ['paid', 'Fee paid date', 0, 'date'], ['txn', 'Transaction ID'], ['utr', 'UTR No'], ['receipt', 'Receipt proof (link)'], ['college', 'College'], ['city', 'City'], ['note', 'Notes', 0, 'area']] },
    college: { tab: 'hcol', label: 'College registrations', ico: 'building', title: 'College Registrations', sub: 'InGage Career Launch Programme',
      st: [['pending', 'New'], ['contacted', 'Contacted'], ['scheduled', 'Webinar scheduled'], ['done', 'Done']],
      f: [['college', 'College', 1], ['location', 'Location'], ['rep', 'Representative', 1], ['designation', 'Designation'], ['email', 'Email', 1, 'email'], ['phone', 'Phone', 0, 'tel'],
        ['institutionType', 'Institution type'], ['interest', 'Course / training interest'], ['registrationNumber', 'Registration no.'],
        ['departments', 'Departments'], ['year', 'Year'], ['students', 'Students'], ['webinar', 'Webinar date', 0, 'date']] },
    student: { tab: 'hstu', label: 'Students', ico: 'cap', title: 'Students', sub: 'Every student account, from the queue or added here',
      st: [['active', 'Active'], ['inactive', 'Inactive']],
      f: [['code', 'Code'], ['name', 'Name', 1], ['email', 'Email', 1, 'email'], ['phone', 'Phone', 0, 'tel'], ['city', 'City'], ['origin', 'Origin', 0, ['Registration', 'Self sign-up', 'Hackathon / internship', 'Partner sign-on', 'Added by admin']], ['course', 'Course', 0, 'course'], ['batch', 'Batch']] },
    user: { tab: 'husr', label: 'Users', ico: 'users', title: 'Users', sub: 'Manage all system user accounts',
      st: [['active', 'Active'], ['inactive', 'Inactive']],
      f: [['name', 'Name', 1], ['email', 'Email', 1, 'email'], ['role', 'Role', 1, ['admin', 'staff', 'trainer', 'student']], ['origin', 'Origin', 0, ['Staff', 'Self sign-up', 'Partner sign-on', 'Registration', 'Added by admin']]] },
    batch: { tab: 'hbat', label: 'Batches', ico: 'calendar', title: 'Batches', sub: 'Scheduled runs of each course',
      st: [['open', 'Open for enrollment'], ['running', 'In progress'], ['completed', 'Completed'], ['closed', 'Closed']],
      f: [['code', 'Code'], ['batch', 'Batch', 1], ['course', 'Course', 1, 'course'], ['trainer', 'Trainer'], ['starts', 'Starts', 0, 'date'], ['tz', 'Time zone'], ['capacity', 'Capacity', 0, 'number']] },
  };
  var TAB = {}; Object.keys(K).forEach(function (k) { TAB[K[k].tab] = k; });

  /* ---------- storage: the backend for staff, else this browser ---------- */
  var H = { rows: [], cloud: false, loaded: false, busy: false, err: '' };
  var V = { q: '', st: 'pending', view: 'queue', crs: [], sel: {}, open: {}, pg: 0 }, PER = 20;
  function local() { return (w.ld && w.ld(LK, [])) || []; }
  function saveLocal(rows) { if (w.sv) w.sv(LK, rows); }
  function sb() { return !!(w.sbOn && w.sbOn() && w.sbGet); }
  function staffCloud() { return sb() && !!(w.CLOUD && w.CLOUD.staff); }
  function uid() { return (w.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function nowIso() { return new Date().toISOString(); }

  // "Invited" / "Password created" (the old invite step) → Verified; returns the changed registrations to save
  function oldStatus() {
    var ch = [];
    H.rows.forEach(function (r, i) {
      if (r.kind == 'registration' && (r.status == 'invited' || r.status == 'password')) { H.rows[i] = Object.assign({}, r, { status: 'verified' }); ch.push(H.rows[i]); }
    });
    return ch;
  }
  function load(cb) {
    H.busy = true;
    var fin = cb; cb = function () { clearTimeout(H.lt); if (fin) { var f = fin; fin = null; f(); } };
    // never stay on "Loading…": after 15 s show what this browser has
    clearTimeout(H.lt); H.lt = setTimeout(function () { if (H.busy) { H.err = 'The server did not answer in time'; H.rows = local(); H.cloud = false; H.loaded = true; H.busy = false; cb(); } }, 15000);
    if (!staffCloud()) { H.rows = local(); H.acc = accLocal(); H.cloud = false; if (oldStatus().length) saveLocal(H.rows); H.loaded = true; H.busy = false; cb && cb(); return; }
    var bad = function (e) { H.err = (e && e.message) || String(e || 'error'); H.rows = local(); H.cloud = false; H.loaded = true; H.busy = false; cb && cb(); };
    w.sbGet(function (c) {
      var out = [], page = 0;
      (function next() {
        try {
        c.from(T).select().order('created_at', { ascending: false }).range(page * 1000, page * 1000 + 999).then(function (r) {
          if (r.error) { H.err = r.error.message || 'error'; H.rows = local(); H.cloud = false; H.loaded = true; H.busy = false; cb && cb(); return; }
          out = out.concat(r.data || []);
          if ((r.data || []).length == 1000 && page < 20) { page++; next(); return; }
          H.rows = out; H.cloud = true; H.err = '';
          H.acc = null;
          var old = oldStatus();
          H.loaded = true; H.busy = false; cb();
          if (old.length) put(old, function (e) { if (e && w.console) w.console.warn('Registration statuses not updated:', e); });
        }, bad);
        } catch (e) { bad(e); }
      })();
    });
  }
  // sign-in accounts (server profiles; staff marked) for Admin → Users and the Students "Login" column
  // every sign-in account with its login details: GET /rest/v1/login-accounts (staff only)
  function accounts(c, cb) {
    var none = function () { H.acc = []; cb(); };
    try {
      c.rpc('hub_accounts').then(function (r) {
        if (!r || r.error || !Array.isArray(r.data)) return none();
        H.acc = r.data.filter(function (a) { return a.email; }).map(function (a) {
          return { id: a.id, email: String(a.email).toLowerCase(), name: a.full_name || '', phone: a.phone || '', at: a.created_at, last: a.last_sign_in_at || '', ok: !!a.confirmed_at, via: a.provider || 'email', staff: a.staff_role || '', full: 1 };
        });
        cb();
      }, none);
    } catch (e) { none(); }
  }
  // without the backend: the accounts made in this browser
  function accLocal() {
    var us = (w.ld && w.ld('sf_users', {})) || {};
    return Object.keys(us).filter(function (e) { return /@/.test(e); }).map(function (e) { var u = us[e] || {}; return { id: 'l-' + e, email: e.toLowerCase(), name: u.n || '', phone: u.ph || '', at: '', via: u.p || 'email', staff: '' }; });
  }
  function accOf(em) { em = String(em || '').toLowerCase(); return em ? (H.acc || []).filter(function (a) { return a.email == em; })[0] : null; }
  var VIA = { email: 'Email + password', google: 'Google', azure: 'Microsoft', apple: 'Apple', linkedin_oidc: 'LinkedIn', Google: 'Google', Microsoft: 'Microsoft', Apple: 'Apple', LinkedIn: 'LinkedIn' };
  function accRows() {
    var have = {}; rowsOf('user').forEach(function (r) { if (!r.deleted && r.data.email) have[String(r.data.email).toLowerCase()] = 1; });
    return (H.acc || []).filter(function (a) { return !have[a.email]; }).map(function (a) {
      return { id: 'acc:' + a.id, kind: 'user', status: 'active', acc: 1, created_at: a.at || '', data: { name: a.name || a.email.split('@')[0], email: a.email, phone: a.phone, role: a.staff ? (a.staff == 'admin' ? 'admin' : 'staff') : 'student', origin: a.staff ? 'Staff' : 'Self sign-up' } };
    });
  }
  function hasLogin(em) { em = String(em || '').toLowerCase(); return !!em && (H.acc || []).some(function (a) { return a.email == em; }); }
  // rows: [{id?, kind, status, deleted, data}] – inserts new, updates existing
  function put(rows, cb) {
    rows.forEach(function (r) { if (!r.id) { r.id = uid(); r.created_at = r.created_at || nowIso(); r._new = 1; } r.updated_at = nowIso(); r.deleted = !!r.deleted; });
    var done = function (err) {
      if (!err) rows.forEach(function (r) { delete r._new; var i = H.rows.findIndex(function (x) { return x.id == r.id; }); if (i > -1) H.rows[i] = r; else H.rows.unshift(r); });
      if (!H.cloud) saveLocal(H.rows);
      cb && cb(err);
    };
    if (!H.cloud) { done(); return; }
    w.sbGet(function (c) {
      var body = rows.map(function (r) { return { id: r.id, kind: r.kind, status: r.status, deleted: r.deleted, data: r.data, created_at: r._new ? r.created_at : undefined }; });
      var chunks = [], i; for (i = 0; i < body.length; i += 500) chunks.push(body.slice(i, i + 500));
      (function next(k) {
        if (k >= chunks.length) { done(); return; }
        c.from(T).upsert(chunks[k]).then(function (r) { if (r.error) done(r.error.message); else next(k + 1); }, function (e) { done((e && e.message) || 'network'); });
      })(0);
    });
  }
  function drop(ids, cb) {
    // a deleted student or user: the server also erases the other student / user rows of that email
    var person = function (r) { return r.kind == 'student' || r.kind == 'user'; }, em = function (r) { return String((r.data && r.data.email) || '').trim().toLowerCase(); };
    var gone = {}; H.rows.forEach(function (r) { if (ids.indexOf(r.id) > -1 && person(r) && em(r)) gone[em(r)] = 1; });
    var done = function (err) { if (!err) H.rows = H.rows.filter(function (r) { return ids.indexOf(r.id) < 0 && !(person(r) && gone[em(r)]); }); if (!H.cloud) saveLocal(H.rows); cb && cb(err); };
    if (!H.cloud) { done(); return; }
    w.sbGet(function (c) { c.from(T).delete().in('id', ids).then(function (r) { done(r.error && r.error.message); }, function (e) { done((e && e.message) || 'network'); }); });
  }
  function rowsOf(k) { return H.rows.filter(function (r) { return r.kind == k; }); }
  function fail(m) { w.sw({ icon: 'error', title: 'Could not save', text: String(m || ''), confirmButtonText: 'OK' }); }

  /* ---------- helpers ---------- */
  function fmtDate(s, t) {
    if (!s) return '—'; var x = new Date(s); if (isNaN(x)) return esc(s);
    return x.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) + (t ? ', ' + x.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) : '');
  }
  function stLabel(k, s) { var a = (K[k].st.filter(function (x) { return x[0] == s; })[0] || [s, s]); return a[1]; }
  function pill(k, s) {
    var col = { pending: '#fff4cc;color:#8a6200', verified: '#e7f6d6;color:#3d6b0e', invited: '#e3efff;color:#1d4fa3', password: '#e8e3ff;color:#4b3aa3', rejected: '#fde8e7;color:#b3261e',
      active: '#e7f6d6;color:#3d6b0e', inactive: '#eceff3;color:#55606e', open: '#e7f6d6;color:#3d6b0e', running: '#e3efff;color:#1d4fa3', completed: '#eceff3;color:#55606e', closed: '#fde8e7;color:#b3261e',
      contacted: '#e3efff;color:#1d4fa3', scheduled: '#e8e3ff;color:#4b3aa3', done: '#e7f6d6;color:#3d6b0e', reviewed: '#e7f6d6;color:#3d6b0e' }[s] || '#eceff3;color:#55606e';
    return '<span class="hbp" style="background:' + col + '">' + esc(stLabel(k, s)) + '</span>';
  }
  function courseNames() { return (sb() ? PROG || [] : SEED).map(function (p) { return p.title; }); }
  function img0(p) { return img(p); }
  function money(v) { return v === '' || v == null ? '—' : (+v ? '₹' + (+v).toLocaleString('en-IN') : 'Complimentary'); }
  function img(p) {
    p = String(p || ''); if (!p || /^(https?:|data:)/.test(p) || p.charAt(0) != '/') return p;
    return /ingageedutech\.com$|^localhost$|^127\./.test(location.hostname) ? p : 'https://www.ingageedutech.com' + p;
  }
  function nextCode() {
    var n = rowsOf('student').reduce(function (m, r) { var x = /(\d+)$/.exec(r.data.code || ''); return x ? Math.max(m, +x[1]) : m; }, 0) + 1;
    return 'ING-' + String(n).padStart(6, '0');
  }
  function match(r, q) { if (!q) return true; q = q.toLowerCase(); return Object.keys(r.data).some(function (k) { return String(r.data[k] == null ? '' : r.data[k]).toLowerCase().indexOf(q) > -1; }); }

  /* ---------- add / edit form ---------- */
  function field(k, f, v) {
    var id = 'hf_' + f[0], t = f[3], req = f[2] ? ' *' : '', val = v == null ? '' : v;
    var lab = '<label for="' + id + '" style="display:block;text-align:left;font-weight:600;margin:10px 0 4px">' + esc(f[1]) + req + '</label>';
    if (Array.isArray(t)) return lab + '<select id="' + id + '" class="swal2-select" style="width:100%;margin:0">' + ['<option value="">—</option>'].concat(t.map(function (o) { return '<option' + (o == val ? ' selected' : '') + '>' + esc(o) + '</option>'; })).join('') + '</select>';
    if (t == 'course') return lab + '<select id="' + id + '" class="swal2-select" style="width:100%;margin:0">' + ['<option value="">—</option>'].concat(courseNames().map(function (o) { return '<option' + (o == val ? ' selected' : '') + '>' + esc(o) + '</option>'; })).join('') + (val && courseNames().indexOf(val) < 0 ? '<option selected>' + esc(val) + '</option>' : '') + '</select>';
    if (t == 'area') return lab + '<textarea id="' + id + '" class="swal2-textarea" style="width:100%;margin:0;min-height:70px">' + esc(val) + '</textarea>';
    return lab + '<input id="' + id + '" class="swal2-input" style="width:100%;margin:0" type="' + (t == 'email' || t == 'tel' || t == 'number' || t == 'date' ? t : 'text') + '" value="' + esc(t == 'date' ? String(val).slice(0, 10) : val) + '">';
  }
  function readForm(k) {
    var o = {}, bad = '';
    K[k].f.forEach(function (f) { var e = $('hf_' + f[0]); if (!e) return; var v = String(e.value || '').trim(); if (f[3] == 'number' && v !== '') v = +v; o[f[0]] = v; if (f[2] && v === '' && !bad) bad = f[1]; });
    if (!bad && o.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(o.email)) bad = 'a valid email';
    return { o: o, bad: bad };
  }
  function stSelect(k, cur) {
    return '<label for="hf__st" style="display:block;text-align:left;font-weight:600;margin:10px 0 4px">Status</label><select id="hf__st" class="swal2-select" style="width:100%;margin:0">' +
      K[k].st.map(function (s) { return '<option value="' + s[0] + '"' + (s[0] == cur ? ' selected' : '') + '>' + esc(s[1]) + '</option>'; }).join('') + '</select>';
  }
  w.hubEdit = function (k, id, triedPrograms) {
    if (!triedPrograms && sb() && !PROG && K[k].f.some(function (f) { return f[3] === 'course'; })) {
      return w.hubPrograms(function () { if (TAB[w.AT] === k) w.hubEdit(k, id, true); });
    }
    var r = id ? H.rows.filter(function (x) { return x.id == id; })[0] : null, data = r ? r.data : {};
    if (!r && /^acc:/.test(id || '')) data = (accRows().filter(function (x) { return x.id == id; })[0] || {}).data || {}; // a sign-in account: saved as a new Users entry
    if (!r && k == 'student') data = { code: nextCode(), origin: 'Added by admin' };
    if (!r && k == 'batch') data = { tz: 'Asia/Kolkata', capacity: 50 };
    if (!r && k == 'readiness') data = { total: 125 };
    w.Swal.fire({ title: (r ? 'Edit ' : 'Add ') + ({ registration: 'student registration', college: 'college', student: 'student', user: 'user', batch: 'batch', readiness: 'response' })[k],
      html: '<div style="max-height:60vh;overflow:auto;padding:2px 4px">' + K[k].f.map(function (f) { return field(k, f, data[f[0]]); }).join('') + stSelect(k, r ? r.status : K[k].st[0][0]) + '</div>',
      showCancelButton: true, confirmButtonText: 'Save', confirmButtonColor: '#5f8f1a', focusConfirm: false, width: 620,
      preConfirm: function () { var x = readForm(k); if (x.bad) { w.Swal.showValidationMessage('Please fill ' + x.bad); return false; } x.st = $('hf__st').value; return x; }
    }).then(function (res) {
      if (!res.isConfirmed) return;
      var row = r ? Object.assign({}, r, { data: Object.assign({}, r.data, res.value.o), status: res.value.st }) : { kind: k, status: res.value.st, data: res.value.o };
      put([row], function (err) { if (err) fail(err); else { w.sw({ toast: true, position: 'top-end', icon: 'success', title: 'Saved', timer: 1500, showConfirmButton: false }); w.adRender(); } });
    });
  };

  /* ---------- actions ---------- */
  function byIds(ids) { return H.rows.filter(function (r) { return ids.indexOf(r.id) > -1; }); }
  // One student record per email. A student who already has one (an earlier course, or an account made by signing up)
  // gets the new course added to it, so every verified course shows in their dashboard under the same login
  // (student-dash.js reads "courses"; "fees" keeps what was paid for each).
  function courseOf(reg) { return String(reg.data.course || '').trim(); }
  function feesWith(data, reg) { var f = Object.assign({}, data.fees || {}), c = courseOf(reg); if (c && reg.data.amount !== '' && reg.data.amount != null) f[c] = +reg.data.amount || 0; return f; }
  function studentFor(reg, batch) {
    var em = String(reg.data.email || '').toLowerCase(); if (!em) return null;
    var c = courseOf(reg);
    var ex = (batch && batch[em]) || rowsOf('student').filter(function (s) { return String(s.data.email || '').toLowerCase() == em; })[0];
    if (ex) {
      var list = [].concat(ex.data.courses || [], ex.data.course || []).filter(function (t, i, a) { return t && a.indexOf(t) == i; });
      if (!c || list.some(function (t) { return String(t).toLowerCase() == c.toLowerCase(); })) return null;
      return Object.assign({}, ex, { data: Object.assign({}, ex.data, { course: ex.data.course || c, courses: list.concat([c]), fees: feesWith(ex.data, reg) }) });
    }
    return { kind: 'student', status: 'active', data: { code: nextCode(), name: reg.data.name, email: reg.data.email, phone: reg.data.phone, city: reg.data.city, origin: 'Registration', course: c, courses: c ? [c] : [], fees: feesWith({}, reg) } };
  }
  // a Users entry (role student) for a verified registration, unless that email already has one
  function userFor(reg) {
    var em = String(reg.data.email || '').toLowerCase(); if (!em) return null;
    if (rowsOf('user').some(function (u) { return !u.deleted && String(u.data.email || '').toLowerCase() == em; })) return null;
    return { kind: 'user', status: 'active', data: { name: reg.data.name, email: reg.data.email, phone: reg.data.phone, role: 'student', origin: 'Registration' } };
  }
  w.hubSet = function (ids, st) {
    ids = [].concat(ids); var rows = byIds(ids).map(function (r) { return Object.assign({}, r, { status: st }); }), extra = [];
    var batch = {}; // student records made or changed in this batch, by email (two courses for one student → one row)
    if (st == 'verified') rows.forEach(function (r) {
      if (r.kind != 'registration') return;
      r.data = Object.assign({}, r.data, { verifiedAt: nowIso() });
      var s = studentFor(r, batch), u = userFor(r);
      if (s) {
        var em = String(s.data.email || '').toLowerCase(), was = batch[em];
        if (was) extra[extra.indexOf(was)] = s; else { extra.push(s); if (!s.id) H.rows.push({ kind: 'student', data: s.data, id: 'tmp' }); }
        batch[em] = s;
      }
      if (u) { extra.push(u); H.rows.push({ kind: 'user', data: u.data, id: 'tmp' }); }
    });
    H.rows = H.rows.filter(function (r) { return r.id != 'tmp'; });
    var made = extra.filter(function (x) { return x.kind == 'student' && !x.id; }).length, linked = extra.filter(function (x) { return x.kind == 'student' && x.id; }).length;
    put(rows.concat(extra), function (err) {
      if (err) return fail(err);
      V.sel = {};
      var msg = rows.length + ' updated' + (made ? ' · ' + made + ' student account' + (made > 1 ? 's' : '') + ' created' : '') + (linked ? ' · course added to ' + linked + ' existing student' + (linked > 1 ? 's' : '') : '');
      w.adRender();
      var regs = st == 'verified' ? rows.filter(function (r) { return r.kind == 'registration'; }) : [];
      w.sw({ toast: true, position: 'top-end', icon: 'success', title: msg + (regs.length ? ' · the student logs in with their email' : ''), timer: 2600, showConfirmButton: false });
    });
  };
  w.hubDel = function (ids, hard) {
    ids = [].concat(ids); if (!ids.length) return;
    // every delete erases the rows from the database (no restore). A student or user also loses their login account,
    // profile, progress, courses, results, resume and skill assessment; their payment records are kept (server: account-erase.js)
    var people = byIds(ids).some(function (x) { return x.kind == 'student' || x.kind == 'user'; });
    w.sw({ icon: 'warning', title: 'Delete ' + ids.length + ' item' + (ids.length > 1 ? 's' : '') + ' permanently?',
      text: (people ? 'Their login account and all their data (profile, progress, courses, results, resume, skill assessment) are erased too. Payment records are kept. ' : '') + 'This cannot be undone.',
      showCancelButton: true, confirmButtonText: 'Delete', confirmButtonColor: '#b3261e', reverseButtons: true }).then(function (r) {
      if (!r.isConfirmed) return;
      drop(ids, function (err) { if (err) return fail(err); V.sel = {}; w.adRender(); });
    });
  };
  w.hubRestore = function (id) { var r = byIds([id])[0]; if (r) put([Object.assign({}, r, { deleted: false })], function (err) { if (err) fail(err); else w.adRender(); }); };
  w.hubSel = function (id, on) { if (on) V.sel[id] = 1; else delete V.sel[id]; w.adRender(); };
  w.hubSelAll = function (on, ids) { V.sel = {}; if (on) String(ids).split(',').forEach(function (i) { if (i) V.sel[i] = 1; }); w.adRender(); };
  w.hubV = function (k, v) { V[k] = v; V.pg = 0; if (k != 'sel') V.sel = {}; w.adRender(); };
  w.hubCrs = function (c) { V.pg = 0; var i = V.crs.indexOf(c); if (i > -1) V.crs.splice(i, 1); else V.crs.push(c); w.adRender(); };
  w.hubQ = function (v) { V.q = v; V.pg = 0; clearTimeout(w.__hubQT); w.__hubQT = setTimeout(function () { w.adRender(); var e = $('hubq'); if (e) { e.focus(); e.setSelectionRange(e.value.length, e.value.length); } }, 250); };
  w.hubToggle = function (id) { V.open[id] = !V.open[id]; w.adRender(); };
  w.hubReload = function () { H.programsFailed = false; H.loaded = false; w.adRender(); };

  /* ---------- export / import ---------- */
  w.hubExport = function (k) {
    var rs = list(k), fs = K[k].f.map(function (f) { return f[0]; });
    var extra = []; rs.forEach(function (r) { Object.keys(r.data).forEach(function (x) { if (fs.indexOf(x) < 0 && extra.indexOf(x) < 0) extra.push(x); }); });
    var rows = [K[k].f.map(function (f) { return f[1]; }).concat(extra, ['Status', 'Created'])].concat(rs.map(function (r) {
      return fs.concat(extra).map(function (x) { var v = r.data[x]; return v && typeof v == 'object' ? JSON.stringify(v) : v; }).concat([stLabel(k, r.status), r.created_at]);
    }));
    w.csvDl(k + '-' + new Date().toISOString().slice(0, 10) + '.csv', rows);
  };
  function xlsx(cb) {
    if (w.XLSX) return cb();
    var s = d.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';
    s.onload = function () { cb(); }; s.onerror = function () { cb('Could not load the Excel reader. Save the sheet as CSV and import that.'); }; d.head.appendChild(s);
  }
  function parseCsv(t) {
    var rows = [], row = [], cur = '', q = false, i, ch;
    for (i = 0; i < t.length; i++) {
      ch = t[i];
      if (q) { if (ch == '"') { if (t[i + 1] == '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
      else if (ch == '"') q = true; else if (ch == ',') { row.push(cur); cur = ''; } else if (ch == '\n' || ch == '\r') { if (ch == '\r' && t[i + 1] == '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; } else cur += ch;
    }
    if (cur || row.length) { row.push(cur); rows.push(row); }
    var hd = (rows.shift() || []).map(function (h) { return String(h).replace(/^﻿/, '').trim(); });
    return rows.filter(function (r) { return r.some(function (v) { return String(v).trim(); }); }).map(function (r) { var o = {}; hd.forEach(function (h, j) { o[h] = r[j]; }); return o; });
  }
  // column names from the old portal's exports and common spellings
  var ALIAS = {
    name: /^(student |full |user )?name$|^student$|^learner/i, email: /e-?mail/i, phone: /phone|mobile|contact (no|number)|whatsapp/i,
    course: /^(purchased )?(course|program(me)?)( name)?$|purchased/i, comp: /complimentary|free course/i, package: /package/i, amount: /amount|paid|fee/i,
    txn: /transaction|txn|utr|payment id/i, college: /^college|institution|organi[sz]ation/i, city: /^city|^location$/i, note: /note|remark|comment/i,
    location: /location|city|district/i, rep: /representative|contact person|spoc/i, designation: /designation|role$/i, departments: /department/i,
    year: /^year|study year/i, students: /students|count|strength/i, webinar: /webinar/i, code: /code|student id|^id$/i, origin: /origin|source/i,
    role: /^role$/i, title: /^title$|^course( name)?$/i, price: /price/i, category: /category/i, desc: /description|summary/i, image: /image|thumbnail/i,
    batch: /^batch( name)?$/i, trainer: /trainer|mentor|faculty/i, starts: /start/i, tz: /time ?zone|tz/i, capacity: /capacity|seats/i,
    domain: /domain|interest|track/i, score: /^score|marks|total score/i, total: /out of|max/i
  };
  function mapRow(k, o) {
    var data = {}, used = {}, st = '', created = '';
    Object.keys(o).forEach(function (h) {
      var v = o[h]; if (v == null || String(v).trim() === '') return; v = typeof v == 'string' ? v.trim() : v;
      if (/^status$/i.test(h)) { st = String(v).toLowerCase(); return; }
      if (/^(created|registered|joined|submitted|date)/i.test(h) && !created) { created = v; return; }
      var hit = K[k].f.filter(function (f) { return !used[f[0]] && ALIAS[f[0]] && ALIAS[f[0]].test(h); })[0];
      if (hit) { used[hit[0]] = 1; data[hit[0]] = v; } else data[h] = v; // keep every other column (e.g. readiness answers)
    });
    if (k == 'readiness' && typeof data.score == 'string') { var m = /(\d+)\s*\/\s*(\d+)/.exec(data.score); if (m) { data.score = +m[1]; data.total = +m[2]; } }
    var okSt = K[k].st.map(function (s) { return s[0]; }), lab = K[k].st.filter(function (s) { return s[1].toLowerCase() == st; })[0];
    var status = okSt.indexOf(st) > -1 ? st : lab ? lab[0] : (/open/.test(st) ? 'open' : K[k].st[0][0]);
    var c = created ? new Date(created) : null;
    return { kind: k, status: status, data: data, created_at: c && !isNaN(c) ? c.toISOString() : undefined };
  }
  w.hubImport = function (k, inp) {
    var f = inp.files && inp.files[0]; inp.value = ''; if (!f) return;
    var go = function (list_) {
      var rows = list_.map(function (o) { return mapRow(k, o); }).filter(function (r) { return Object.keys(r.data).length; });
      var key = function (r) { return String(r.data.email || r.data.code || r.data.title || r.data.college || '').toLowerCase() + '|' + String(r.data.course || r.data.batch || '').toLowerCase(); };
      var have = {}; rowsOf(k).forEach(function (r) { have[key(r)] = 1; });
      var fresh = rows.filter(function (r) { var x = key(r); if (x == '|' || !have[x]) { have[x] = 1; return true; } return false; });
      if (k == 'student') fresh.forEach(function (r) { if (!r.data.code) { r.data.code = nextCode(); H.rows.push({ kind: 'student', data: r.data, id: 'tmp' }); } });
      H.rows = H.rows.filter(function (r) { return r.id != 'tmp'; });
      if (!fresh.length) { w.sw({ icon: 'info', title: 'Nothing new to import', text: rows.length + ' rows read; all of them are already in the list.', confirmButtonText: 'OK' }); return; }
      w.sw({ icon: 'question', title: 'Import ' + fresh.length + ' row' + (fresh.length > 1 ? 's' : '') + '?', html: 'Read <b>' + rows.length + '</b> rows from <b>' + esc(f.name) + '</b>.' + (rows.length - fresh.length ? '<br>' + (rows.length - fresh.length) + ' already in the list will be skipped.' : '') + (H.cloud ? '' : '<br><br>⚠️ Saving in this browser only (staff sign-in with the backend saves for everyone).'),
        showCancelButton: true, confirmButtonText: 'Import' }).then(function (r) {
        if (!r.isConfirmed) return;
        put(fresh, function (err) { if (err) fail(err); else { w.sw({ icon: 'success', title: 'Imported ' + fresh.length, timer: 1800, showConfirmButton: false }); w.adRender(); } });
      });
    };
    if (/\.csv$/i.test(f.name)) { var rd = new FileReader(); rd.onload = function () { go(parseCsv(String(rd.result))); }; rd.readAsText(f); return; }
    xlsx(function (err) {
      if (err) return w.sw({ icon: 'error', title: 'Excel reader unavailable', text: err });
      var rd = new FileReader();
      rd.onload = function () { try { var wb = w.XLSX.read(rd.result, { type: 'array', cellDates: true }); go(w.XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '', raw: false })); } catch (e) { w.sw({ icon: 'error', title: 'Could not read the file', text: e.message }); } };
      rd.readAsArrayBuffer(f);
    });
  };

  /* ---------- lists ---------- */
  function list(k) {
    return (k == 'user' ? rowsOf(k).concat(accRows()) : rowsOf(k)).filter(function (r) {
      if (k == 'registration') { if (V.view == 'deleted' ? !r.deleted : r.deleted) return false; if (V.view != 'deleted' && V.st != 'all' && r.status != V.st) return false; if (V.crs.length && V.crs.indexOf(r.data.course) < 0) return false; }
      else if (r.deleted) return false;
      if (k == 'user' && V.role && r.data.role != V.role) return false;
      if (k == 'user' && V.ust && r.status != V.ust) return false;
      if (k == 'user' && V.org && r.data.origin != V.org) return false;
      return match(r, V.q);
    }).sort(function (a, b) { return String(b.created_at).localeCompare(String(a.created_at)); });
  }
  var btn = function (t, on, cls) { return '<button type="button" class="btn' + (cls ? ' ' + cls : '') + '" onclick="' + on + '">' + t + '</button>'; };
  var chip = function (t, on, act) { return '<span class="chip' + (act ? ' on' : '') + '" onclick="' + on + '">' + t + '</span>'; };
  // Google Sheet with the form answers and Drive receipts (CFG.sheet.view)
  function sheetBtn(k) {
    var s = (w.CFG && w.CFG.sheet) || {}, u = String(s.view || '');
    if (!/^https:\/\/docs\.google\.com\//.test(u) || ['registration', 'college', 'readiness'].indexOf(k) < 0) return '';
    return '<a class="btn o" href="' + esc(u) + '" target="_blank" rel="noopener">📊 Google Sheet</a>';
  }
  /* The three public forms on this website, with links to share with students and colleges.
   * Inside the website (/lms/) the links are the site's own pages (/college-registration …); otherwise #hash links. */
  var FORMS = [['college', 'college-registration', '🏫', 'College registration', 'Colleges: Internship Enrolment 2026–27'],
    ['registration', 'register', '💳', 'Fee payment', 'Students: payment details and receipt'], ];
  var ROUTE = { 'college-registration': '/college-registration', register: '/fee-payment' };
  w.hubFormLink = function (page) {
    var l = w.location, inSite = /\/lms\//.test(l.pathname);
    return inSite ? l.origin + ROUTE[page] : l.origin + l.pathname + '#' + page;
  };
  w.hubCopy = function (b, page) {
    var u = w.hubFormLink(page), ok = function () { var t = b.textContent; b.textContent = '✓ Copied'; setTimeout(function () { b.textContent = t; }, 1500); };
    var old = function () { var t = d.createElement('textarea'); t.value = u; d.body.appendChild(t); t.select(); try { d.execCommand('copy'); ok(); } catch (e) { w.prompt('Copy this link', u); } t.remove(); };
    if (w.navigator.clipboard && w.navigator.clipboard.writeText) w.navigator.clipboard.writeText(u).then(ok, old); else old();
  };
  function formLinks(k) {
    var f = FORMS.filter(function (x) { return x[0] == k; })[0]; if (!f) return '';
    var u = w.hubFormLink(f[1]), wa = 'https://wa.me/?text=' + encodeURIComponent(f[3] + ' – ingage EduTech: ' + u);
    return '<div class="hblink"><span class="hbli">' + f[2] + '</span><div class="hblt"><b>Share this form</b><span class="meta">' + esc(f[4]) + ' · answers appear below</span>' +
      '<a class="hblu" href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(u) + '</a></div><div class="hbla">' +
      btn('🔗 Copy link', "hubCopy(this,'" + f[1] + "')", 'o hbsm') + '<a class="btn o hbsm" href="' + esc(wa) + '" target="_blank" rel="noopener">WhatsApp</a>' +
      '<a class="btn o hbsm" href="' + esc(u) + '" target="_blank" rel="noopener">Open ↗</a></div></div>';
  }
  // readable names for the Career Readiness answers
  var CRL = { degreeAloneEnough: 'Is a degree alone enough?', ratingIndustry: 'Industry awareness (1–5)', ratingTechnical: 'Technical skills (1–5)', ratingAi: 'AI skills (1–5)',
    ratingDigital: 'Digital skills (1–5)', ratingCommunication: 'Communication (1–5)', ratingProblemSolving: 'Problem solving (1–5)', ratingWorkplace: 'Workplace readiness (1–5)',
    ratingCertification: 'Certifications (1–5)', ratingStrongestArea: 'Strongest area (1–5)', biggestGap: 'Biggest gap', futureRole: 'Role in 3 years', strongestAsset: 'Strongest asset',
    urgentAsset: 'Most urgent asset', candidateChoice: 'Candidate pick', skillIn30Days: 'Skill in 30 days', projectIn60Days: 'Project in 60 days', credentialIn90Days: 'Credential in 90 days',
    firstActionIn7Days: 'First action in 7 days', supportSources: 'Support', submittedAt: 'Submitted at', source: 'Source' };
  function tools(k, extra) {
    return formLinks(k) + '<div class="hbt"><div><h3 style="margin:0">' + esc(K[k].title) + '</h3><p class="meta" style="margin:4px 0 0">' + esc(K[k].sub) + '</p></div><div class="hba">' + (extra || '') + sheetBtn(k) +
      btn('➕ Add', "hubEdit('" + k + "')") + '<label class="btn o" style="cursor:pointer">⬆ Import Excel / CSV<input type="file" accept=".xlsx,.xls,.csv" hidden onchange="hubImport(\'' + k + '\',this)"></label>' +
      btn('⬇ Export', "hubExport('" + k + "')", 'o') + btn('↻', 'hubReload()', 'o') + '</div></div>';
  }
  function search(k, n, ph) {
    return '<div class="hbs"><input id="hubq" placeholder="' + esc(ph) + '" value="' + esc(V.q) + '" oninput="hubQ(this.value)"><span class="hbn">' + n + ' ' + (k == 'readiness' ? 'response' : k == 'college' ? 'registration' : 'item') + (n == 1 ? '' : 's') + '</span></div>';
  }
  function table(hd, rows, empty) {
    return '<div class="tw"><table class="hbtbl"><thead><tr>' + hd.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr></thead><tbody>' +
      (rows.length ? rows.join('') : '<tr><td colspan="' + hd.length + '" class="meta" style="padding:18px">' + empty + '</td></tr>') + '</tbody></table></div>';
  }
  // 20 rows a page, with Previous / Next
  function pageOf(rs) { var last = Math.max(0, Math.ceil(rs.length / PER) - 1); if (V.pg > last) V.pg = last; if (V.pg < 0) V.pg = 0; return rs.slice(V.pg * PER, V.pg * PER + PER); }
  function pager(n) {
    if (n <= PER) return '';
    var last = Math.ceil(n / PER) - 1, a = V.pg * PER + 1, b = Math.min(n, a + PER - 1);
    return '<div class="hbpg"><span class="meta">Showing ' + a + '–' + b + ' of ' + n + '</span><div class="hbpgb">' +
      '<button type="button" class="btn o hbsm" onclick="hubPg(-1)"' + (V.pg <= 0 ? ' disabled' : '') + '>← Previous</button><span class="hbpgn">Page ' + (V.pg + 1) + ' of ' + (last + 1) + '</span>' +
      '<button type="button" class="btn o hbsm" onclick="hubPg(1)"' + (V.pg >= last ? ' disabled' : '') + '>Next →</button></div></div>';
  }
  w.hubPg = function (dl) { V.pg = Math.max(0, V.pg + dl); w.adRender(); var m = d.querySelector('#adb .adm') || $('adb'); if (m && m.scrollIntoView) m.scrollIntoView({ block: 'start' }); };
  // a student's login: from the registration status, or a server account with that email
  function loginOf(em) {
    em = String(em || '').toLowerCase(); if (!em) return '—';
    var reg = rowsOf('registration').filter(function (r) { return !r.deleted && r.status == 'verified' && String(r.data.email || '').toLowerCase() == em; })[0];
    if (hasLogin(em) || (reg && reg.data.passwordAt)) return '<span class="hbp" style="background:#e7f6d6;color:#3d6b0e">Has login</span>';
    if (reg) return '<span class="hbp" style="background:#fff4cc;color:#8a6200">Not logged in yet</span>';
    return '<span class="meta">—</span>';
  }
  var ed = function (k, r) { if (r.acc) return btn('Edit', "hubEdit('" + k + "','" + r.id + "')", 'o hbsm'); return btn('Edit', "hubEdit('" + k + "','" + r.id + "')", 'o hbsm') + btn('Delete', "hubDel('" + r.id + "')", 'hbsm hbdel'); };

  var PAGE = {
    registration: function () {
      var k = 'registration', rs = list(k), del = V.view == 'deleted', pg = pageOf(rs), ids = pg.map(function (r) { return r.id; }), sel = Object.keys(V.sel);
      var h = tools(k, '<a class="btn o" href="#register" target="_blank" rel="noopener" title="The public registration form">📄 Registration form ↗</a>');
      h += '<div class="hbf"><b>VIEW</b>' + chip('Queue', "hubV('view','queue')", !del) + chip('Deleted', "hubV('view','deleted')", del) + '</div>';
      if (!del) h += '<div class="hbf"><b>STATUS</b>' + chip('All', "hubV('st','all')", V.st == 'all') + K[k].st.map(function (s) { return chip(s[1] + ' (' + rowsOf(k).filter(function (r) { return !r.deleted && r.status == s[0]; }).length + ')', "hubV('st','" + s[0] + "')", V.st == s[0]); }).join('') + '</div>';
      h += '<div class="hbf"><b>COURSE</b>' + courseNames().map(function (c) { return chip((V.crs.indexOf(c) > -1 ? '☑ ' : '☐ ') + esc(c), "hubCrs(this.dataset.c)", V.crs.indexOf(c) > -1).replace('<span ', '<span data-c="' + esc(c) + '" '); }).join('') + '</div>';
      h += search(k, rs.length, 'Search by name, email or phone');
      if (sel.length) h += '<div class="hbbulk"><b>' + sel.length + ' selected</b>' + (del ? btn('Restore', "hubSelRestore()", 'o hbsm') + btn('Delete permanently', "hubDel(Object.keys(hubSelIds()),1)", 'hbsm hbdel') :
        btn('Verify payment', "hubSet(Object.keys(hubSelIds()),'verified')", 'hbsm') + btn('Reject', "hubSet(Object.keys(hubSelIds()),'rejected')", 'o hbsm') + btn('Delete', "hubDel(Object.keys(hubSelIds()))", 'hbsm hbdel')) + '</div>';
      var all = pg.length && pg.every(function (r) { return V.sel[r.id]; });
      return h + table(['<input type="checkbox" aria-label="Select all"' + (all ? ' checked' : '') + ' onchange="hubSelAll(this.checked,\'' + ids.join(',') + '\')">', 'Student', 'Purchased course', 'Complimentary', 'Registered', 'Status', 'Actions'], pg.map(function (r) {
        var x = r.data, act;
        if (del) act = btn('Restore', "hubRestore('" + r.id + "')", 'o hbsm') + btn('Delete', "hubDel('" + r.id + "',1)", 'hbsm hbdel');
        else act = (r.status == 'pending' || r.status == 'rejected' ? btn('Verify payment', "hubSet('" + r.id + "','verified')", 'hbsm') : '') +
          (r.status == 'pending' ? btn('Reject', "hubSet('" + r.id + "','rejected')", 'o hbsm') : '') + btn('Edit', "hubEdit('registration','" + r.id + "')", 'o hbsm') + btn('Delete', "hubDel('" + r.id + "')", 'hbsm hbdel');
        var pay = [x.package, x.amount !== '' && x.amount != null ? '₹' + (+x.amount || x.amount).toLocaleString('en-IN') : '', x.coupon ? 'Coupon ' + x.coupon + (+x.discount > 0 ? ' (−₹' + (+x.discount).toLocaleString('en-IN') + ')' : '') : '', x.payee ? 'Paid by ' + x.payee : '', x.paid ? 'on ' + x.paid : '', x.gateway ? 'Paid online: ' + x.gateway : '', x.txn ? (x.gateway ? 'Payment ID: ' : 'Txn: ') + x.txn : '', x.utr && !x.gateway ? 'UTR: ' + x.utr : ''].filter(Boolean).join(' · ');
        var rc = /^(https:|data:)/.test(String(x.receipt || '')) ? '<a class="lk" href="' + esc(x.receipt) + '" target="_blank" rel="noopener">🧾 Receipt</a>' : x.receiptPath ? '<a class="lk" href="#" onclick="hubReceipt(\'' + r.id + '\');return false">🧾 Receipt</a>' : x.receiptName ? '<span class="meta">🧾 ' + esc(x.receiptName) + '</span>' : '';
        return '<tr><td><input type="checkbox" aria-label="Select"' + (V.sel[r.id] ? ' checked' : '') + ' onchange="hubSel(\'' + r.id + '\',this.checked)"></td><td><b>' + esc(x.name || '—') + '</b><div class="meta">' + esc(x.email || '') + '</div><div class="meta">' + esc(x.phone || '') + '</div></td><td>' + esc(x.course || '—') + '</td><td>' + esc(x.comp || '—') + '</td><td>' + fmtDate(r.created_at) + '</td><td>' + pill(k, r.status) + '</td><td><div class="hbact">' + act + '</div>' + (pay || rc ? '<div class="meta" style="margin-top:6px;text-align:right">' + esc(pay) + (rc ? ' ' + rc : '') + '</div>' : '') + '</td></tr>';
      }), del ? 'Nothing deleted.' : 'No registrations here yet. New ones from the registration form appear as Pending.') + pager(rs.length);
    },
    college: function () {
      var k = 'college', rs = list(k);
      return tools(k) + search(k, rs.length, 'Search college, location, contact or email…') + table(['College', 'Representative', 'Contact', 'Interest / departments', 'Type / year', 'Students', 'Webinar date', 'Submitted', 'Status', ''], pageOf(rs).map(function (r) {
        var x = r.data;
        return '<tr><td><b>' + esc(x.college || '—') + '</b><div class="meta">' + esc(x.registrationNumber || x.location || '') + '</div></td><td>' + esc(x.rep || '—') + '<div class="meta">' + esc(x.designation || '') + '</div></td><td>' + (x.email ? '<a class="lk" href="mailto:' + esc(x.email) + '">' + esc(x.email) + '</a>' : '') + '<div class="meta">' + esc(x.phone || '') + '</div></td><td>' + esc(x.interest || x.departments || '—') + '</td><td>' + esc(x.institutionType || x.year || '—') + '</td><td style="text-align:right">' + esc(x.students || '—') + '</td><td>' + (x.webinar ? fmtDate(x.webinar) : '—') + '</td><td>' + fmtDate(r.created_at, 1) + '</td><td>' + pill(k, r.status) + '</td><td><div class="hbact">' + ed(k, r) + '</div></td></tr>';
      }), 'No college registrations yet.') + pager(rs.length);
    },
    student: function () {
      var k = 'student', rs = list(k);
      return tools(k) + search(k, rs.length, 'Search by name, email or code') + table(['Code', 'Name', 'Email', 'City', 'Origin', 'Joined', 'Login', 'Status', 'Actions'], pageOf(rs).map(function (r) {
        var x = r.data;
        return '<tr><td><code class="hbcode">' + esc(x.code || '—') + '</code></td><td><b>' + esc(x.name || '—') + '</b>' + (x.course ? '<div class="meta">' + esc(x.course) + (x.batch ? ' · ' + esc(x.batch) : '') + '</div>' : '') + '</td><td>' + esc(x.email || '') + '</td><td>' + esc(x.city || '—') + '</td><td>' + esc(x.origin || '—') + '</td><td>' + fmtDate(r.created_at) + '</td><td>' + loginOf(x.email) + '</td><td>' + pill(k, r.status) + '</td><td><div class="hbact">' + ed(k, r) + '</div></td></tr>';
      }), 'No students yet. Verifying a registration creates the student account.') + pager(rs.length);
    },
    user: function () {
      var k = 'user', rs = list(k), sel = function (key, opts, all) { return '<select onchange="hubV(\'' + key + '\',this.value)"><option value="">' + all + '</option>' + opts.map(function (o) { var v = o[0] || o, l = o[1] || o; return '<option value="' + esc(v) + '"' + (V[key] == v ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join('') + '</select>'; };
      var origins = rowsOf(k).map(function (r) { return r.data.origin; }).filter(function (v, i, a) { return v && a.indexOf(v) == i; });
      return tools(k) + '<div class="hbs">' + '<input id="hubq" placeholder="Name or email" value="' + esc(V.q) + '" oninput="hubQ(this.value)">' + sel('role', [['admin', 'Admin'], ['staff', 'Staff'], ['trainer', 'Trainer'], ['student', 'Student']], 'All roles') + sel('ust', [['active', 'Active'], ['inactive', 'Inactive']], 'All statuses') + sel('org', origins, 'All origins') + '<span class="hbn">' + rs.length + ' users</span></div>' +
        table(['Name', 'Email', 'Role', 'Sign-in', 'Joined', 'Last login', 'Status', 'Actions'], pageOf(rs).map(function (r) {
          var x = r.data, ac = accOf(x.email), nl = '<span class="meta">—</span>';
          var via = ac ? '<span class="hbp" style="background:#eaf0fa;color:#0b3272">' + esc(ac.via ? VIA[ac.via] || ac.via : 'Has login') + '</span>' + (ac.full && !ac.ok ? '<div class="meta">Email not confirmed</div>' : '') : x.role == 'student' ? loginOf(x.email) : '<span class="meta">No login yet</span>';
          var last = ac && ac.last ? fmtDate(ac.last, 1) : ac && ac.full ? '<span class="meta">Never</span>' : nl;
          return '<tr><td><b>' + esc(x.name || '—') + '</b>' + (x.phone ? '<div class="meta">' + esc(x.phone) + '</div>' : '') + '</td><td>' + esc(x.email || '') + '<div class="meta">' + esc(x.origin || '') + '</div></td><td><span class="hbrole">' + esc(String(x.role || '—').toUpperCase()) + '</span></td><td>' + via + '</td><td>' + (r.created_at ? fmtDate(r.created_at) : nl) + '</td><td>' + last + '</td><td>' + pill(k, r.status) + '</td><td><div class="hbact">' + ed(k, r) + '</div></td></tr>';
        }), 'No users yet.') + pager(rs.length);
    },
    batch: function () {
      var k = 'batch', rs = list(k);
      return tools(k) + search(k, rs.length, 'Search by code, batch, course or trainer') + table(['Code', 'Batch', 'Course', 'Trainer', 'Starts', 'Capacity', 'Enrolled', 'Status', 'Actions'], pageOf(rs.sort(function (a, b) { return String(a.data.course).localeCompare(String(b.data.course)) || String(a.data.starts || '').localeCompare(String(b.data.starts || '')); })).map(function (r) {
        var x = r.data, n = rowsOf('student').filter(function (s) { return !s.deleted && s.data.batch && (s.data.batch == x.code || s.data.batch == x.batch && s.data.course == x.course); }).length;
        return '<tr><td><code class="hbcode">' + esc(x.code || '—') + '</code></td><td><b>' + esc(x.batch || '—') + '</b></td><td>' + esc(x.course || '—') + '</td><td>' + esc(x.trainer || 'Unassigned') + '</td><td>' + (x.starts ? fmtDate(x.starts) : '—') + '<div class="meta">' + esc(x.tz || '') + '</div></td><td>' + esc(x.capacity || '—') + '</td><td>' + n + '</td><td>' + pill(k, r.status) + '</td><td><div class="hbact">' + ed(k, r) + '</div></td></tr>';
      }), 'No batches yet.') + pager(rs.length);
    },
    readiness: function () {
      var k = 'readiness', rs = list(k), main = ['name', 'email', 'phone', 'domain', 'score', 'total', 'crt', 'crtId'];
      return tools(k) + search(k, rs.length, 'Search name, email or domain…') + '<div class="hbcr">' + (pageOf(rs).map(function (r) {
        var x = r.data, op = V.open[r.id], more = Object.keys(x).filter(function (f) { return main.indexOf(f) < 0 && x[f] !== '' && x[f] != null; });
        return '<div class="card hbcri"><div class="hbcrh" onclick="hubToggle(\'' + r.id + '\')" role="button" tabindex="0"><div><b>' + esc(x.name || '—') + '</b><div class="meta">' + esc([x.email, x.phone].filter(Boolean).join(' · ')) + '</div></div><div>' + esc(x.domain || '—') + '</div><div class="hbsc"><b>' + esc(x.score == null || x.score === '' ? '—' : x.score) + '</b>/' + esc(x.total || 125) + '</div><div class="meta">' + fmtDate(r.created_at, 1) + '</div><div>' + (op ? '▴' : '▾') + '</div></div>' +
          (op ? '<div class="hbcrd">' + (more.length ? more.map(function (f) { var v = x[f]; return '<div class="hbkv"><span>' + esc(CRL[f] || f) + '</span><b>' + esc(typeof v == 'object' ? JSON.stringify(v) : v) + '</b></div>'; }).join('') : '<p class="meta">No answers stored for this response.</p>') + '<div class="hbact" style="margin-top:10px">' + pill(k, r.status) + (r.status != 'reviewed' ? btn('Mark reviewed', "hubSet('" + r.id + "','reviewed')", 'o hbsm') : '') + ed(k, r) + '</div></div>' : '') + '</div>';
      }).join('') || '<p class="meta">No responses yet.</p>') + '</div>' + pager(rs.length);
    }
  };
  // open a receipt from the private "receipts" bucket (a link valid for 10 minutes; staff only)
  w.hubReceipt = function (id) {
    var r = byIds([id])[0], p = r && r.data.receiptPath; if (!p || !sb()) return;
    var win = null; try { win = w.open('', '_blank'); } catch (e) { /* pop-up blocked */ }
    w.sbGet(function (c) {
      c.storage.from('receipts').createSignedUrl(p, 600).then(function (x) {
        var u = x && x.data && (x.data.signedUrl || x.data.signedURL);
        if (!u) { if (win) win.close(); return fail('The receipt could not be opened' + (x && x.error ? ': ' + x.error.message : '.')); }
        if (win) win.location.href = u; else w.sw({ icon: 'info', title: 'Receipt', html: '<a class="lk" href="' + esc(u) + '" target="_blank" rel="noopener">Open the receipt ↗</a>' });
      }, function () { if (win) win.close(); fail('No connection.'); });
    });
  };
  w.hubSelIds = function () { return V.sel; };
  w.hubSelRestore = function () { put(byIds(Object.keys(V.sel)).map(function (r) { return Object.assign({}, r, { deleted: false }); }), function (err) { if (err) fail(err); else { V.sel = {}; w.adRender(); } }); };

  /* ---------- styles ---------- */
  function css() {
    if ($('hubcss')) return; var s = d.createElement('style'); s.id = 'hubcss';
    s.textContent = '.hbrow{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:-8px 0 20px;padding:10px 12px;border:1px solid var(--ln,#e3e8ef);border-radius:14px;background:#fafcf6}.hbrow>b{font-size:12px;letter-spacing:.08em;color:#55606e;margin-right:4px}' +
      '.hblink{display:flex;align-items:center;gap:14px;flex-wrap:wrap;background:#f3f8ec;border:1px solid #d6e9bf;border-radius:14px;padding:12px 16px;margin:0 0 16px}.hbli{font-size:24px;line-height:1}.hblt{flex:1 1 260px;min-width:0;display:flex;flex-direction:column;gap:2px}.hblt b{font-size:14px}.hblu{font:600 13px/1.4 Inter,sans-serif;color:#2563eb;word-break:break-all}.hbla{display:flex;gap:8px;flex-wrap:wrap}.hbla .btn{height:34px!important;padding:0 14px!important;font-size:13px!important}' +
      '.hbt{display:flex;justify-content:space-between;gap:14px;flex-wrap:wrap;align-items:flex-start;margin-bottom:16px}.hba{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.hba .btn,.hba label.btn{box-sizing:border-box;height:42px;margin:0;padding:0 18px!important;font:700 14px/1 Inter,sans-serif!important;text-transform:none!important;letter-spacing:0!important;border-radius:999px!important;white-space:nowrap}' +
      '.hbf{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 10px}.hbf>b{font-size:12px;letter-spacing:.08em;color:#55606e;min-width:64px}' +
      '.hbs{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:12px 0 14px}.hbs input,.hbs select{max-width:320px;margin:0}.hbs select{width:auto;min-width:150px}.hbn{background:#e3efff;color:#1d4fa3;font-weight:700;border-radius:999px;padding:6px 12px;font-size:13px}' +
      '.hbtbl{width:100%;border-collapse:collapse}.hbtbl th{text-align:left;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#55606e;padding:10px 10px;border-bottom:1px solid var(--ln,#e3e8ef);white-space:nowrap}.hbtbl td{padding:12px 10px;border-bottom:1px solid var(--ln,#eef1f5);vertical-align:middle}' +
      '.hbp{display:inline-block;border-radius:999px;padding:4px 10px;font-size:12.5px;font-weight:700;white-space:nowrap}.hbact{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}.hbsm{padding:6px 10px!important;font-size:13px!important;min-height:0}.hbdel{background:#d93025!important;border-color:#d93025!important;color:#fff!important}' +
      '.hbcode{background:#f1f3f6;border-radius:6px;padding:3px 6px;font-size:12.5px}.hbrole{border:1.5px solid #7fae2e;color:#3d6b0e;border-radius:999px;padding:3px 10px;font-weight:700;font-size:12px}.hbbulk{display:flex;gap:8px;align-items:center;flex-wrap:wrap;background:#fff8e1;border-radius:12px;padding:8px 12px;margin:0 0 10px}' +
      '.hbkv{display:flex;justify-content:space-between;gap:10px;padding:7px 0;border-bottom:1px solid var(--ln,#eef1f5)}.hbkv span{color:#55606e}' +
      '.hbcr{display:grid;gap:10px}.hbcri{padding:14px 16px}.hbcrh{display:grid;grid-template-columns:minmax(180px,1.4fr) 1fr auto auto 20px;gap:14px;align-items:center;cursor:pointer}.hbsc b{font-size:22px}.hbcrd{margin-top:12px;border-top:1px solid var(--ln,#eef1f5);padding-top:8px}' +
      '.adl{display:grid;grid-template-columns:248px minmax(0,1fr);gap:22px;align-items:start}.ads{position:sticky;top:12px;background:#fff;border:1px solid var(--ln,#e3e8ef);border-radius:16px;padding:12px;max-height:calc(100vh - 24px);overflow:auto}' +
      '.ads .adsh,.ads .hbrow>b{display:block;font-size:11px;letter-spacing:.1em;color:#6b7686;margin:6px 8px 6px;font-weight:800}.ads .xo,.ads .hbrow{display:flex;flex-direction:column;gap:2px;margin:0;padding:0;border:0;background:none;flex-wrap:nowrap}.ads .hbrow{margin-top:12px;padding-top:10px;border-top:1px solid var(--ln,#e3e8ef)}' +
      '.ads .chip{display:block;width:100%;text-align:left;border:0;border-radius:10px;padding:9px 12px;background:none;font-weight:600;color:#1f2d44;white-space:normal}.ads .chip:hover{background:#f1f6e8}.ads .chip.on{background:#e6f2d4;color:#3d6b0e}' +
      '.rgpm{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:4px 0 14px}.rgpm .fxpick{margin:0;align-items:flex-start}.rgpm .fxpick span{line-height:1.35}.rgpm small{display:block;font-weight:500;color:#64748b;font-size:12.5px;margin-top:3px}@media(max-width:560px){.rgpm{grid-template-columns:1fr}}#rgf .rgman[hidden]{display:none!important}' +
      '.rgcp .rgcpr{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.rgcp .rgcpr input{flex:1 1 200px;text-transform:uppercase;letter-spacing:.04em}.rgcp .rgcpr .btn{padding:10px 18px}.rgcpm{margin:8px 0 0;font-size:13.5px;min-height:0}.rgcpm:empty{display:none}.rgcpm.cpok{color:#2e7d32;font-weight:600}.rgcpm.cpbad{color:#b3261e}.rgcp .lk{border:0;background:none;padding:0 4px;font-size:13px;color:#b3261e;cursor:pointer;text-decoration:underline}.rgpkg{display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:12px 14px;border:2px solid #0b3272;border-radius:14px;background:#f2f6fd}.rgpkg>div{flex:1;min-width:180px}.rgpkg .rgpk1{font-size:26px}' +
      // the Fee Payment page in the checkout look
      '#register .rgck-w{max-width:1120px;margin:0 auto;padding:28px 20px 40px}#register .rgck>div>label{display:block;margin:14px 0 6px}#register .rgck input:not([type=checkbox]):not([type=radio]),#register .rgck select{width:100%;box-sizing:border-box}' +
      '.rgg2{display:grid;grid-template-columns:1fr 1fr;gap:12px}@media(max-width:560px){.rgg2{grid-template-columns:1fr}}.rgct{display:flex;gap:18px;margin:0 0 8px;font-size:14px}.rgct label{display:flex;align-items:center;gap:6px;cursor:pointer;margin:0;text-transform:none;letter-spacing:0;font-weight:500}.rgct input{width:auto!important;margin:0}' +
      '.rgord{position:sticky;top:12px}.rgoi{display:flex;gap:12px;align-items:center;margin:14px 0}.rgoi .ico{margin:0;flex:none}.rgck .rgcpr{display:flex;gap:8px;margin:12px 0 0}.rgck .rgcpr input{flex:1}.rgrow{display:flex;justify-content:space-between;margin:8px 0;font-size:15px}.rgrow.rgsm{font-size:13.5px;color:var(--mu,#64748b);margin:4px 0}' +
      '.rgdue{display:flex;justify-content:space-between;align-items:baseline;border-top:1px solid var(--ln,#e2e8f0);margin:14px 0 10px;padding-top:14px;font-size:20px}.rgdue b:last-child{color:#3f7d12}.rgok{list-style:none;padding:0;margin:0 0 12px;font-size:13.5px;color:var(--mu,#64748b)}.rgok li{margin:5px 0}.rgok li:before{content:"✓ ";color:#3f7d12;font-weight:700}' +
      '.rgtc{display:flex!important;gap:10px;align-items:flex-start;text-transform:none!important;letter-spacing:0!important;font-weight:500!important;font-size:13px;margin:6px 0 12px!important;cursor:pointer}.rgtc input{width:auto!important;margin:3px 0 0}.rgpay{width:100%;padding:14px;font-size:16px}' +
      '.rgbad{display:grid;grid-template-columns:1fr 1fr;gap:6px 12px;font-size:12.5px;color:var(--mu,#64748b)}' +
      '.rgqr{display:flex;gap:14px;align-items:center;margin:14px 0 4px;padding:12px;border:1px solid #e3e8ef;border-radius:14px;background:#fafcf6}.rgqr img{width:200px;height:auto;max-height:300px;object-fit:contain;background:#fff;border-radius:10px;border:1px solid #e3e8ef;flex:none}.rgamt{display:inline-block;margin-top:8px;font:800 22px Inter,sans-serif;color:#0b3272}.rgah{margin:6px 0 0;font-size:13px}@media(max-width:520px){.rgqr{flex-direction:column;align-items:center;text-align:center}.rgqr img{width:min(260px,100%)}}' +
      '.adm{min-width:0}' +
      '.hbpg{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin:14px 0 0}.hbpgb{display:flex;align-items:center;gap:10px}.hbpgn{font-weight:700;font-size:13.5px;color:#1f2d44}.hbpg .btn[disabled]{opacity:.45;cursor:default}' +
      '.adgp{margin:0 0 6px}.adgp.shut .adgb{display:none!important}.adg{display:flex;align-items:center;gap:10px;width:100%;margin:0;padding:10px 10px;border:0;border-radius:10px;background:none;cursor:pointer;font:800 11.5px Inter,sans-serif;letter-spacing:.1em;color:#55606e;text-align:left}' +
      '.adg:hover{background:#f4f6f9}.adgi{font-size:15px;letter-spacing:0}.adgl{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:.06em}.adgn{font-size:11px;letter-spacing:0;padding:1px 7px;border-radius:999px;background:#eef1f5;color:#55606e}.adgc{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;transition:transform .2s}.adgp.shut .adgc{transform:rotate(-90deg)}' +
      '.ads .adgb{margin:2px 0 6px 12px!important;padding:0 0 0 10px!important;border-left:1px solid #e3e8ef!important;border-top:0!important}' +
      '@media(max-width:900px){.adl{grid-template-columns:1fr}.ads{position:static;max-height:none}.ads .xo,.ads .hbrow{flex-direction:row;flex-wrap:wrap;gap:6px}.ads .chip{width:auto;background:#f4f6f9}}' +
      '@media(max-width:700px){.hbcrh{grid-template-columns:1fr auto}.hbcrh>div:nth-child(2),.hbcrh>div:nth-child(4){grid-column:1/-1}.hbact{justify-content:flex-start}}';
    d.head.appendChild(s);
  }

  /* ---------- Admin: add the Career Hub row and pages ---------- */
  // Only Students and Users display login accounts. Registrations uses the course filter.
  function loadTabData(tab, redraw) {
    if (!H.cloud || !staffCloud()) return;
    if ((tab === 'student' || tab === 'user') && !H.acc && !H.loadingAccounts) {
      H.loadingAccounts = true;
      w.sbGet(function (c) {
        accounts(c, function () {
          H.loadingAccounts = false;
          if (location.hash === '#admin' && /^(student|user)$/.test(TAB[w.AT])) redraw();
        });
      });
    }
    if (tab === 'registration' && !PROG && !H.loadingPrograms && !H.programsFailed) {
      H.loadingPrograms = true;
      w.hubPrograms(function () {
        H.loadingPrograms = false;
        H.programsFailed = !PROG;
        if (PROG && location.hash === '#admin' && TAB[w.AT] === 'registration') redraw();
      });
    }
  }
  function hook() {
    var orig = w.adRender; if (typeof orig != 'function' || orig.__hub) return;
    var nw = function () {
      // a page reload keeps the Career Hub page that was open (this browser tab only)
      if (!nw.__back) { nw.__back = 1; try { var sa = sessionStorage.getItem('sf_at'); if (sa && TAB[sa] && w.AT == 'ov') w.AT = sa; var ba = w.pageBack && w.pageBack('admin'); if (ba) w.AT = ba; } catch (e) { /* storage blocked */ } }
      try { sessionStorage.setItem('sf_at', w.AT); } catch (e) { /* storage blocked */ }
      var mine = TAB[w.AT];
      if (H.loaded && !H.busy && !H.cloud && !H.err && staffCloud()) H.loaded = false; // staff sign-in finished after the first load
      if (mine) { var keep = w.AT; w.AT = '__hub'; orig.apply(this, arguments); w.AT = keep; } else orig.apply(this, arguments);
      var b = $('adb'); if (!b) return; css();
      var bar = b.querySelector('.xo'); if (bar) bar.querySelectorAll('.chip.on').forEach(function (c) { if (mine) c.classList.remove('on'); });
      var row = d.createElement('div'); row.className = 'hbrow';
      row.innerHTML = '<b>CAREER HUB</b>' + Object.keys(K).map(function (k) { var n = k == 'registration' ? rowsOf(k).filter(function (r) { return !r.deleted && r.status == 'pending'; }).length : 0; return '<span class="chip' + (w.AT == K[k].tab ? ' on' : '') + '" onclick="AT=\'' + K[k].tab + '\';hubResetView();adRender()">' + (w.dashIco ? w.dashIco(K[k].ico) : '') + K[k].label + (n ? ' (' + n + ')' : '') + '</span>'; }).join('');
      if (bar) bar.insertAdjacentElement('afterend', row); else b.insertBefore(row, b.firstChild);
      adminOn();
      if (!mine) { layout(b); if (w.dashTopBar) w.dashTopBar(); if (!H.loaded && !H.busy) load(function () { if (location.hash === '#admin') nw(); }); return; }
      Array.prototype.slice.call(b.children).forEach(function (c) { if (c !== bar && c !== row) c.remove(); });
      var box = d.createElement('div'); box.className = 'card'; box.style.padding = '20px';
      if (!H.loaded) { box.innerHTML = '<p class="meta">Loading…</p>'; b.appendChild(box); layout(b); if (!H.busy) load(function () { if (location.hash === '#admin') nw(); }); return; }
      loadTabData(mine, nw);
      box.innerHTML = (H.cloud ? '' : '<div class="hbbulk" style="background:#eef6ff">ℹ️ ' + (sb() && w.CLOUD && w.CLOUD.uid && H.err ? 'The Career Hub table is not ready (' + esc(H.err) + '). Check that the InGage backend is running and connected to MongoDB. ' : sb() ? 'Signed in with the admin username only: ' : '') + 'Changes are saved in this browser only, and answers sent from other devices are not shown. Log in to Admin with your staff email to see everything.</div>') + PAGE[mine]();
      b.appendChild(box);
      layout(b);
      if (w.dashTopBar) w.dashTopBar(); // the page name in the top bar
    };
    nw.__hub = 1; w.adRender = nw;
    // safety net: if other code redraws Admin with an older renderer (no sidebar / Career Hub), draw it again
    if (w.MutationObserver && $('adb') && !$('adb').__hubmo) {
      var tries = [];
      $('adb').__hubmo = new w.MutationObserver(function () {
        var b = $('adb'); if (!b || (location.hash || '') != '#admin' || b.querySelector(':scope > .adl') || !b.querySelector(':scope > .xo')) return;
        var now = Date.now(); tries = tries.filter(function (t) { return now - t < 2000; }); if (tries.length >= 3) return; tries.push(now);
        setTimeout(function () { if (!b.querySelector(':scope > .adl')) w.adRender(); }, 0);
      });
      $('adb').__hubmo.observe($('adb'), { childList: true });
    }
  }
  /* admin layout: a left menu (Learning tabs, then Career Hub) and the page on the right */
  var LICO = { ov: 'chart', crs: 'book', ln: 'users', sk: 'target', mirp: 'brief', pay: 'card', qr: 'qr', dbt: 'chat', task: 'flask', jobs: 'brief', apps: 'mail', hack: 'trophy', cert: 'award', mcq: 'list', perr: 'alert' };
  function layout(b) {
    if (b.querySelector(':scope > .adl')) return;
    var bar = b.querySelector(':scope > .xo'), row = b.querySelector(':scope > .hbrow'); if (!bar && !row) return;
    var g = d.createElement('div'), side = d.createElement('aside'), main = d.createElement('div');
    g.className = 'adl'; side.className = 'ads'; main.className = 'adm';
    Array.prototype.slice.call(b.childNodes).forEach(function (n) { if (n === bar || n === row) return; main.appendChild(n); });
    if (w.dashTop) side.insertAdjacentHTML('beforeend', w.dashTop('a'));
    var group = function (key, icon, label, list) {
      var box = d.createElement('div'); box.className = 'adgp'; box.setAttribute('data-g', key);
      box.innerHTML = '<button type="button" class="adg" aria-expanded="true" aria-controls="adg_' + key + '" onclick="hubGrp(\'' + key + '\')"><span class="adgi" aria-hidden="true">' + icon + '</span><span class="adgl">' + label + '</span><span class="adgn"></span><svg class="adgc" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>';
      list.id = 'adg_' + key; list.classList.add('adgb'); box.appendChild(list); side.appendChild(box);
    };
    // Learning items: the same line icons and left alignment as the Career Hub items (instead of emoji)
    if (bar && w.dashIco) bar.querySelectorAll('.chip').forEach(function (c) {
      var k = (/AT='(\w+)'/.exec(c.getAttribute('onclick') || '') || [])[1], n = LICO[k]; if (!n || c.querySelector('.dic')) return;
      var t = c.textContent.replace(/^[^A-Za-z0-9]+/, '').trim(); c.innerHTML = w.dashIco(n) + '<span>' + esc(t) + '</span>';
    });
    var gi = function (n, e) { return w.dashIco ? w.dashIco(n) : e; };
    if (bar) { bar.removeAttribute('style'); group('learn', gi('book', '📘'), 'LEARNING', bar); }
    if (row) { var hb = row.querySelector(':scope > b'); if (hb) hb.remove(); group('hub', gi('brief', '💼'), 'CAREER HUB', row); }
    if (w.dashBottom) side.insertAdjacentHTML('beforeend', '<div class="dsp"></div>' + w.dashBottom());
    g.appendChild(side); g.appendChild(main); b.appendChild(g);
    grpApply();
  }
  /* sidebar groups open and close like an accordion; the group of the open page starts open */
  var GRP = {};
  function grpApply() {
    Array.prototype.forEach.call(d.querySelectorAll('.ads .adgp'), function (box) {
      var k = box.getAttribute('data-g'), list = box.querySelector('.adgb'), act = !!(list && list.querySelector('.chip.on'));
      var open = GRP[k] == null ? act : GRP[k];
      box.classList.toggle('shut', !open); box.classList.toggle('act', act);
      var bt = box.querySelector('.adg'); if (bt) bt.setAttribute('aria-expanded', String(open));
      var n = list ? list.querySelectorAll('.chip').length : 0, cn = box.querySelector('.adgn'); if (cn) cn.textContent = n;
    });
  }
  w.hubGrp = function (k) {
    var box = d.querySelector('.ads .adgp[data-g="' + k + '"]'); if (!box) return;
    GRP[k] = box.classList.contains('shut'); grpApply();
  };
  function adminOn() { d.body.classList.toggle('adm-on', (location.hash || '') == '#admin'); if (w.dashSync) w.dashSync(); }
  w.addEventListener('hashchange', adminOn);
  w.hubResetView = function () { V.q = ''; V.sel = {}; V.open = {}; V.pg = 0; };
  hook();
  // a reload on #admin can draw Admin before this file is ready: draw it again with the sidebar and Career Hub
  function redrawAdmin() {
    var b = $('adb'); if ((location.hash || '') != '#admin' || !b || !b.firstChild || b.querySelector(':scope > .adl') || !w.US || w.US.role != 'a') return;
    w.adRender();
  }
  if (d.readyState == 'complete') setTimeout(redrawAdmin, 0); else { d.addEventListener('DOMContentLoaded', function () { setTimeout(redrawAdmin, 0); }); w.addEventListener('load', redrawAdmin); }

  /* ---------- All courses: the InGage + Google programs as course cards (chip "InGage + Google") ---------- */
  function gCards(list, cls) {
    var site = /ingageedutech\.com$|^localhost$|^127\./.test(location.hostname) ? '' : 'https://www.ingageedutech.com';
    return list.map(function (p) {
      var img = img0(p.image), m = money(p.price);
      var free = !(+p.price) && p.price !== '' && p.price != null;
      return '<a class="card cc kc gcard' + (cls ? ' ' + cls : '') + '" target="_top" href="' + (p.slug ? site + '/courses/' + esc(p.slug) : '#register') + '"' + (p.slug ? '' : ' onclick="HUB_PRE=this.dataset.t" data-t="' + esc(p.title) + '"') + '>' +
        '<div class="top kcm"><div class="kci">' + (img ? '<img src="' + esc(img) + '" alt="' + esc(p.title) + '" loading="lazy" onerror="this.remove()">' : '<span class="kce">☁️</span>') + '</div><span class="kco"></span>' +
        '<span class="kcb"><span class="kcg"><i style="color:#4285F4">G</i><i style="color:#EA4335">o</i><i style="color:#FBBC05">o</i><i style="color:#4285F4">g</i><i style="color:#34A853">l</i><i style="color:#EA4335">e</i></span><em>|</em>in<b>Gage</b></span>' +
        '<div class="ctag kcx">' + (free ? '<span class="kcp">Complimentary</span>' : '<span class="kcp">Google certification</span><span class="kcp">📈 High demand</span>') + '</div></div>' +
        '<div class="kcy"><div class="kcr"><div class="kcl"><h3 title="' + esc(p.title) + '">' + esc(p.title) + '</h3><p class="kcs">Google &amp; InGage EduTech • ' + esc(p.category || 'Google program') + '</p></div>' +
        '<div class="kct">' + (m != '—' ? '<span class="cfee' + (/^₹/.test(m) ? '' : ' free') + '"><b>' + m + '</b></span>' : '') + '</div></div><div class="price">View course →</div></div></a>';
    }).join('');
  }
  w.hubCards = gCards;
  function addGoogle() {
    var ch = $('chips'), cl = $('cl'); if (!ch || !cl || !w.hubPrograms) return;
    // a count on every category tab, like the website's course tabs
    var V = w.cxVis ? w.cxVis() : [];
    Array.prototype.forEach.call(ch.querySelectorAll('.chip'), function (e) {
      if (e.querySelector('.cn')) return;
      var n = e.textContent, k = n == 'All' ? V.length : V.filter(function (c) { return w.catOf && w.catOf(c) == n; }).length;
      e.insertAdjacentHTML('beforeend', '<span class="cn">' + k + '</span>');
    });
    // InGage + Google programs have their own page on the website (/google-courses), not this list
  }
  function hookList() {
    if (typeof w.render != 'function' || w.render.__g) return;
    var r0 = w.render, r1 = function () { var x = r0.apply(this, arguments); addGoogle(); return x; };
    r1.__g = 1; w.render = r1;
    if ($('cl') && $('cl').children.length) addGoogle();
  }
  hookList();
  w.addEventListener('load', hookList);

  /* ---------- public registration form (#register) ---------- */
  // The live site (Scan QR off, CCAvenue on) shows it as the course checkout: details and payment method on the left,
  // "Your order" (promo code, GST, due today, terms, Pay) on the right. The old form stays for Scan QR / "I already paid".
  function ckLook() { return !(w.qrOn && w.qrOn()) && !(w.onlinePayOn && !w.onlinePayOn()); }
  var RGM = 'upi', RGCT = 'debit';
  var PMNOTE = {
    upi: 'You pay by UPI (GPay, PhonePe, Paytm, BHIM) on CCAvenue\'s secure page.',
    card: 'You enter the card details on CCAvenue\'s secure page (Visa, Mastercard, RuPay). We never see or store your card.',
    nb: 'You choose your bank on CCAvenue\'s secure page.'
  };
  w.hubPm = function (m) {
    RGM = PMNOTE[m] ? m : 'upi';
    var box = $('rg_pmt'); if (!box) return;
    box.innerHTML = [['upi', '📱', 'UPI'], ['card', '💳', 'Card'], ['nb', '🏦', 'Net banking']].map(function (x) {
      return '<button type="button" class="' + (RGM == x[0] ? 'on' : '') + '" aria-pressed="' + (RGM == x[0]) + '" onclick="hubPm(\'' + x[0] + '\')"><i>' + x[1] + '</i>' + x[2] + '</button>';
    }).join('');
    var tm = w.payTest && w.payTest() ? ' <b>Test mode:</b> no money is charged.' : '';
    $('rg_pmn').innerHTML = (RGM == 'card' ? '<div class="rgct">' + [['debit', 'Debit card'], ['credit', 'Credit card']].map(function (x) {
      return '<label><input type="radio" name="rg_ct" value="' + x[0] + '"' + (RGCT == x[0] ? ' checked' : '') + ' onchange="hubCardType(this.value)"> ' + x[1] + '</label>';
    }).join('') + '</div>' : '') + '<p class="meta">' + PMNOTE[RGM] + tm + '</p>';
  };
  w.hubCardType = function (v) { RGCT = v == 'credit' ? 'credit' : 'debit'; };
  function ckForm(u, sel, inp) {
    var g2 = '<div class="rgg2">', lab = function (id, t) { return '<label for="' + id + '">' + t + '</label>'; };
    return '<div class="two rgck"><div>' +
      '<h2 style="font-size:24px;margin:0 0 4px">Registration</h2><p class="meta" style="margin:0 0 6px">Tell us who is learning. Your certificate will carry this name.</p>' +
      g2 + '<div>' + lab('rg_n', 'Student name') + inp('rg_n', 'text', u.name, 'Full name', ' autocomplete="name"') + '</div>' +
      '<div>' + lab('rg_p', 'Phone') + inp('rg_p', 'tel', '', '10-digit mobile', ' inputmode="tel" maxlength="16" autocomplete="tel"') + '</div></div>' +
      lab('rg_e', 'Email') + inp('rg_e', 'email', /@/.test(u.email || '') ? u.email : '', 'name@email.com', ' autocomplete="email"') +
      lab('rg_co', 'College name') + inp('rg_co', 'text', '', 'Your college') +
      lab('rg_c', PKG ? 'Package' : 'Course') + sel +
      '<input type="radio" name="rg_m" value="rzp" checked hidden><input type="hidden" id="rg_a" value="">' +
      '<h3 style="font-size:18px;margin:22px 0 10px">Payment method</h3><div class="pmt" id="rg_pmt"></div><div id="rg_pmn"></div>' +
      '</div><div class="card rgord"><b style="font-size:18px">Your order</b><div id="rg_ot"></div>' +
      '<div class="rgcpr"><input id="rg_cp" type="text" maxlength="40" autocomplete="off" placeholder="Promo code" aria-label="Promo code" value="' + esc(CPN ? CPN.code : '') + '" onkeydown="if(event.key==\'Enter\'){event.preventDefault();hubCoupon()}">' +
      '<button type="button" class="btn o" id="rg_cpb" onclick="hubCoupon()">Apply</button>' + (CPN ? '<button type="button" class="lk" onclick="hubCouponX()">Remove</button>' : '') + '</div><p class="rgcpm" id="rg_cpm" role="status"></p>' +
      '<div id="rg_sum"></div><p class="meta" id="rg_ah" hidden></p>' +
      '<label class="rgtc"><input type="checkbox" id="rg_tc"> <span>I agree to the Terms &amp; Conditions and the refund policy.</span></label>' +
      '<button class="btn rgpay" id="rg_b" type="button" onclick="hubRegister(this)">Pay securely →</button>' +
      '<p class="meta" style="margin:12px 0 8px">Secured by CCAvenue.</p><div class="rgbad"><span>🔒 Encrypted checkout</span><span>🧾 GST invoice</span><span>🎓 Certificate</span><span>💬 WhatsApp support</span></div>' +
      '</div></div>';
  }
  // "Your order": what is being paid for, the fee, the GST inside it and the amount due today
  function rgOrder(list) {
    var ot = $('rg_ot'), sm = $('rg_sum'); if (!ot || !sm) return;
    var t = PKG ? PKG.name + ' package' : String(($('rg_c') || {}).value || ''), c = !PKG && (w.cxVis ? w.cxVis() : []).filter(function (x) { return String(x.t) == t; })[0];
    var r2 = function (n) { return '₹' + (+n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
    ot.innerHTML = t ? '<div class="rgoi"><div class="ico">' + (PKG ? '📦' : c && c.e ? c.e : '🎓') + '</div><div><b>' + esc(t) + '</b><div class="meta">' +
      (PKG ? (PKG.titles.length ? esc(PKG.titles.join(', ')) : 'Yearly package') : c && c.h ? '⏱ ' + esc(c.h) + ' hours · lifetime access' : 'Lifetime access') + '</div></div></div>'
      : '<p class="meta" style="margin:12px 0">Select the course on the left.</p>';
    var pay = paidAmount();
    if (!t || !(pay > 0)) { sm.innerHTML = t && list === 0 ? '<p class="meta">This course is complimentary: no payment is needed.</p>' : ''; return; }
    var tx = Math.round(pay / 1.18 * 100) / 100, row = function (a, b, cl) { return '<div class="rgrow' + (cl ? ' ' + cl : '') + '"><span>' + a + '</span><span>' + b + '</span></div>'; };
    sm.innerHTML = row(PKG ? 'Package price' : 'Course fee', r2(list > 0 ? list : pay)) +
      (list > pay ? row('Coupon ' + esc(CPN ? CPN.code : ''), '− ' + r2(list - pay), 'rgsm') : '') +
      row('Taxable value', r2(tx), 'rgsm') + row('Includes GST @ 18%', r2(pay - tx), 'rgsm') +
      '<div class="rgdue"><b>Due today</b><b>' + r2(pay) + '</b></div>' +
      '<ul class="rgok"><li>Videos + MCQ tests, step by step</li><li>Lifetime access</li><li>Certificate on completion</li><li>GST invoice available</li></ul>';
  }
  function regSection() {
    if ($('register')) return;
    var host = $('courses') && $('courses').parentNode; if (!host) return;
    var s = d.createElement('section'); s.className = 'v'; s.id = 'register';
    s.innerHTML = '<div class="crx"><div class="crx-w"><div class="crx-card">' +
      (w.feeSide ? w.feeSide() : '') + // the panel; hub-forms.js adds it when it loads after this script
      '<div class="crx-main"><h2>Fee Payment</h2><p class="crx-sub">Fill in the payment details and upload the receipt.</p><div class="crx-body" id="rgf"></div></div></div></div></div>';
    host.insertBefore(s, $('courses').nextSibling);
  }
  // every course a student can pay for: InGage + Google programs and InGage courses
  function payCourses() {
    var g = courseNames(), c = [];
    try { c = (w.cxVis ? w.cxVis() : []).filter(function (x) { return !x.soon; }).map(function (x) { return String(x.t); }); } catch (e) { /* not ready */ }
    return { g: g, c: c.filter(function (t) { return g.indexOf(t) < 0; }) };
  }
  // the course name a website page sends ("Google Data Analytics", "Google Cloud Computing Foundation (GCCF)") → the fee form's option
  function pickCourse(list, want) {
    if (!want) return '';
    var n = function (v) { return String(v || '').toLowerCase().replace(/\(.*?\)/g, ' ').replace(/\bprogram\b|\bcertificate\b/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim(); };
    var ab = function (v) { var m = /\(([^)]+)\)/.exec(v || ''); return m ? m[1].toLowerCase().replace(/[^a-z0-9]/g, '') : ''; };
    var x = n(want), a = ab(want);
    return list.filter(function (t) { return t == want; })[0] || list.filter(function (t) { return n(t) == x; })[0] ||
      (a ? list.filter(function (t) { return ab(t) == a; })[0] : '') ||
      list.filter(function (t) { var y = n(t); return y && x && (y.indexOf(x) > -1 || x.indexOf(y) > -1); })[0] || '';
  }
  w.hubPickCourse = pickCourse;
  /* "Sign up to continue" on a website course page: sign up / log in, then Registration & payment with that course picked */
  w.hubSignupFor = function (title) {
    title = String(title || '').trim();
    if (w.US && w.US.role != 'a') { w.HUB_PRE = title; if (/^#register/.test(location.hash)) regForm(); else w.nav('register'); return; }
    w.REGN = title;
    try { sessionStorage.setItem('sf_regn', JSON.stringify({ t: title, at: Date.now() })); } catch (e) { /* storage blocked */ }
    if (!/^#register/.test(location.hash)) { w.HUB_PRE = title; w.nav('register'); }
    if (w.showLogin) { w.showLogin(); if (w.step) w.step(3); }
    var nt = $('lnote'); if (nt) nt.innerHTML = '<div class="ok" style="display:block;margin:0 0 14px">Sign up or log in to continue to <b>registration &amp; payment</b>' + (title ? ' for <b>' + esc(title) + '</b>' : '') + '.</div>';
  };
  // after sign-up / log in (also back from Google sign-in): the course page's registration, if one is waiting (30 minutes)
  w.hubRegNext = function () {
    var t = w.REGN; w.REGN = null;
    try { var o = JSON.parse(sessionStorage.getItem('sf_regn') || 'null'); sessionStorage.removeItem('sf_regn'); if (!t && o && Date.now() - o.at < 18e5) t = o.t; } catch (e) { /* storage blocked */ }
    if (t == null) return false;
    w.REG_LAST = t; // the website's embed layer reads this after Google sign-in (see Edutech public/lms/embed.js)
    w.HUB_PRE = t; if (/^#register/.test(location.hash)) regForm(); else w.nav('register');
    return true;
  };

  // a yearly package chosen on the dashboard (Packages → Choose → courses): paid with this form instead of a course
  var PKG = null;
  // a coupon typed on the form: { code, pct | amt, min, for } (checked by the server; every payment applies it again there)
  var CPN = null;
  w.hubPayPackage = function (p) {
    CPN = null;
    PKG = p && p.code ? { code: p.code, name: p.name, amount: +p.amount || 0, price: +p.price || +p.amount || 0, credit: +p.credit || 0, creditFrom: p.creditFrom || '', courses: (p.courses || []).slice(), titles: (p.titles || []).slice() } : null;
    if (/^#register/.test(location.hash)) { regForm(); w.scrollTo(0, 0); } else w.nav('register');
  };
  w.hubPkgClear = function () { PKG = null; CPN = null; regForm(); };
  function regForm(msg) {
    css(); // the form styles (QR box) also outside Admin
    var f = $('rgf'); if (!f) return;
    var u = w.US || {}, pre = w.HUB_PRE || (/[?&]course=([^&#]+)/.exec(location.search) || [])[1]; w.HUB_PRE = '';
    pre = pre ? decodeURIComponent(String(pre).replace(/\+/g, ' ')) : '';
    var n = 0, q = function (id, lab, inner, help, cls) { n++; return '<div class="fxq' + (cls ? ' ' + cls : '') + '"><label for="' + id + '"><span class="fxn">' + n + '</span>' + lab + ' <i>*</i></label>' + (help ? '<p class="fxh">' + help + '</p>' : '') + inner + '</div>'; };
    var inp = function (id, type, val, ph, extra) { return '<input id="' + id + '" type="' + type + '" value="' + esc(val || '') + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + (extra || '') + '>'; };
    var want = pre, opts = function (cur) {
      var P = payCourses(); pre = cur || pickCourse(P.g.concat(P.c), want);
      var opt = function (t) { return '<option' + (t == pre ? ' selected' : '') + '>' + esc(t) + '</option>'; };
      return '<option value="">Select the course…</option>' + (P.g.length ? '<optgroup label="InGage + Google courses">' + P.g.map(opt).join('') + '</optgroup>' : '') + (P.c.length ? '<optgroup label="InGage courses">' + P.c.map(opt).join('') + '</optgroup>' : '');
    };
    var sel = PKG ? '<div class="rgpkg"><span class="rgpk1">📦</span><div><b>' + esc(PKG.name) + ' package</b> · ₹' + PKG.amount.toLocaleString('en-IN') +
        (PKG.titles.length ? '<div class="meta">Courses: ' + PKG.titles.map(esc).join(', ') + '</div>' : '') + '</div><button type="button" class="btn o hbsm" onclick="hubPkgClear()">Pay for a course instead</button></div>' +
        '<input type="hidden" id="rg_c" value="' + esc(PKG.name + ' package') + '">'
      : '<select id="rg_c" onchange="hubFee()">' + opts() + '</select>', first = pre;
    if (ckLook()) { // the live site: the course checkout look (details + payment method | your order)
      var sec = $('register');
      if (sec && !sec.querySelector('.rgck-w')) { sec.innerHTML = '<div class="rgck-w"><div id="rgf"></div></div>'; f = $('rgf'); }
      f.innerHTML = (msg || '') + ckForm(u, sel, inp);
      w.hubFee(); w.hubPm(RGM);
      if (sb() && !PROG) w.hubPrograms(function (l) { var c = $('rg_c'); if (!l.length || !c || !f.contains(c) || c.tagName != 'SELECT') return; c.innerHTML = opts(c.value != first ? c.value : ''); w.hubFee(); });
      return;
    }
    f.innerHTML = (msg || '') +
      // online payment (CCAvenue) off: only "I already paid" (QR / bank + receipt), so no choice is shown
      (w.onlinePayOn && !w.onlinePayOn() ? '' : w.qrOn && !w.qrOn() ? '<input type="radio" name="rg_m" value="rzp" checked hidden>' + // Scan QR off: online payment only
        '<div class="rgonl" id="rg_pp"><b style="display:block;font-size:14px;margin:12px 0 0">Pay with</b>' + (w.payPickHtml ? w.payPickHtml('rg_pm') : '') + '</div><div id="rg_banks" class="rgonl"></div>' : '<div class="rgpm" role="radiogroup" aria-label="How do you want to pay?"><label class="fxpick"><input type="radio" name="rg_m" value="rzp" checked onchange="hubPayMode()"><span>💳 <b>Pay online now</b><small>CCAvenue · UPI, cards, net banking' + (w.rzpTest && w.rzpTest() ? ' · test mode, no money is charged' : '') + '</small></span></label>' +
      '<label class="fxpick"><input type="radio" name="rg_m" value="qr" onchange="hubPayMode()"><span>🔳 <b>I already paid</b><small>By the QR code or a bank transfer: upload the receipt</small></span></label></div>' +
        '<div class="rgonl" id="rg_pp"><b style="display:block;font-size:14px;margin:12px 0 0">Pay with</b>' + (w.payPickHtml ? w.payPickHtml('rg_pm') : '') + '</div><div id="rg_banks" class="rgonl"></div>') +
      (w.qrPic && w.qrPic() ? '<div class="rgqr rgman"><img src="' + esc(w.qrPic()) + '" alt="UPI QR code to pay ingage EduTech" onerror="this.parentNode.style.display=\'none\'"><div><b>Scan &amp; pay</b><p class="meta" style="margin:6px 0 0">Scan this QR in GPay, PhonePe, Paytm, BHIM or any UPI app (or pay by RuPay, Visa or Mastercard) to INGAGE TECHNOLOGIES and pay the course fee. Then fill in the details below and upload the payment screenshot.</p><span class="rgamt" id="rg_qa"></span></div></div>' : '') +
      '<p class="fxreq"><i>*</i> marks a required question.</p>' +
      q('rg_n', 'Student Name', inp('rg_n', 'text', u.name, 'Full name', ' autocomplete="name"')) +
      q('rg_p', 'Student Phone Number', inp('rg_p', 'tel', '', '+91 98765 43210', ' autocomplete="tel"')) +
      q('rg_co', 'College Name', inp('rg_co', 'text', '', 'Your college')) +
      q('rg_c', PKG ? 'Package' : 'Course Name', sel) +
      '<div class="fxq rgcp"><label for="rg_cp">Coupon code <small>(optional)</small></label><p class="fxh">Have a discount code? Apply it before you pay.</p>' +
        '<div class="rgcpr"><input id="rg_cp" type="text" maxlength="40" autocomplete="off" placeholder="Enter coupon code" value="' + esc(CPN ? CPN.code : '') + '" onkeydown="if(event.key==\'Enter\'){event.preventDefault();hubCoupon()}">' +
        '<button type="button" class="btn o hbsm" id="rg_cpb" onclick="hubCoupon()">Apply</button>' + (CPN ? '<button type="button" class="lk" onclick="hubCouponX()">Remove</button>' : '') + '</div><p class="rgcpm" id="rg_cpm" role="status"></p></div>' +
      q('rg_a', 'Paid Amount (₹)', inp('rg_a', 'number', '', 'Select the course first', ' min="0" step="1" inputmode="numeric" readonly aria-readonly="true" tabindex="-1"') + '<p class="meta rgah" id="rg_ah"></p>') +
      q('rg_pn', 'Payee Name (Paid Account Holder Name)', inp('rg_pn', 'text', '', 'Name on the bank / UPI account that paid'), '', 'rgman') +
      q('rg_d', 'Fee Paid Date', inp('rg_d', 'date', new Date().toISOString().slice(0, 10), '', ' max="' + new Date().toISOString().slice(0, 10) + '"'), '', 'rgman') +
      q('rg_t', 'Transaction ID', inp('rg_t', 'text', '', 'From your payment app or bank'), '', 'rgman') +
      q('rg_u', 'UTR No', inp('rg_u', 'text', '', '12-digit UTR / UPI reference', ' inputmode="numeric" maxlength="22"'), PKG ? 'The 12-digit UPI transaction ID: your package starts when our team confirms it.' : '', 'rgman') +
      q('rg_e', 'E-Mail ID', inp('rg_e', 'email', /@/.test(u.email || '') ? u.email : '', 'name@email.com', ' autocomplete="email"')) +
      q('rg_f', 'Receipt Proof (Screenshot)', '<label class="fxfile"><input id="rg_f" type="file" accept="image/*,application/pdf" onchange="hubFileName(this)"><span id="rg_fn">📎 Choose a screenshot or PDF (max 5 MB)</span></label>', 'Upload the payment screenshot showing the amount, date and UTR.', 'rgman') +
      '<button class="btn fxsub" id="rg_b" type="button" onclick="hubRegister(this)">Submit payment details →</button><p class="meta" style="margin:10px 0 0">We use these details only to verify your payment and open your course.</p>';
    w.hubFee();
    w.hubPayMode();
    if (w.payBanksInto && $('rg_banks')) w.payBanksInto('rg_banks');
    // the Google programs come from the server: add them to the list when they arrive, keeping a course already picked
    if (sb() && !PROG) w.hubPrograms(function (l) { var c = $('rg_c'); if (!l.length || !c || !f.contains(c)) return; c.innerHTML = opts(c.value != first ? c.value : ''); w.hubFee(); });
  }
  // Pay online (CCAvenue) or "I already paid" (QR / bank: payee, date, transaction ID, UTR and receipt)
  var payMode = function () { var r = d.querySelector('input[name="rg_m"]:checked'); return r ? r.value : 'qr'; };
  var btnLabel = function () { var a = +String(($('rg_a') || {}).value || ''); return payMode() == 'rzp' ? (a > 0 ? 'Pay ₹' + a.toLocaleString('en-IN') + (ckLook() ? ' securely →' : ' with CCAvenue →') : ckLook() ? 'Pay securely →' : 'Pay with CCAvenue →') : 'Submit payment details →'; };
  w.hubPayMode = function () {
    var on = payMode() == 'rzp';
    Array.prototype.forEach.call(d.querySelectorAll('#rgf .rgman'), function (e) { e.hidden = on; });
    Array.prototype.forEach.call(d.querySelectorAll('#rgf .rgonl'), function (e) { e.hidden = !on; });
    var b = $('rg_b'); if (b && !b.disabled) b.textContent = btnLabel();
  };
  /* the course fee: InGage + Google programs (Admin → Courses) and InGage courses */
  function feeOf(t, progs) {
    if (!t) return null;
    var g = (progs || (sb() ? PROG || [] : SEED)).filter(function (p) { return p.title == t; })[0];
    if (g) return g.price === '' || g.price == null ? null : +g.price;
    var c = (w.cxVis ? w.cxVis() : []).filter(function (x) { return String(x.t) == t; })[0];
    return c && +c.f > 0 ? +c.f : null;
  }
  w.hubFee = function () {
    var c = $('rg_c'), a = $('rg_a'), h = $('rg_ah'), qa = $('rg_qa'); if (!c || !a) return;
    if (PKG) { // a package: its price less any credit of a package bought before, worked out by the server; then the coupon
      var pp = cpPay(PKG.amount, PKG.code);
      a.readOnly = true; a.value = pp; a.setAttribute('data-fee', String(pp));
      if (h) h.innerHTML = (PKG.credit ? 'Package price ₹' + (PKG.price || 0).toLocaleString('en-IN') + ' − ₹' + PKG.credit.toLocaleString('en-IN') + ' ' + (PKG.creditFrom ? PKG.creditFrom + ' ' : '') + 'credit = ₹' : 'Package price: ₹') + PKG.amount.toLocaleString('en-IN') + cpLine(PKG.amount, pp) + '. ' + (payMode() == 'rzp' ? 'You pay this amount in the CCAvenue window.' : 'Pay this amount using the QR above.');
      if (qa) qa.textContent = 'Pay ₹' + pp.toLocaleString('en-IN');
      var pb = $('rg_b'); if (pb && !pb.disabled) pb.textContent = btnLabel();
      rgOrder(PKG.amount);
      return;
    }
    var t = c.value, set = function (p0) {
      if ($('rg_c') !== c || c.value != t) return; // the form changed meanwhile
      var p = p0 > 0 ? cpPay(p0, t) : p0;
      // the amount is the course fee: never typed by the learner (and the fee, not this box, is what is saved)
      a.readOnly = true; a.value = p > 0 ? p : ''; a.setAttribute('data-fee', p > 0 ? String(p) : '');
      a.placeholder = !t ? 'Select the course first' : p === 0 ? '—' : 'Confirmed by our team';
      if (h) h.innerHTML = !t ? '' : p > 0 ? 'Course fee for <b>' + esc(t) + '</b>: ₹' + p0.toLocaleString('en-IN') + cpLine(p0, p) + '. ' + (payMode() == 'rzp' ? 'You pay this amount in the CCAvenue window.' : 'Pay this amount using the QR above.') : p === 0 ? '<b>' + esc(t) + '</b> is complimentary: no payment is needed. WhatsApp 99416 56492 to enrol.' : 'The fee for this course is confirmed by our team when they check your receipt. WhatsApp 99416 56492 if you are not sure how much to pay.';
      if (qa) qa.textContent = p > 0 ? 'Pay ₹' + p.toLocaleString('en-IN') : '';
      var rb = $('rg_b'); if (rb && !rb.disabled) rb.textContent = btnLabel();
      rgOrder(p0);
    };
    set(feeOf(t));
    if (t && w.hubPrograms) w.hubPrograms(function (list) { set(feeOf(t, list)); });
  };
  // the amount after the coupon (the server works it out the same way): a % code, ₹ off or a fixed price, never below the minimum fee
  function cpPay(list, forWhat) {
    if (!CPN) return list;
    if (CPN.for != forWhat) { CPN = null; cpMsg('The coupon was removed: apply it again for this choice.', 1); return list; }
    var less = CPN.pct ? Math.floor(list * (100 - CPN.pct) / 100) : CPN.fix ? Math.min(list, CPN.fix) : list - CPN.amt;
    return Math.max(Math.min(CPN.min || 1, list), less);
  }
  function cpLine(list, pay) { return CPN && pay < list ? ' − ₹' + (list - pay).toLocaleString('en-IN') + ' coupon <b>' + esc(CPN.code) + '</b> = <b>₹' + pay.toLocaleString('en-IN') + '</b>' : ''; }
  function cpMsg(t, bad) { var m = $('rg_cpm'); if (m) { m.textContent = t || ''; m.className = 'rgcpm' + (bad ? ' cpbad' : t ? ' cpok' : ''); } }
  function cpCourse(t) { var c = (w.cxVis ? w.cxVis() : []).filter(function (x) { return String(x.t) == t; })[0]; return c ? c.i : null; }
  w.hubCouponX = function () { CPN = null; var i = $('rg_cp'); if (i) i.value = ''; w.hubFee(); cpMsg(''); regKeep(); };
  // keep what the learner typed when the form is drawn again for the Remove button
  function regKeep() { var b = $('rg_cpb'); if (b && b.nextElementSibling && !CPN) b.nextElementSibling.remove(); if (b && CPN && !b.nextElementSibling) b.insertAdjacentHTML('afterend', '<button type="button" class="lk" onclick="hubCouponX()">Remove</button>'); }
  w.hubCoupon = function () {
    var i = $('rg_cp'), b = $('rg_cpb'), k = String((i || {}).value || '').replace(/\s+/g, '').toUpperCase(), c = $('rg_c');
    if (!k) { CPN = null; w.hubFee(); regKeep(); return cpMsg('Enter a coupon code.', 1); }
    var forWhat = PKG ? PKG.code : c && c.value;
    if (!forWhat) return cpMsg('Select the course first.', 1);
    if (!sb()) return cpMsg('Coupons are checked by the InGage server. Please try again later.', 1);
    if (b) { b.disabled = true; b.textContent = 'Checking…'; }
    var done = function (ok, t) { if (b) { b.disabled = false; b.textContent = 'Apply'; } if (!ok) { CPN = null; w.hubFee(); } regKeep(); cpMsg(t, !ok); };
    w.sbGet(function (cl) {
      if (!cl || !cl.coupon) return done(false, 'Coupons are not available right now.');
      cl.coupon(k, PKG ? null : cpCourse(forWhat), PKG ? PKG.code : false).then(function (r) {
        var x = r && r.data && r.data.data;
        if (r.error || !x || !(+x.percentOff > 0 || +x.discountAmount > 0 || +x.fixedPrice > 0)) return done(false, r && r.status == 429 ? 'Too many tries. Please wait a few minutes.' : r && r.status == 400 ? (PKG ? 'This coupon code is not valid for this package.' : 'This coupon code is not valid for this course.') : 'Invalid coupon code.');
        CPN = { code: String(x.couponCode || k).toUpperCase(), pct: +x.percentOff || 0, amt: Math.round(+x.discountAmount || 0), fix: Math.round(+x.fixedPrice || 0), min: +x.minFee || 1, for: forWhat };
        w.hubFee();
        done(true, '✓ ' + (x.message || ('Coupon ' + CPN.code + ' applied: ' + (CPN.pct ? CPN.pct + '% off' : CPN.fix ? 'price ₹' + CPN.fix.toLocaleString('en-IN') : '₹' + CPN.amt.toLocaleString('en-IN') + ' off'))) + '. You pay ₹' + (+paidAmount() || 0).toLocaleString('en-IN') + '.');
      }, function () { done(false, 'No connection. Please try again.'); });
    });
  };
  w.hubFileName = function (el) { var f = el.files && el.files[0], s = $('rg_fn'); if (s) s.textContent = f ? '📎 ' + f.name + ' · ' + Math.max(1, Math.round(f.size / 1024)) + ' KB' : '📎 Choose a screenshot or PDF (max 5 MB)'; };
  // save one form answer as a Career Hub record (the backend, or this browser without it)
  w.hubSave = function (kind, data, cb) {
    var row = { id: uid(), kind: kind, status: 'pending', deleted: false, data: data };
    if (sb()) w.sbGet(function (c) {
      c.from(T).insert({ kind: kind, data: data }).then(function (r) {
        if (!r.error) return cb(null);
        // the table is not created yet: say so plainly, details only in the console
        if (/schema cache|does not exist|PGRST205|42P01/i.test((r.error.code || '') + ' ' + (r.error.message || ''))) {
          if (w.console) w.console.warn('Form not saved: collection hub_records is missing. Check that the InGage backend is running.');
          return cb('Online forms are not switched on yet.');
        }
        cb(r.error.message);
      }, function () { cb('No connection. Please try again.'); });
    });
    else { var all = local(); row.created_at = nowIso(); all.unshift(row); saveLocal(all); cb(null); }
  };
  // Pay online: CCAvenue (ccav-pay.js). With the backend the registration is saved by the server once CCAvenue confirms the
  // payment; in demo mode (test checkout) it is saved here with the payment ID. Admin verifies it either way.
  function payOnline(b, v) {
    var data = { name: v('rg_n'), phone: v('rg_p'), college: v('rg_co'), course: v('rg_c'), amount: paidAmount(), email: v('rg_e'), source: 'Fee payment form' };
    if (CPN) { data.coupon = CPN.code; data.discount = (PKG ? PKG.amount : feeOf(data.course, PROG) || 0) - data.amount; }
    var bad = !data.name ? 'the student name' : !/^[+\d][\d\s-]{7,}$/.test(data.phone) ? 'a valid phone number' : !data.college ? 'the college name' : !data.course ? 'the course' :
      !(data.amount > 0) ? 'the amount to pay' : !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email) ? 'a valid email' : '';
    if (bad) return w.sw({ icon: 'warning', title: 'Please enter ' + bad, confirmButtonText: 'OK' });
    if (!w.payCheckout) return w.sw({ icon: 'error', title: 'Online payment is not available', text: 'Please refresh the page, or WhatsApp 99416 56492 and choose "I already paid".' });
    var reset = function () { b.disabled = false; b.textContent = btnLabel(); };
    b.disabled = true; b.textContent = 'Opening CCAvenue…';
    var tc = $('rg_tc'); if (tc && !tc.checked) return w.sw({ icon: 'warning', title: 'Please agree to the Terms & Conditions and the refund policy', confirmButtonText: 'OK' });
    var method = ckLook() ? { upi: 'upi', card: RGCT, nb: 'netbanking' }[RGM] : w.payPickVal ? w.payPickVal('rg_pm') : undefined; // UPI / debit card / credit card / net banking → CCAvenue opens on that tab
    if (PKG) return w.payCheckout({ method: method, amount: data.amount, coupon: data.coupon, title: PKG.name + ' package', packageCode: PKG.code, courses: PKG.courses, name: data.name, email: data.email, phone: data.phone,
      billing: { name: data.name, email: data.email, phone: data.phone, college: data.college } }, function (e, r) {
      if (r && r.redirect) return;
      reset();
      if (e) { if (e != 'cancelled') w.sw({ icon: 'error', title: 'Payment not completed', text: e + ' You can try again with UPI or net banking, or WhatsApp 99416 56492.', confirmButtonText: 'OK' }); return; }
      var nm = PKG.name; PKG = null; if (w.spRefresh) w.spRefresh();
      regForm('<div class="hbbulk" style="background:#e7f6d6">✅ Payment received for the <b>' + esc(nm) + '</b> package. Your courses open as soon as the payment is confirmed.</div>');
      w.scrollTo(0, 0);
    });
    w.payCheckout({ method: method, amount: data.amount, title: data.course, name: data.name, email: data.email, phone: data.phone, registration: { name: data.name, email: data.email, phone: data.phone, college: data.college, course: data.course, coupon: data.coupon } }, function (e, r) {
      if (r && r.redirect) return; // on to CCAvenue's page: the backend saves the registration when the payment is made
      if (e) { reset(); if (e != 'cancelled') w.sw({ icon: 'error', title: 'Payment not completed', text: e + ' You can try again with UPI or net banking, or WhatsApp 99416 56492.', confirmButtonText: 'OK' }); return; }
      data.payee = data.name; data.paid = new Date().toISOString().slice(0, 10); data.txn = r.id; data.utr = String(r.id).replace(/^pay_/, '');
      data.gateway = 'CCAvenue' + (r.test ? ' (test)' : ''); data.test = !!r.test; data.method = r.method || '';
      b.textContent = 'Saving…';
      w.hubSave('registration', data, function (er) {
        reset();
        // the payment went through even if saving failed: show the ID so the student can quote it
        if (er) return w.sw({ icon: 'warning', title: 'Paid, but not saved yet', html: 'Your payment ID is <b>' + esc(r.id) + '</b>. Please WhatsApp it with your name and course to 99416 56492. (' + esc(er) + ')', confirmButtonText: 'OK' });
        regForm('<div class="hbbulk" style="background:#e7f6d6">✅ Payment received, <b>' + esc(data.name) + '</b>! Payment ID <b>' + esc(r.id) + '</b> for <b>' + esc(data.course) + '</b>' + (r.test ? ' (test mode)' : '') + '. We will confirm it; then log in with this email to start.</div>');
        w.scrollTo(0, 0);
        w.sw({ icon: 'success', title: 'Payment successful 🎉', html: 'Thank you, <b>' + esc(data.name) + '</b>!<br>Payment ID: <b>' + esc(r.id) + '</b>' + (r.test ? '<br><small>Test mode: no money was charged.</small>' : '') + '<br>We will confirm it; then log in with this email to start for <b>' + esc(data.course) + '</b>.', confirmButtonText: 'OK' });
      });
    });
  }
  // the Paid Amount box is read-only: the amount saved is the course fee it shows ('' when our team confirms it)
  function paidAmount() { var a = $('rg_a'), f = a ? a.getAttribute('data-fee') : ''; return f ? +f : ''; }
  w.hubRegister = function (b) {
    var v = function (i) { return String(($(i) || {}).value || '').trim(); };
    var fe = $('rg_f'), file = fe && fe.files && fe.files[0];
    if (payMode() == 'rzp') return payOnline(b, v);
    var data = { name: v('rg_n'), phone: v('rg_p'), college: v('rg_co'), course: v('rg_c'), amount: paidAmount(), payee: v('rg_pn'), paid: v('rg_d'), txn: v('rg_t'), utr: v('rg_u').replace(/\s/g, ''), email: v('rg_e'), source: 'Fee payment form' };
    // a coupon: the code, the price before it and the discount, for our team to check with the payment
    if (CPN) { data.coupon = CPN.code; data.listAmount = PKG ? PKG.amount : feeOf(data.course, PROG); data.discount = (+data.listAmount || 0) - (+data.amount || 0); }
    var bad = !data.name ? 'the student name' : !/^[+\d][\d\s-]{7,}$/.test(data.phone) ? 'a valid phone number' : !data.college ? 'the college name' : !data.course ? 'the course' :
      (!PKG && feeOf(data.course, PROG) === 0) ? 'a course that has a fee (this one is complimentary)' : !data.payee ? 'the payee name' : !data.paid ? 'the fee paid date' : !data.txn ? 'the transaction ID' : !(PKG ? /^\d{12}$/ : /^[A-Za-z0-9]{6,22}$/).test(data.utr) ? (PKG ? 'the 12-digit UTR number' : 'a valid UTR number') :
      !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email) ? 'a valid email' : !file ? 'the receipt screenshot' : file.size > 5 * 1024 * 1024 ? 'a receipt of 5 MB or smaller' : '';
    if (bad) return w.sw({ icon: 'warning', title: 'Please enter ' + bad, confirmButtonText: 'OK' });
    data.receiptName = file.name;
    var reset = function () { b.disabled = false; b.textContent = btnLabel(); };
    var err = function (m) { reset(); w.sw({ icon: 'error', title: 'Could not submit', text: m + ' You can also WhatsApp the details to 99416 56492.' }); };
    var pk = PKG;
    if (pk) { data.package = pk.name; data.packageCode = pk.code; data.courses = pk.titles.join(', '); }
    b.disabled = true; b.textContent = pk ? 'Submitting…' : 'Uploading…';
    // a package: first the payment for Admin → QR payments (it checks the UTR and starts the package when approved)
    if (pk && pk.sent !== data.utr) {
      if (!sb() || !(w.US && w.US.email)) { reset(); return w.sw({ icon: 'info', title: 'Please log in', text: 'Log in to your learner account to pay for a package.', confirmButtonText: 'OK' }); }
      return w.sbGet(function (c) {
        if (!c.packages) return err('Packages are not available right now.');
        c.packages.qr({ packageCode: pk.code, courses: pk.courses, couponCode: data.coupon || undefined, upiReference: data.utr, billing: { name: data.name, email: data.email, phone: data.phone, college: data.college, payee: data.payee } }).then(function (r) {
          if (r.error) return err(r.error.message || 'The package payment could not be submitted.');
          pk.sent = data.utr; w.hubRegister(b); // on to the receipt and the registration record
        }, function () { err('No connection. Please try again.'); });
      });
    }
    var save = function () {
      b.textContent = 'Saving…';
      w.hubSave('registration', data, function (e) {
        if (e) return err(e);
        if (pk) { PKG = null; if (w.spRefresh) w.spRefresh(); }
        regForm('<div class="hbbulk" style="background:#e7f6d6">✅ Thank you, <b>' + esc(data.name) + '</b>! Your payment details for <b>' + esc(data.course) + '</b> are received. We will verify the payment; then log in with this email to start.</div>');
        w.scrollTo(0, 0);
        w.sw({ icon: 'success', title: 'Payment details submitted 🎉', html: 'Thank you, <b>' + esc(data.name) + '</b>! We will verify your payment for <b>' + esc(data.course) + '</b>; then log in with this email to start.', confirmButtonText: 'OK' });
      });
    };
    // with the Google Sheet set up (CFG.sheet.url), the receipt goes to Google Drive and a row to the sheet
    if (w.sheetOn && w.sheetOn()) w.sheetSend('payment', data, file, function (e, res) { if (e) return err(e); data.receipt = (res && res.fileUrl) || ''; save(); });
    // with the backend, the receipt goes to the private Storage bucket "receipts" (staff open it from Admin)
    else if (sb()) w.sbGet(function (c) {
      var ext = (/\.([a-z0-9]{2,5})$/i.exec(file.name) || [, 'jpg'])[1].toLowerCase(), path = 'registration/' + uid() + '.' + ext;
      var keep = function (e) { if (e) { data.receiptError = String(e).slice(0, 200); if (w.console) w.console.warn('Receipt not uploaded:', e); } else data.receiptPath = path; save(); };
      try {
        c.storage.from('receipts').upload(path, file, { contentType: file.type || 'application/octet-stream', upsert: false }).then(function (r) { keep(r && r.error ? r.error.message || 'error' : ''); }, function () { keep('network'); });
      } catch (e) { keep(e.message || 'error'); }
    });
    else if (w.fileRead && file.size <= 1024 * 1024) w.fileRead(file, function (e, f) { if (!e && f) data.receipt = 'data:' + f.type + ';base64,' + f.data; save(); });
    else save();
  };

  /* ---------- active programs for learners (Explore) ---------- */
  // the Google programs of the website (collection courses, edited in Admin → Courses → Google & job role pages). Without the
  // backend (demo) the list at the top of this file is used.
  var PROG = null, PW = null;
  w.hubPrograms = function (cb) {
    if (!sb()) return cb(SEED.map(function (s) { return Object.assign({}, s); }));
    if (PROG) return cb(PROG);
    if (PW) { PW.push(cb); return; }
    PW = [cb];
    var end = function (l) { var q = PW; PW = null; if (l) PROG = l; q.forEach(function (f) { f(l || []); }); }; // no answer: asked again next time
    try {
      w.fetch(w.CFG.api.url.replace(/\/$/, '') + '/api/website/courses?type=google&size=100', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(function (j) {
        return (j.data || []).map(function (c) { return { title: c.programTitle || c.title, price: c.price == null ? '' : c.price, category: c.domainLabel || '', desc: c.description || '', image: c.image || '', slug: c.slug }; });
      }).then(end, function () { end(null); });
    } catch (e) { end(null); }
  };
  w.hubProgramsChanged = function () { PROG = null; }; // Admin saved a program: read the list again
  w.hubImg = img;
  w.hubMoney = money;
  w.hubMyStudent = function (cb) {
    var em = w.US && String(w.US.email || '').toLowerCase(); if (!em) return cb(null);
    var l = local().filter(function (r) { return r.kind == 'student' && !r.deleted && String(r.data.email || '').toLowerCase() == em; })[0];
    if (!sb()) return cb(l ? l.data : null);
    w.sbGet(function (c) { c.from(T).select('data').eq('kind', 'student').eq('email', em).limit(1).then(function (r) { cb(r.data && r.data[0] ? r.data[0].data : l ? l.data : null); }, function () { cb(l ? l.data : null); }); });
  };

  regSection(); // now, so the page exists before other scripts check the address (#register)
  function boot() {
    regSection();
    var h = (location.hash || '').replace(/^#/, '').split('?')[0];
    if (h == 'register') { regForm(); if (w.route) w.route(); }
    w.addEventListener('hashchange', function () { if (/^#register/.test(location.hash)) regForm(); });
  }
  if (d.readyState == 'loading') d.addEventListener('DOMContentLoaded', boot); else boot();
})(window);
