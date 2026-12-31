/* ingage EduTech – Admin lists and the Fee Payment form of the learning portal.
 * Admin pages kept here: Users (sign-in accounts), College registrations and Batches. Student records (added, edited,
 * imported and deleted from Admin → Learners, skill-plans.js) are kept here too. Google programs are courses: Admin → Courses.
 * - Data: MongoDB collections studentRecords, collegeRegistrations and courseBatches (API tables student_records,
 *   college_registrations, course_batches) for a signed-in staff account; without the backend, this browser's storage.
 * - College registrations and Batches: Import Excel / CSV, Export, 20 rows a page.
 * - Fee Payment form: #register (/fee-payment). It pays with CCAvenue; the server opens the course as soon as the payment
 *   is confirmed. Nobody approves anything in Admin.
 * - Learners see active Google programs under Explore in their dashboard (student-dash.js) via w.hubPrograms().
 */
(function (w) {
  'use strict';
  var d = w.document, LK = 'sf_hub';
  var esc = function (v) { return w.esc ? w.esc(v) : String(v == null ? '' : v); };
  var $ = function (i) { return d.getElementById(i); };

  /* ---------- Google programs for the demo without the backend (with it, they come from the database: hubPrograms) ---------- */
  var SEED = [
    { title: 'Google Cloud Engineering Program', code: 'CLD-ENG-201', price: 2499, category: 'Cloud Computing', desc: 'Designing, deploying, and operating cloud infrastructure.', image: '/assets/courses/gcp-gce.jpg', slug: 'google-cloud-engineering' },
    { title: 'Google Data Analytics Program', code: 'DATA-AN-101', price: 2499, category: 'Data & Analytics', desc: 'Turning data into decisions.', image: '/assets/courses/gcp-data.jpg', slug: 'google-data-analytics' },
    { title: 'Google Generative AI Program', code: 'GEN-AI-101', price: 2499, category: 'Artificial Intelligence', desc: 'Build and apply generative AI systems.', image: '/assets/courses/gcp-genai.jpg', slug: 'generative-ai' },
    { title: 'Google Cloud Computing Foundations (GCCF) Program', code: '', price: 2499, category: 'Cloud Computing', desc: 'Cloud fundamentals on Google Cloud.', image: '/assets/courses/gcp-gccf.jpg', slug: 'google-cloud-computing-foundation' },
    { title: 'Google Cyber Security Program', code: '', price: 2499, category: 'Cyber Security', desc: 'Protect systems, networks and data.', image: '/assets/courses/gcp-cyber.jpg', slug: 'google-cyber-security' }
  ];

  /* ---------- the lists ---------- */
  // t: API table, tab: Admin page, st: statuses, f: fields of the add / edit form [name, label, required, type]
  var K = {
    college: { t: 'college_registrations', tab: 'hcol', one: 'college', title: 'College registrations', sub: 'Colleges that filled the College Registration form',
      st: [['new', 'New'], ['contacted', 'Contacted'], ['scheduled', 'Webinar scheduled'], ['done', 'Done']],
      f: [['college', 'College', 1], ['location', 'Location'], ['rep', 'Contact person', 1], ['designation', 'Designation'], ['email', 'Email', 1, 'email'], ['phone', 'Phone', 0, 'tel'],
        ['institutionType', 'Institution type'], ['interest', 'Course / training interest'], ['departments', 'Departments'], ['year', 'Year'], ['students', 'Students'], ['webinar', 'Webinar date', 0, 'date'], ['note', 'Notes', 0, 'area']] },
    batch: { t: 'course_batches', tab: 'hbat', one: 'batch', title: 'Batches', sub: 'Scheduled runs of each course',
      st: [['open', 'Open for enrollment'], ['running', 'In progress'], ['completed', 'Completed'], ['closed', 'Closed']],
      f: [['batch', 'Batch', 1], ['course', 'Course', 1, 'course'], ['trainer', 'Trainer'], ['starts', 'Starts', 0, 'date'], ['tz', 'Time zone'], ['capacity', 'Capacity', 0, 'number'], ['note', 'Notes', 0, 'area']] },
    student: { t: 'student_records', one: 'learner', title: 'Learners', st: [['active', 'Active'], ['inactive', 'Inactive']],
      f: [['name', 'Name', 1], ['email', 'Email', 1, 'email'], ['phone', 'Phone', 0, 'tel'], ['college', 'College'], ['city', 'City'], ['courses', 'Courses opened by InGage', 0, 'courses'], ['batch', 'Batch'], ['note', 'Notes', 0, 'area']] },
  };
  var TAB = { husr: 'user', hcol: 'college', hbat: 'batch', hamb: 'amb' };

  /* ---------- storage: the backend for staff, else this browser ---------- */
  var S = {}; // kind → { rows, cloud, ready, busy, err }; a row: { id, kind, status, data, created_at }
  var H = { acc: null, accBusy: false, programsFailed: false, amb: null, ambBusy: false, ambErr: '' };
  var V = { q: '', st: '', who: 'staff', pg: 0 }, PER = 10;
  function store(k) { return S[k] || (S[k] = { rows: [], cloud: false, ready: false, busy: false, err: '' }); }
  function local() { return (w.ld && w.ld(LK, [])) || []; }
  function saveLocal(rows) { if (w.sv) w.sv(LK, rows); }
  function sb() { return !!(w.sbOn && w.sbOn() && w.sbGet); }
  var ONLY = { 1: 'hamb', 2: 'jobs' }; // US.co: a coordinator opens Ambassadors only, Industry Connect opens Jobs & internships only (the server allows nothing else)
  function only() { return (w.US && ONLY[w.US.co]) || ''; }
  function staffCloud() { return sb() && !!(w.CLOUD && (w.CLOUD.staff || (only() && w.CLOUD.uid))); }
  function uid() { return (w.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function nowIso() { return new Date().toISOString(); }
  // an API row (one flat record) → a row of the lists
  function fromApi(k) { return function (r) { return { id: r.code, kind: k, status: r.status || K[k].st[0][0], data: r, created_at: r.created_at }; }; }
  function localRows(k) { return local().filter(function (r) { return r.kind == k; }); }
  function isReady(k) {
    var s = store(k);
    if (s.ready && !s.busy && !s.cloud && !s.err && staffCloud()) s.ready = false; // staff sign-in finished after the first load
    return s.ready;
  }
  function load(k, cb) {
    var s = store(k), end = function (rows, cloud, err) {
      if (!s.busy) return; clearTimeout(s.lt);
      s.rows = rows; s.cloud = cloud; s.err = err || ''; s.ready = true; s.busy = false; if (cb) cb();
    };
    s.busy = true;
    if (!staffCloud()) return end(localRows(k), false);
    var bad = function (e) { end(localRows(k), false, (e && e.message) || String(e || 'error')); };
    s.lt = setTimeout(function () { bad('The server did not answer in time'); }, 15000); // never stay on "Loading…"
    w.sbGet(function (c) {
      var out = [];
      (function next(from) {
        try {
          c.from(K[k].t).select().order('created_at', { ascending: false }).range(from, from + 999).then(function (r) {
            if (r.error) return bad(r.error);
            out = out.concat(r.data || []);
            if ((r.data || []).length == 1000 && from < 20000) return next(from + 1000);
            end(out.map(fromApi(k)), true);
          }, bad);
        } catch (e) { bad(e); }
      })(0);
    });
  }
  // the student records come with the staff dashboard (cloud-sync.js), so Admin → Learners asks nothing extra
  w.hubStudentsIn = function (rows) { S.student = { rows: (rows || []).map(fromApi('student')), cloud: true, ready: true, busy: false, err: '' }; };
  w.hubStudents = function () {
    if (!staffCloud()) return localRows('student');
    return store('student').rows;
  };
  // add (no id) or change one record, then read the list again: the server gives a new record its code
  function put(k, rows, cb) {
    var s = store(k);
    if (!staffCloud()) {
      var all = local();
      rows.forEach(function (r) {
        var i = r.id ? all.findIndex(function (x) { return x.id == r.id; }) : -1;
        if (i > -1) all[i] = r; else { if (k == 'student' && !r.data.code) r.data.code = nextCode(all); all.unshift(Object.assign({ id: uid(), created_at: nowIso() }, r)); }
      });
      saveLocal(all); s.rows = localRows(k); s.ready = true; return cb && cb();
    }
    var add = [], save = [];
    rows.forEach(function (r) {
      var b = { status: r.status };
      K[k].f.forEach(function (f) { var v = r.data[f[0]]; if (v === undefined) return; if (v === '' && (f[3] == 'number' || !r.id)) { if (r.id) b[f[0]] = null; return; } b[f[0]] = v; });
      if (r.id) { b.code = r.id; save.push(b); } else { if (r.data.code) b.code = r.data.code; if (r.data.origin) b.origin = r.data.origin; add.push(b); }
    });
    w.sbGet(function (c) {
      var jobs = []; [[add, 'insert'], [save, 'upsert']].forEach(function (j) { for (var i = 0; i < j[0].length; i += 200) jobs.push([j[0].slice(i, i + 200), j[1]]); });
      var end = function (err) { load(k, function () { if (cb) cb(err); }); };
      (function next(i) {
        if (i >= jobs.length) return end();
        c.from(K[k].t)[jobs[i][1]](jobs[i][0]).then(function (r) { if (r.error) end(r.error.message); else next(i + 1); }, function (e) { end((e && e.message) || 'No connection. Please try again.'); });
      })(0);
    });
  }
  function drop(k, ids, cb) {
    var s = store(k), done = function (err) { if (!err) s.rows = s.rows.filter(function (r) { return ids.indexOf(r.id) < 0; }); cb(err); };
    if (!staffCloud()) { saveLocal(local().filter(function (r) { return ids.indexOf(r.id) < 0; })); return done(); }
    w.sbGet(function (c) { c.from(K[k].t).delete().in('code', ids).then(function (r) { done(r.error && r.error.message); }, function (e) { done((e && e.message) || 'No connection. Please try again.'); }); });
  }
  function fail(m) { w.sw({ icon: 'error', title: 'Could not save', text: String(m || ''), confirmButtonText: 'OK' }); }
  function toast(t) { w.sw({ toast: true, position: 'top-end', icon: 'success', title: t, timer: 1600, showConfirmButton: false }); }

  /* ---------- sign-in accounts (Admin → Users): GET /rest/v1/login-accounts, staff only ---------- */
  function accounts(cb) {
    var end = function (l) { H.acc = l; H.accBusy = false; cb(); };
    if (!staffCloud()) { // without the backend: the accounts made in this browser
      var us = (w.ld && w.ld('sf_users', {})) || {};
      return end(Object.keys(us).filter(function (e) { return /@/.test(e); }).map(function (e) { var u = us[e] || {}; return { email: e.toLowerCase(), name: u.n || '', phone: u.ph || '', at: '', last: '', ok: true, via: u.p || 'email', staff: '' }; }));
    }
    H.accBusy = true;
    w.sbGet(function (c) {
      c.rpc('hub_accounts').then(function (r) {
        if (!r || r.error || !Array.isArray(r.data)) return end([]);
        end(r.data.filter(function (a) { return a.email; }).map(function (a) {
          return { id: a.id, email: String(a.email).toLowerCase(), name: a.full_name || '', phone: a.phone || '', at: a.created_at, last: a.last_sign_in_at || '', ok: !!a.confirmed_at, via: a.provider || 'email', staff: a.staff_role || '' };
        }));
      }, function () { end([]); });
    });
  }
  // Admin → Users: staff logins, added and changed by admins
  var ROLES = { admin: ['ADMIN', 'Admin: everything'], coordinator: ['COORDINATOR', 'Coordinator: Ambassadors only (sends messages, cannot approve)'], industry: ['INDUSTRY', 'Industry Connect: Jobs & internships only'], mentor: ['MENTOR', 'Mentor: everything except staff logins'] };
  function amAdmin() { var me = String((w.US && w.US.email) || '').toLowerCase(); return staffCloud() && (H.acc || []).some(function (a) { return a.email == me && a.staff == 'admin'; }); }
  function staffCall(fn, ok) {
    w.sbGet(function (c) { fn(c).then(function (r) { if (r.error) return fail(r.error.message); H.acc = null; w.adRender(); ok((r.data && r.data.data) || {}); }, function (e) { fail(e && e.message); }); });
  }
  w.hubStaffEdit = function (id) {
    var a = (H.acc || []).filter(function (x) { return x.id == id; })[0], lab = function (i, t) { return '<label for="' + i + '" style="display:block;text-align:left;font-weight:600;margin:10px 0 4px">' + t + '</label>'; };
    var inp = function (i, t, type, more) { return lab(i, t) + '<input id="' + i + '" class="swal2-input" style="width:100%;margin:0" type="' + type + '" ' + more + '>'; };
    w.Swal.fire({ title: a ? 'Change role' : 'Add staff login', width: 520, showCancelButton: true, confirmButtonText: a ? 'Save' : 'Add', focusConfirm: false,
      html: (a ? '<p class="meta" style="margin:0">' + esc(a.email) + '</p>' : inp('hs_n', 'Name', 'text', 'maxlength="120" autocomplete="off"') + inp('hs_e', 'Work email', 'email', 'autocomplete="off"')) +
        lab('hs_r', 'Role') + '<select id="hs_r" class="swal2-select" style="width:100%;margin:0">' + Object.keys(ROLES).map(function (r) { return '<option value="' + r + '"' + (a && a.staff == r ? ' selected' : '') + '>' + ROLES[r][1] + '</option>'; }).join('') + '</select>' +
        (a ? '' : inp('hs_p', 'Password (optional)', 'password', 'autocomplete="new-password"') + '<p class="meta" style="text-align:left;margin:6px 0 0">Leave it empty to email a link where they choose their own password.</p>'),
      preConfirm: function () {
        var v = function (i) { return $(i) ? $(i).value : ''; }, o = { email: a ? a.email : v('hs_e').trim(), fullName: v('hs_n').trim(), role: v('hs_r') }, p = v('hs_p'), bad = a ? '' : !o.fullName ? 'Please enter the name.' : !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(o.email) ? 'Please enter a valid email.' : p && (p.length < 8 || p.length > 72 || !/[A-Za-z]/.test(p) || !/\d/.test(p)) ? 'Password must be 8–72 characters with at least one letter and one number.' : '';
        if (bad) { w.Swal.showValidationMessage(bad); return false; }
        if (p) o.password = p;
        o.redirectTo = location.origin + location.pathname; return o;
      }
    }).then(function (res) {
      if (!res.isConfirmed) return;
      staffCall(function (c) { return c.staffSave(res.value); }, function (r) {
        if (a) return toast('Role changed');
        w.sw({ icon: r.emailSent === false ? 'warning' : 'success', title: 'Staff login added', confirmButtonText: 'OK', text: r.email + (r.passwordKept ? ' already had an account: it keeps its own password.' : r.emailSent ? ' was sent a link to choose a password.' : r.emailSent === false ? ' could not be emailed. Ask them to use “Forgot password?” on the login page.' : ' can log in with the password you typed.') });
      });
    });
  };
  w.hubStaffDel = function (id) {
    var a = (H.acc || []).filter(function (x) { return x.id == id; })[0]; if (!a) return;
    w.sw({ icon: 'warning', title: 'Remove staff access?', text: a.email + ' can no longer open Admin. The account itself stays, as a learner login.', showCancelButton: true, confirmButtonText: 'Remove', confirmButtonColor: '#b3261e', reverseButtons: true }).then(function (r) {
      if (r.isConfirmed) staffCall(function (c) { return c.staffRemove(id); }, function () { toast('Access removed'); });
    });
  };
  /* ---------- Student and Faculty Ambassadors (Admin → Ambassadors): /api/admin/ambassadors, staff only ---------- */
  var AMBT = { student: 'Student', faculty: 'Faculty', coordinator: 'Coordinator' }, AMBS = { pending: 'Waiting', active: 'Active', paused: 'Paused' };
  function ambassadors(cb) {
    var end = function (rows, err) { H.amb = rows; H.ambErr = err || ''; H.ambBusy = false; cb(); };
    H.ambBusy = true;
    w.sbGet(function (c) { c.admin('ambassadors').then(function (r) { end((r.data && r.data.data) || [], r.error && r.error.message); }, function (e) { end([], String((e && e.message) || e)); }); });
  }
  function ambOf(id) { return (H.amb || []).filter(function (a) { return a.id == id; })[0]; }
  w.hubAmbSet = function (id, status) {
    var a = ambOf(id); if (!a) return;
    var go = function () {
      w.sbGet(function (c) {
        c.ambassadorStatus(id, { status: status, pageUrl: location.origin + location.pathname }).then(function (r) {
          if (r.error) return fail(r.error.message);
          a.status = status; toast(status == 'active' ? 'Approved' : 'Paused'); w.adRender();
        }, function (e) { fail(e && e.message); });
      });
    };
    if (status != 'paused') return go();
    w.sw({ icon: 'question', title: 'Pause ' + esc(a.fullName) + '?', text: 'Nobody can join with this link while it is paused. The members stay.', showCancelButton: true, confirmButtonText: 'Pause' }).then(function (r) { if (r.isConfirmed) go(); });
  };
  w.hubAmbMembers = function (id) {
    var a = ambOf(id); if (!a) return;
    w.sbGet(function (c) {
      c.admin('ambassadors/' + encodeURIComponent(id) + '/members').then(function (r) {
        if (r.error) return fail(r.error.message);
        var d = r.data.data;
        w.sw({ title: esc(a.fullName), width: 720, confirmButtonText: 'Close', html: '<p class="meta" style="margin:0 0 10px">' + joinedText(d) + '</p><div style="max-height:55vh;overflow:auto;text-align:left">' + joinedTable(d) + '</div>' });
      }, function (e) { fail(e && e.message); });
    });
  };
  function joinedText(d) { return d.totals.members + ' joined · ' + d.totals.learning + ' learning · ' + d.totals.completed + ' completed · ' + d.totals.averageProgress + '% average progress'; }
  function joinedTable(d) {
    return table(['Member', 'Joined', 'Courses'], d.members.map(function (m) {
      return '<tr><td style="white-space:normal"><b>' + esc(m.fullName) + '</b></td><td style="white-space:nowrap">' + fmtDate(m.joinedOn) + '</td><td style="white-space:normal">' + (m.courses.map(function (x) { return '<div><b>' + (+x.progressPercent || 0) + '%</b> ' + esc(x.courseTitle) + '</div>'; }).join('') || '<span class="meta">No course yet</span>') + '</td></tr>';
    }), 'Nobody has joined with this link yet.');
  }
  // the one code of a coordinator, like a student ambassador's: link, invitation for WhatsApp, who joined
  var ambLink = function (a) { return (/ingageedutech\.com$|^localhost$|^127\./.test(location.hostname) ? location.origin : 'https://www.ingageedutech.com') + '/courses?ref=' + encodeURIComponent(a.referralCode); };
  function myCode(a) {
    if (a.status != 'active') return '<div class="hbmy"><div><b>Your code is paused</b><div class="meta">Ask an InGage admin to turn it on again.</div></div></div>';
    return '<div class="hbmy"><div><b>Your code: <span class="hbcode">' + esc(a.referralCode) + '</span></b><div class="meta">Learners who join with this link, or enter the code at checkout, are added to your members.</div><code id="hbmyl">' + esc(ambLink(a)) + '</code></div>' +
      '<div class="hbact">' + btn('Copy link', 'hubMyCopy(this)', 'hbsm') + btn('WhatsApp', 'hubMyShare()', 'o hbsm') + '</div></div>';
  }
  function mineAmb() { return (H.amb || []).filter(function (a) { return a.isMine; })[0]; }
  w.hubMyCopy = function (b) {
    var a = mineAmb(), sel = function () { var s = w.getSelection && w.getSelection(); if (s && s.selectAllChildren) s.selectAllChildren($('hbmyl')); }; if (!a) return;
    try { w.navigator.clipboard.writeText(ambLink(a)).then(function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy link'; }, 2500); }, sel); } catch (e) { sel(); }
  };
  w.hubMyShare = function () {
    var a = mineAmb(); if (!a) return;
    w.open('https://wa.me/?text=' + encodeURIComponent('*Invitation to learn with InGage EduTech*\n\nExplore the career-focused courses of InGage EduTech.\n\n*What you get*\n• Practical courses with hands-on projects\n• A certificate when you complete the course\n• Internships and jobs matched to your course\n• Resume builder and placement preparation\n\n*How to join*\n1. Open this link: ' + ambLink(a) + '\n2. Create your account and choose a course.\n3. Enter the referral code *' + a.referralCode + '* when you register for the course.\n\n*Become a Student Ambassador*\nShare InGage courses with your friends and get:\n• 5% to 10% commission on verified paid sales\n• A sponsored skill course\n• Certificate, recommendation letter and rewards\nJoin here: ' + new URL(ambLink(a)).origin + '/student-ambassador\n\nTeam InGage EduTech'), '_blank', 'noopener');
  };
  // the welcome message with the ambassador's link: read it first, then open it in WhatsApp
  w.hubAmbMsg = function (id) {
    var a = ambOf(id); if (!a) return;
    w.sbGet(function (c) {
      c.ambassadorMessage(id, location.origin + location.pathname).then(function (r) {
        if (r.error) return fail(r.error.message);
        var t = r.data.data.text, ph = String(a.phone || '').replace(/\D/g, '').slice(-10);
        w.Swal.fire({ title: 'WhatsApp message', width: 600, showCancelButton: true, confirmButtonText: 'Open WhatsApp', cancelButtonText: 'Close', focusConfirm: false,
          html: '<p class="meta" style="margin:0 0 10px;text-align:left"><b>To:</b> ' + esc(a.fullName) + (a.phone ? ' · ' + esc(a.phone) : '') + '</p><div class="hbwt">' + esc(t).replace(/\*([^*\n]+)\*/g, '<b>$1</b>') + '</div>' }).then(function (x) {
          if (x.isConfirmed) w.open('https://wa.me/' + (ph.length == 10 ? '91' + ph : '') + '?text=' + encodeURIComponent(t), '_blank', 'noopener');
        });
      }, function (e) { fail(e && e.message); });
    });
  };

  var VIA = { email: 'Email + password', google: 'Google', azure: 'Microsoft', apple: 'Apple', linkedin_oidc: 'LinkedIn' };

  /* ---------- helpers ---------- */
  function fmtDate(s, t) {
    if (!s) return '—'; var x = new Date(s); if (isNaN(x)) return esc(s);
    return x.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) + (t ? ', ' + x.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) : '');
  }
  function stLabel(k, s) { return (K[k].st.filter(function (x) { return x[0] == s; })[0] || [s, s])[1]; }
  function pill(k, s) {
    var col = { new: '#fff4cc;color:#8a6200', contacted: '#e3efff;color:#1d4fa3', scheduled: '#e8e3ff;color:#4b3aa3', done: '#e7f6d6;color:#3d6b0e',
      open: '#e7f6d6;color:#3d6b0e', running: '#e3efff;color:#1d4fa3', closed: '#fde8e7;color:#b3261e' }[s] || '#eceff3;color:#55606e';
    return '<span class="hbp" style="background:' + col + '">' + esc(stLabel(k, s)) + '</span>';
  }
  function courseNames() { return (sb() ? PROG || [] : SEED).map(function (p) { return p.title; }); }
  function money(v) { return v === '' || v == null ? '—' : (+v ? '₹' + (+v).toLocaleString('en-IN') : 'Complimentary'); }
  function img0(p) {
    p = String(p || ''); if (!p || /^(https?:|data:)/.test(p) || p.charAt(0) != '/') return p;
    return /ingageedutech\.com$|^localhost$|^127\./.test(location.hostname) ? p : 'https://www.ingageedutech.com' + p;
  }
  function nextCode(all) { // the demo without the backend
    var n = all.reduce(function (m, r) { var x = r.kind == 'student' && /(\d+)$/.exec(r.data.code || ''); return x ? Math.max(m, +x[1]) : m; }, 0) + 1;
    return 'ING-' + String(n).padStart(6, '0');
  }

  /* ---------- add / edit form ---------- */
  function field(f, v) {
    var id = 'hf_' + f[0], t = f[3], val = v == null ? '' : v;
    var lab = '<label for="' + id + '" style="display:block;text-align:left;font-weight:600;margin:10px 0 4px">' + esc(f[1]) + (f[2] ? ' *' : '') + '</label>';
    if (t == 'course') {
      var P = payCourses(), o = P.g.concat(P.c); if (val && o.indexOf(val) < 0) o.unshift(val);
      return lab + '<select id="' + id + '" class="swal2-select" style="width:100%;margin:0"><option value="">—</option>' + o.map(function (x) { return '<option' + (x == val ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select>';
    }
    if (t == 'courses') {
      var A = payCourses(), on = [].concat(val || []), l = on.concat(A.g, A.c).filter(function (x, i, a) { return a.indexOf(x) == i; });
      return lab + '<p class="meta" style="text-align:left;margin:0 0 6px;font-size:12.5px">Paid courses open by themselves. Tick a course only to open it without an online payment.</p>' +
        '<div id="' + id + '" class="hbck">' + l.map(function (x) { return '<label><input type="checkbox" value="' + esc(x) + '"' + (on.indexOf(x) > -1 ? ' checked' : '') + '> ' + esc(x) + '</label>'; }).join('') + '</div>';
    }
    if (t == 'area') return lab + '<textarea id="' + id + '" class="swal2-textarea" style="width:100%;margin:0;min-height:70px">' + esc(val) + '</textarea>';
    return lab + '<input id="' + id + '" class="swal2-input" style="width:100%;margin:0" type="' + (t || 'text') + '" value="' + esc(t == 'date' ? String(val).slice(0, 10) : val) + '">';
  }
  function readForm(k) {
    var o = {}, bad = '';
    K[k].f.forEach(function (f) {
      var e = $('hf_' + f[0]), v; if (!e) return;
      if (f[3] == 'courses') { o[f[0]] = Array.prototype.map.call(e.querySelectorAll('input:checked'), function (x) { return x.value; }); return; }
      v = String(e.value || '').trim(); if (f[3] == 'number' && v !== '') v = +v;
      o[f[0]] = v; if (f[2] && v === '' && !bad) bad = f[1];
    });
    if (!bad && o.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(o.email)) bad = 'a valid email';
    return { o: o, bad: bad };
  }
  // pre: what is known of a learner who has an account but no student record yet
  w.hubEdit = function (k, id, pre) {
    if (sb() && !PROG && !H.programsFailed && K[k].f.some(function (f) { return /^course/.test(f[3] || ''); })) return w.hubPrograms(function () { H.programsFailed = !PROG; w.hubEdit(k, id, pre); });
    var r = id ? store(k).rows.concat(localRows(k)).filter(function (x) { return x.id == id; })[0] : null;
    var data = r ? r.data : Object.assign(k == 'batch' ? { tz: 'Asia/Kolkata', capacity: 50 } : {}, pre || {}), cur = r ? r.status : K[k].st[0][0];
    w.Swal.fire({ title: (r || pre ? 'Edit ' : 'Add ') + K[k].one,
      html: '<div style="max-height:60vh;overflow:auto;padding:2px 4px">' + K[k].f.map(function (f) { return field(f, data[f[0]]); }).join('') +
        '<label for="hf__st" style="display:block;text-align:left;font-weight:600;margin:10px 0 4px">Status</label><select id="hf__st" class="swal2-select" style="width:100%;margin:0">' +
        K[k].st.map(function (s) { return '<option value="' + s[0] + '"' + (s[0] == cur ? ' selected' : '') + '>' + esc(s[1]) + '</option>'; }).join('') + '</select></div>',
      showCancelButton: true, confirmButtonText: 'Save', confirmButtonColor: '#5f8f1a', focusConfirm: false, width: 620,
      preConfirm: function () { var x = readForm(k); if (x.bad) { w.Swal.showValidationMessage('Please fill ' + x.bad); return false; } x.st = $('hf__st').value; return x; }
    }).then(function (res) {
      if (!res.isConfirmed) return;
      var o = res.value.o; if (!r && k == 'student') o.origin = 'Added by admin';
      put(k, [r ? Object.assign({}, r, { data: Object.assign({}, r.data, o), status: res.value.st }) : { kind: k, status: res.value.st, data: o }], function (err) { if (err) return fail(err); toast('Saved'); w.adRender(); });
    });
  };

  /* ---------- actions ---------- */
  w.hubDel = function (k, id) {
    w.sw({ icon: 'warning', title: 'Delete this ' + K[k].one + ' permanently?', text: 'This cannot be undone.', showCancelButton: true, confirmButtonText: 'Delete', confirmButtonColor: '#b3261e', reverseButtons: true }).then(function (r) {
      if (r.isConfirmed) drop(k, [id], function (err) { if (err) return fail(err); w.adRender(); });
    });
  };
  // a learner: the student record, the sign-in account and everything stored for it (server: account-erase.js)
  w.hubDelLearner = function (email) {
    var em = String(email || '').toLowerCase(), rec = w.hubStudents().filter(function (r) { return String(r.data.email || '').toLowerCase() == em; }).map(function (r) { return r.id; });
    w.sw({ icon: 'warning', title: 'Delete this learner permanently?', html: '<b>' + esc(em) + '</b><br>Their login account and all their data (profile, progress, courses, results, resume, skill assessment) are erased. Payment records are kept. This cannot be undone.',
      showCancelButton: true, confirmButtonText: 'Delete', confirmButtonColor: '#b3261e', reverseButtons: true }).then(function (r) {
      if (!r.isConfirmed) return;
      var done = function (err) {
        if (err) return fail(err);
        ['sf_users', 'sf_enr', 'sf_lms'].forEach(function (key) { var o = w.ld(key, {}); Object.keys(o).forEach(function (e) { if (e.toLowerCase() == em) delete o[e]; }); w.sv(key, o); });
        H.acc = null; if (w.adSkillsForget) w.adSkillsForget(em);
        toast('Learner deleted'); w.adRender();
      };
      var record = function () { if (rec.length) drop('student', rec, done); else done(); };
      if (!staffCloud()) return record();
      w.sbGet(function (c) { c.eraseAccounts([em]).then(function (x) {
        if (x.error) return done(x.error.message || 'error');
        if (((x.data && x.data.data || {}).kept || []).length) return done('This is a staff account. Staff accounts are not deleted here.');
        record();
      }, function () { done('No connection. Please try again.'); }); });
    });
  };
  w.hubV = function (k, v) { V[k] = v; V.pg = 0; w.adRender(); };
  w.hubQ = function (v) { V.q = v; V.pg = 0; clearTimeout(w.__hubQT); w.__hubQT = setTimeout(function () { w.adRender(); var e = $('hubq'); if (e) { e.focus(); e.setSelectionRange(e.value.length, e.value.length); } }, 250); };
  w.hubReload = function () { H.programsFailed = false; H.acc = null; H.amb = null; ['college', 'batch'].forEach(function (k) { if (S[k] && !S[k].busy) S[k].ready = false; }); w.adRender(); };

  /* ---------- export / import ---------- */
  w.hubExport = function (k) {
    w.csvDl(K[k].tab ? k + '-' + new Date().toISOString().slice(0, 10) + '.csv' : k + '.csv', [['Code'].concat(K[k].f.map(function (f) { return f[1]; }), ['Status', 'Created'])].concat(list(k).map(function (r) {
      return [r.data.code || ''].concat(K[k].f.map(function (f) { var v = r.data[f[0]]; return Array.isArray(v) ? v.join(', ') : v; }), [stLabel(k, r.status), r.created_at]);
    })));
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
  // column names of the exports and common spellings
  var ALIAS = {
    name: /^(student |full |user |learner )?name$|^student$|^learner/i, email: /e-?mail/i, phone: /phone|mobile|contact (no|number)|whatsapp/i,
    course: /^(purchased )?(course|program(me)?)( name)?$|purchased/i, courses: /^(purchased )?(courses?|program(me)?s?)( name| opened by ingage)?$|purchased/i,
    college: /^college|institution( name)?$|organi[sz]ation/i, city: /^city|^location$/i, note: /^(note|remark|comment)s?$/i,
    location: /location|city|district/i, rep: /representative|contact person|spoc/i, designation: /designation|role$/i, departments: /department/i,
    institutionType: /institution type|college type/i, interest: /interest/i, year: /^year|study year/i, students: /students|count|strength/i, webinar: /webinar/i,
    batch: /^batch( name)?$/i, trainer: /trainer|mentor|faculty/i, starts: /start/i, tz: /time ?zone|tz/i, capacity: /capacity|seats/i
  };
  function mapRow(k, o) {
    var data = {}, more = [], st = '', created = '';
    Object.keys(o).forEach(function (h) {
      var v = o[h]; if (v == null || String(v).trim() === '') return; v = typeof v == 'string' ? v.trim() : v;
      if (/^status$/i.test(h)) { st = String(v).toLowerCase(); return; }
      if (/^(code|student id|id)$/i.test(h)) { data.code = String(v); return; }
      if (/^(created|registered|joined|submitted|date)/i.test(h) && !created) { created = v; return; }
      var hit = K[k].f.filter(function (f) { return data[f[0]] === undefined && ALIAS[f[0]] && ALIAS[f[0]].test(h); })[0];
      if (hit) data[hit[0]] = hit[3] == 'courses' ? String(v).split(/\s*[,;]\s*/).filter(Boolean) : hit[3] == 'number' ? +v || '' : String(v);
      else more.push(h + ': ' + v); // every other column is kept in Notes
    });
    if (more.length) data.note = [data.note].concat(more).filter(Boolean).join('\n').slice(0, 4000);
    var hitSt = K[k].st.filter(function (s) { return s[0] == st || s[1].toLowerCase() == st; })[0], c = created ? new Date(created) : null;
    return { kind: k, status: (hitSt || K[k].st[0])[0], data: data, created_at: c && !isNaN(c) ? c.toISOString() : undefined };
  }
  w.hubImport = function (k, inp) {
    var f = inp.files && inp.files[0]; inp.value = ''; if (!f) return;
    var need = K[k].f.filter(function (x) { return x[2]; }), key = function (r) { var x = r.data; return k == 'student' ? String(x.email || '').toLowerCase() : [x.college, x.email, x.batch, x.course].join('|').toLowerCase(); };
    var go = function (l) {
      var rows = l.map(function (o) { return mapRow(k, o); }), ok = rows.filter(function (r) { return need.every(function (x) { return r.data[x[0]]; }); });
      var have = {}, codes = {}; (k == 'student' ? w.hubStudents() : store(k).rows).forEach(function (r) { have[key(r)] = 1; codes[r.data.code] = 1; });
      var fresh = ok.filter(function (r) { var x = key(r); if (have[x] || (r.data.code && codes[r.data.code])) return false; have[x] = 1; if (k == 'student') r.data.origin = 'Imported'; return true; });
      var skip = rows.length - ok.length, dup = ok.length - fresh.length, why = (dup ? '<br>' + dup + ' already in the list will be skipped.' : '') + (skip ? '<br>' + skip + ' without ' + esc(need.map(function (x) { return x[1].toLowerCase(); }).join(', ')) + ' will be skipped.' : '');
      if (!fresh.length) { w.sw({ icon: 'info', title: 'Nothing new to import', html: rows.length + ' rows read.' + why, confirmButtonText: 'OK' }); return; }
      w.sw({ icon: 'question', title: 'Import ' + fresh.length + ' row' + (fresh.length > 1 ? 's' : '') + '?', html: 'Read <b>' + rows.length + '</b> rows from <b>' + esc(f.name) + '</b>.' + why + (staffCloud() ? '' : '<br><br>⚠️ Saving in this browser only (staff sign-in with the backend saves for everyone).'),
        showCancelButton: true, confirmButtonText: 'Import' }).then(function (r) {
        if (!r.isConfirmed) return;
        put(k, fresh, function (err) { if (err) fail(err); else toast('Imported ' + fresh.length); w.adRender(); });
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
  function match(o, q) { q = String(q || '').trim().toLowerCase(); return !q || Object.keys(o).some(function (k) { return String(o[k] == null ? '' : o[k]).toLowerCase().indexOf(q) > -1; }); }
  function list(k) {
    return (k == 'student' ? w.hubStudents() : store(k).rows).filter(function (r) { return !K[k].tab || ((!V.st || r.status == V.st) && match(r.data, V.q)); })
      .sort(function (a, b) { return String(b.created_at).localeCompare(String(a.created_at)); });
  }
  var btn = function (t, on, cls) { return '<button type="button" class="btn' + (cls ? ' ' + cls : '') + '" onclick="' + on + '">' + t + '</button>'; };
  var chip = function (t, on, act) { return '<span class="chip' + (act ? ' on' : '') + '" onclick="' + on + '">' + t + '</span>'; };
  // Google Sheet with the college form answers (CFG.sheet.view)
  function sheetBtn() {
    var u = String(((w.CFG && w.CFG.sheet) || {}).view || '');
    return /^https:\/\/docs\.google\.com\//.test(u) ? '<a class="btn o" href="' + esc(u) + '" target="_blank" rel="noopener">📊 Google Sheet</a>' : '';
  }
  /* The link of the College Registration form, to share with colleges. Inside the website (/lms/) it is the site's own
   * page (/college-registration); otherwise a #hash link. */
  w.hubFormLink = function () {
    var l = w.location;
    return /\/lms\//.test(l.pathname) ? l.origin + '/college-registration' : l.origin + l.pathname + '#college-registration';
  };
  w.hubCopy = function (b) {
    var u = w.hubFormLink(), ok = function () { var t = b.textContent; b.textContent = '✓ Copied'; setTimeout(function () { b.textContent = t; }, 1500); };
    var old = function () { var t = d.createElement('textarea'); t.value = u; d.body.appendChild(t); t.select(); try { d.execCommand('copy'); ok(); } catch (e) { w.prompt('Copy this link', u); } t.remove(); };
    if (w.navigator.clipboard && w.navigator.clipboard.writeText) w.navigator.clipboard.writeText(u).then(ok, old); else old();
  };
  function formLink() {
    var u = w.hubFormLink(), wa = 'https://wa.me/?text=' + encodeURIComponent('College registration – ingage EduTech: ' + u);
    return '<div class="hblink"><span class="hbli">🏫</span><div class="hblt"><b>Share this form with colleges</b><a class="hblu" href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(u) + '</a></div><div class="hbla">' +
      btn('🔗 Copy link', 'hubCopy(this)', 'o hbsm') + '<a class="btn o hbsm" href="' + esc(wa) + '" target="_blank" rel="noopener">WhatsApp</a>' +
      '<a class="btn o hbsm" href="' + esc(u) + '" target="_blank" rel="noopener">Open ↗</a></div></div>';
  }
  function head(title, sub, buttons) { return '<div class="hbt"><div><h3 style="margin:0">' + esc(title) + '</h3><p class="meta" style="margin:4px 0 0">' + sub + '</p></div><div class="hba">' + buttons + btn('↻', 'hubReload()', 'o') + '</div></div>'; }
  w.hubImportBtn = function (k) { return '<label class="btn o" style="cursor:pointer">⬆ Import<input type="file" accept=".xlsx,.xls,.csv" hidden onchange="hubImport(\'' + k + '\',this)"></label>'; };
  function tools(k) { return head(K[k].title, esc(K[k].sub), btn('➕ Add ' + K[k].one, "hubEdit('" + k + "')") + w.hubImportBtn(k) + btn('⬇ Export', "hubExport('" + k + "')", 'o') + (k == 'college' ? sheetBtn() : '')); }
  function search(ph, chips) { return '<div class="hbs"><input id="hubq" type="search" placeholder="' + esc(ph) + '" aria-label="' + esc(ph) + '" value="' + esc(V.q) + '" oninput="hubQ(this.value)"><div class="hbf">' + chips + '</div></div>'; }
  function stChips(k) {
    var all = store(k).rows;
    return chip('All (' + all.length + ')', "hubV('st','')", !V.st) + K[k].st.map(function (s) { return chip(esc(s[1]) + ' (' + all.filter(function (r) { return r.status == s[0]; }).length + ')', "hubV('st','" + s[0] + "')", V.st == s[0]); }).join('');
  }
  function table(hd, rows, empty) {
    return '<div class="tw"><table class="hbtbl"><thead><tr>' + hd.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr></thead><tbody>' +
      (rows.length ? rows.join('') : '<tr><td colspan="' + hd.length + '" class="meta" style="padding:18px">' + empty + '</td></tr>') + '</tbody></table></div>';
  }
  // 10 rows a page, with Previous / Next
  function pageOf(rs) { V.pg = Math.max(0, Math.min(V.pg, Math.ceil(rs.length / PER) - 1)); return rs.slice(V.pg * PER, V.pg * PER + PER); }
  function pager(n) {
    if (n <= PER) return '';
    var last = Math.ceil(n / PER) - 1, a = V.pg * PER + 1, b = Math.min(n, a + PER - 1);
    return '<div class="hbpg"><span class="meta">Showing ' + a + '–' + b + ' of ' + n + '</span><div class="hbpgb">' +
      '<button type="button" class="btn o hbsm" onclick="hubPg(-1)"' + (V.pg <= 0 ? ' disabled' : '') + '>← Previous</button><span class="hbpgn">Page ' + (V.pg + 1) + ' of ' + (last + 1) + '</span>' +
      '<button type="button" class="btn o hbsm" onclick="hubPg(1)"' + (V.pg >= last ? ' disabled' : '') + '>Next →</button></div></div>';
  }
  w.hubPg = function (dl) { V.pg = Math.max(0, V.pg + dl); w.adRender(); var m = d.querySelector('#adb .adm') || $('adb'); if (m && m.scrollIntoView) m.scrollIntoView({ block: 'start' }); };
  var acts = function (k, r) { return '<div class="hbact">' + btn('Edit', "hubEdit('" + k + "','" + r.id + "')", 'o hbsm') + btn('Delete', "hubDel('" + k + "','" + r.id + "')", 'o hbsm hbdel') + '</div>'; };

  var PAGE = {
    college: function () {
      var k = 'college', rs = list(k);
      return formLink() + tools(k) + search('Search college, contact or email', stChips(k)) + table(['College', 'Contact person', 'Interested in', 'Students', 'Registered', 'Status', ''], pageOf(rs).map(function (r) {
        var x = r.data, sub = [x.institutionType, x.location].filter(Boolean).join(' · ');
        return '<tr><td><b>' + esc(x.college || '—') + '</b><div class="meta">' + esc(sub) + '</div><div class="meta">' + esc(x.code || '') + '</div></td><td>' + esc(x.rep || '—') + (x.designation ? ' <span class="meta">(' + esc(x.designation) + ')</span>' : '') +
          (x.email ? '<div><a class="lk" href="mailto:' + esc(x.email) + '">' + esc(x.email) + '</a></div>' : '') + '<div class="meta">' + esc(x.phone || '') + '</div></td><td>' + esc(x.interest || x.departments || '—') + '</td><td>' + esc(x.students || '—') + '</td><td>' + fmtDate(r.created_at) +
          '</td><td>' + pill(k, r.status) + (x.webinar ? '<div class="meta">Webinar ' + fmtDate(x.webinar) + '</div>' : '') + '</td><td>' + acts(k, r) + '</td></tr>';
      }), V.q || V.st ? 'No college matches.' : 'No college registrations yet.') + pager(rs.length);
    },
    batch: function () {
      var k = 'batch', rs = list(k);
      return tools(k) + search('Search batch, course or trainer', stChips(k)) + table(['Batch', 'Course', 'Trainer', 'Starts', 'Learners', 'Status', ''], pageOf(rs).map(function (r) {
        var x = r.data, n = w.hubStudents().filter(function (s) { return s.data.batch && (s.data.batch == x.code || s.data.batch == x.batch); }).length;
        return '<tr><td><b>' + esc(x.batch || '—') + '</b><div class="meta">' + esc(x.code || '') + '</div></td><td>' + esc(x.course || '—') + '</td><td>' + esc(x.trainer || 'Not assigned') + '</td><td>' + fmtDate(x.starts) + '<div class="meta">' + esc(x.tz || '') + '</div></td><td>' + n + (x.capacity ? ' / ' + esc(x.capacity) : '') + '</td><td>' + pill(k, r.status) + '</td><td>' + acts(k, r) + '</td></tr>';
      }), V.q || V.st ? 'No batch matches.' : 'No batches yet. Add one to schedule a course.') + pager(rs.length);
    },
    amb: function () {
      var my = mineAmb();
      // a coordinator: their own code and who joined with it; the other ambassadors are for admins (the server sends none)
      if (only()) return my && my.joined ? myCode(my) + head('My members', joinedText(my.joined), '') + joinedTable(my.joined) : head('My code', 'Your code could not be loaded. Please refresh the page.', '');
      var all = H.amb || [], rs = all.filter(function (a) { return (!V.st || a.status == V.st) && match({ n: a.fullName, e: a.email, p: a.phone, c: a.college, r: a.referralCode }, V.q); });
      return head('Ambassadors', 'Students and faculty who bring learners with their own link. Approve a request to open the link.', '') +
        search('Search name, college or code', chip('All (' + all.length + ')', "hubV('st','')", !V.st) + Object.keys(AMBS).map(function (s) { return chip(AMBS[s] + ' (' + all.filter(function (a) { return a.status == s; }).length + ')', "hubV('st','" + s + "')", V.st == s); }).join('')) +
        table(['Name', 'Type', 'College', 'Code', 'Members', 'Status', ''], pageOf(rs).map(function (a) {
          return '<tr><td><b>' + esc(a.fullName) + '</b><div class="meta">' + esc(a.email) + '</div><div class="meta">' + esc(a.phone) + (a.isLearner ? ' · Also a learner' : '') + '</div></td><td>' + esc(AMBT[a.ambassadorType]) + '</td><td>' + esc(a.college) + '<div class="meta">' + esc(a.department) + '</div></td><td><span class="hbcode">' + esc(a.referralCode) + '</span></td><td>' + (+a.memberCount || 0) +
            '</td><td><span class="hbp" style="background:' + ({ pending: '#fff4cc;color:#8a6200', active: '#e7f6d6;color:#3d6b0e' }[a.status] || '#eceff3;color:#55606e') + '">' + AMBS[a.status] + '</span></td><td><div class="hbact">' +
            (a.status == 'active' && a.ambassadorType != 'coordinator' ? btn('WhatsApp', "hubAmbMsg('" + a.id + "')", 'hbsm') : '') + (a.status == 'active' ? btn('Pause', "hubAmbSet('" + a.id + "','paused')", 'o hbsm') : btn(a.status == 'pending' ? 'Approve' : 'Resume', "hubAmbSet('" + a.id + "','active')", 'hbsm')) + btn('Members', "hubAmbMembers('" + a.id + "')", 'o hbsm') + '</div></td></tr>';
        }), V.q || V.st ? 'No ambassador matches.' : 'No ambassador requests yet. They come from the Student Ambassador and Faculty Ambassador pages.') + pager(rs.length);
    },
    // who can sign in: the admins and staff; the sign-in details of learners are one click away
    user: function () {
      var all = H.acc || [], isStaff = function (a) { return !!a.staff; }, st = all.filter(isStaff), ln = all.filter(function (a) { return !a.staff; });
      var me = String((w.US && w.US.email) || '').toLowerCase(), can = V.who != 'learner' && amAdmin();
      var rs = (V.who == 'learner' ? ln : st).filter(function (a) { return match({ n: a.name, e: a.email, p: a.phone }, V.q); }), nl = '<span class="meta">—</span>';
      return head('Users', 'Accounts that can sign in. Learners and their courses are on the Learners page.', can ? btn('+ Add staff login', 'hubStaffEdit()') : '') +
        search('Search name or email', chip('Admin & staff (' + st.length + ')', "hubV('who','staff')", V.who != 'learner') + chip('Learner logins (' + ln.length + ')', "hubV('who','learner')", V.who == 'learner')) +
        table(['Name', 'Role', 'Signs in with', 'Joined', 'Last login'].concat(can ? [''] : []), pageOf(rs).map(function (a) {
          return '<tr><td><b>' + esc(a.name || a.email.split('@')[0]) + '</b><div class="meta">' + esc(a.email) + '</div>' + (a.phone ? '<div class="meta">' + esc(a.phone) + '</div>' : '') + '</td><td><span class="hbrole">' + (a.staff ? (ROLES[a.staff] || ['STAFF'])[0] : 'LEARNER') + '</span></td><td><span class="hbp hbvia">' + esc(VIA[a.via] || a.via || 'Has login') + '</span>' + (a.ok ? '' : '<div class="meta">Email not confirmed</div>') +
            '</td><td>' + (a.at ? fmtDate(a.at) : nl) + '</td><td>' + (a.last ? fmtDate(a.last, 1) : staffCloud() ? '<span class="meta">Never</span>' : nl) + '</td>' + (!can ? '' : a.email == me ? '<td><span class="meta">You</span></td>' : '<td><div class="hbact">' + btn('Change role', "hubStaffEdit('" + a.id + "')", 'o hbsm') + btn('Remove', "hubStaffDel('" + a.id + "')", 'o hbsm hbdel') + '</div></td>') + '</tr>';
        }), V.q ? 'No account matches.' : V.who == 'learner' ? 'No learner accounts yet.' : 'No staff accounts to show. Sign in with your staff email to see them.') + pager(rs.length);
    }
  };

  /* ---------- styles ---------- */
  function css() {
    if ($('hubcss')) return; var s = d.createElement('style'); s.id = 'hubcss';
    s.textContent = '.hbwt{text-align:left;white-space:pre-wrap;overflow-wrap:anywhere;max-height:50vh;overflow:auto;background:#f3f8ec;border:1px solid #d6e9bf;border-radius:12px;padding:14px 16px;font-size:14px;line-height:1.5}.hbmy{display:flex;flex-wrap:wrap;gap:12px 20px;align-items:center;justify-content:space-between;background:#f3f8ec;border:1px solid #d6e9bf;border-radius:14px;padding:16px 18px;margin:0 0 18px}.hbmy>div:first-child{min-width:0;flex:1 1 280px}.hbmy code{display:block;margin-top:6px;font:600 13px/1.4 Inter,sans-serif;color:#15428f;overflow-wrap:anywhere}.hblink{display:flex;align-items:center;gap:14px;flex-wrap:wrap;background:#f3f8ec;border:1px solid #d6e9bf;border-radius:14px;padding:12px 16px;margin:0 0 16px}.hbli{font-size:24px;line-height:1}.hblt{flex:1 1 260px;min-width:0;display:flex;flex-direction:column;gap:2px}.hblt b{font-size:14px}.hblu{font:600 13px/1.4 Inter,sans-serif;color:#15428f;word-break:break-all}.hbla{display:flex;gap:8px;flex-wrap:wrap}.hbla .btn{height:34px!important;padding:0 14px!important;font-size:13px!important}' +
      '.hbt{display:flex;justify-content:space-between;gap:14px;flex-wrap:wrap;align-items:flex-start;margin-bottom:16px}.hba{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.hba .btn,.hba label.btn{box-sizing:border-box;height:42px;margin:0;padding:0 18px!important;font:700 14px/1 Inter,sans-serif!important;text-transform:none!important;letter-spacing:0!important;border-radius:999px!important;white-space:nowrap}' +
      '.hbf{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 10px}.hbf>b{font-size:12px;letter-spacing:.08em;color:#55606e;min-width:64px}' +
      '.hbs{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:12px 0 14px}.hbs input,.hbs select{max-width:320px;margin:0}.hbs select{width:auto;min-width:150px}.hbn{background:#e3efff;color:#1d4fa3;font-weight:700;border-radius:999px;padding:6px 12px;font-size:13px}' +
      '.hbtbl{width:100%;border-collapse:collapse}.hbtbl th{text-align:left;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#55606e;padding:10px 10px;border-bottom:1px solid var(--ln,#e3e8ef);white-space:nowrap}.hbtbl td{padding:12px 10px;border-bottom:1px solid var(--ln,#eef1f5);vertical-align:middle}' +
      '.hbp{display:inline-block;border-radius:999px;padding:4px 10px;font-size:12.5px;font-weight:700;white-space:nowrap}.hbact{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}.hbsm{padding:6px 10px!important;font-size:13px!important;min-height:0}.hbdel{background:#d93025!important;border-color:#d93025!important;color:#fff!important}' +
      '.hbcode{background:#f1f3f6;border-radius:6px;padding:3px 6px;font-size:12.5px}.hbrole{border:1.5px solid #7fae2e;color:#3d6b0e;border-radius:999px;padding:3px 10px;font-weight:700;font-size:12px}.hbvia{background:#eaf0fa;color:#0b3272}.hbbulk{display:flex;gap:8px;align-items:center;flex-wrap:wrap;background:#fff8e1;border-radius:12px;padding:8px 12px;margin:0 0 10px}' +
      '.adl{display:grid;grid-template-columns:248px minmax(0,1fr);gap:22px;align-items:start}.ads{position:sticky;top:12px;background:#fff;border:1px solid var(--ln,#e3e8ef);border-radius:16px;padding:12px;max-height:calc(100vh - 24px);overflow:auto}' +
      '.ads .xo{display:flex;flex-direction:column;gap:2px;margin:0;padding:0;border:0;background:none;flex-wrap:nowrap}' +
      '.ads .chip{display:block;width:100%;text-align:left;border:0;border-radius:10px;padding:9px 12px;background:none;font-weight:600;color:#1f2d44;white-space:normal}.ads .chip:hover{background:#f1f6e8}.ads .chip.on{background:#e6f2d4;color:#3d6b0e}' +
      '.rgcp .rgcpr{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.rgcp .rgcpr input{flex:1 1 200px;text-transform:uppercase;letter-spacing:.04em}.rgcp .rgcpr .btn{padding:10px 18px}.rgcpm{margin:8px 0 0;font-size:13.5px;min-height:0}.rgcpm:empty{display:none}.rgcpm.cpok{color:#2e7d32;font-weight:600}.rgcpm.cpbad{color:#b3261e}.rgcp .lk{border:0;background:none;padding:0 4px;font-size:13px;color:#b3261e;cursor:pointer;text-decoration:underline}.rgalt{float:right;border:0;background:none;padding:2px 0;font-size:13px;cursor:pointer;text-decoration:underline}#register .rgg2 label{display:block;margin:14px 0 6px}#register .gstb label.rggl{display:flex;gap:10px;align-items:center;margin:0;text-transform:none;letter-spacing:0;font-weight:600;cursor:pointer}#register .rggl input{width:auto}' +
      // the Fee Payment page in the checkout look
      '#register .rgck-w{max-width:1120px;margin:0 auto;padding:28px 20px 40px}#register .rgck>div>label{display:block;margin:14px 0 6px}#register .rgck input:not([type=checkbox]):not([type=radio]),#register .rgck select{width:100%;box-sizing:border-box}' +
      '.rgg2{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:16px}@media(max-width:560px){.rgg2{grid-template-columns:1fr}}.rgct{display:flex;gap:18px;margin:0 0 8px;font-size:14px}.rgct label{display:flex;align-items:center;gap:6px;cursor:pointer;margin:0;text-transform:none;letter-spacing:0;font-weight:500}.rgct input{width:auto!important;margin:0}' +
      '.rgord{position:sticky;top:12px}.rgoi{display:flex;gap:12px;align-items:center;margin:14px 0}.rgoi .ico{margin:0;flex:none}.rgck .rgcpr{display:flex;gap:8px;margin:12px 0 0}.rgck .rgcpr input{flex:1}.rgrow{display:flex;justify-content:space-between;margin:8px 0;font-size:15px}.rgrow.rgsm{font-size:13.5px;color:var(--mu,#64748b);margin:4px 0}' +
      '.rgdue{display:flex;justify-content:space-between;align-items:baseline;border-top:1px solid var(--ln,#e2e8f0);margin:14px 0 10px;padding-top:14px;font-size:20px}.rgdue b:last-child{color:#3f7d12}.rgok{list-style:none;padding:0;margin:0 0 12px;font-size:13.5px;color:var(--mu,#64748b)}.rgok li{margin:5px 0}.rgok li:before{content:"✓ ";color:#3f7d12;font-weight:700}' +
      '.rgtc{display:flex!important;gap:10px;align-items:flex-start;text-transform:none!important;letter-spacing:0!important;font-weight:500!important;font-size:13px;margin:6px 0 12px!important;cursor:pointer}.rgtc input{width:auto!important;margin:3px 0 0}.rgpay{width:100%;padding:14px;font-size:16px}' +
      '.rgbad{display:grid;grid-template-columns:1fr 1fr;gap:6px 12px;font-size:12.5px;color:var(--mu,#64748b)}' +
      '.adm{min-width:0}.hbck{max-height:190px;overflow:auto;border:1px solid #dbe4f3;border-radius:12px;padding:8px 12px;text-align:left}.hbck label{display:flex;gap:8px;align-items:center;margin:0;padding:5px 0;font-size:14px;font-weight:500;text-transform:none;letter-spacing:0}.hbck input{width:auto;margin:0}' +
      '.hbpg{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin:14px 0 0}.hbpgb{display:flex;align-items:center;gap:10px}.hbpgn{font-weight:700;font-size:13.5px;color:#1f2d44}.hbpg .btn[disabled]{opacity:.45;cursor:default}' +
      '@media(max-width:900px){.adl{grid-template-columns:1fr}.ads{position:static;max-height:none}.ads .xo{flex-direction:row;flex-wrap:wrap;gap:6px}.ads .chip{width:auto;background:#f4f6f9}}' +
      '@media(max-width:700px){.hbact{justify-content:flex-start}}';
    d.head.appendChild(s);
  }

  /* ---------- Admin: the menu items and pages ---------- */
  function hook() {
    var orig = w.adRender; if (typeof orig != 'function' || orig.__hub) return;
    var nw = function () {
      // a page reload keeps the page that was open (this browser tab only)
      if (!nw.__back) { nw.__back = 1; try { var sa = sessionStorage.getItem('sf_at'); if (sa && TAB[sa] && w.AT == 'ov') w.AT = sa; var ba = w.pageBack && w.pageBack('admin'); if (ba) w.AT = ba; } catch (e) { /* storage blocked */ } }
      if (only()) w.AT = only();
      if (w.AT != 'ln' && w.adLearnerOpen) w.adLearnerOpen(''); // another page closes the learner that was open
      if (w.AT == 'hreg' || w.AT == 'hstu') w.AT = 'ln'; // the old Fee payments and Students pages: learners are on one page
      try { sessionStorage.setItem('sf_at', w.AT); } catch (e) { /* storage blocked */ }
      var mine = TAB[w.AT], keep = w.AT;
      if (mine) { w.AT = '__hub'; orig.apply(this, arguments); w.AT = keep; } else orig.apply(this, arguments);
      var b = $('adb'); if (!b) return; css();
      var bar = b.querySelector('.xo');
      if (bar) {
        if (mine) bar.querySelectorAll('.chip.on').forEach(function (c) { c.classList.remove('on'); });
        var at = Array.prototype.filter.call(bar.children, function (c) { return /AT='ln'/.test(c.getAttribute('onclick') || ''); })[0];
        [['husr', 'Users'], ['hcol', 'College registrations'], ['hbat', 'Batches'], ['hamb', 'Ambassadors']].forEach(function (x) {
          var it = d.createElement('span'); it.className = 'chip' + (keep == x[0] ? ' on' : '');
          it.setAttribute('onclick', "AT='" + x[0] + "';hubResetView();adRender()"); it.textContent = x[1];
          if (at) { at.insertAdjacentElement('afterend', it); at = it; } else bar.appendChild(it);
        });
        if (only()) Array.prototype.slice.call(bar.children).forEach(function (c) { if ((c.getAttribute('onclick') || '').indexOf("AT='" + only() + "'") < 0) c.remove(); });
      }
      adminOn();
      if (mine) {
        Array.prototype.slice.call(b.children).forEach(function (c) { if (c !== bar) c.remove(); });
        var box = d.createElement('div'), own = { user: { ready: !!H.acc, busy: H.accBusy, load: accounts }, amb: { ready: !!H.amb || !staffCloud(), busy: H.ambBusy, load: ambassadors, err: H.ambErr } }[mine], ready = own ? own.ready : isReady(mine), again = function () { if (location.hash === '#admin' && TAB[w.AT] == mine) nw(); };
        box.className = 'card'; box.style.padding = '20px';
        if (!ready) {
          box.innerHTML = '<p class="meta">Loading…</p>';
          if (own ? !own.busy : !store(mine).busy) setTimeout(function () { if (own) own.load(again); else load(mine, again); }, 0);
        } else {
          var err = own ? own.err : store(mine).err;
          box.innerHTML = (staffCloud() && !err ? '' : '<div class="hbbulk" style="background:#eef6ff">ℹ️ ' + (err ? 'The list could not be read from the server (' + esc(err) + '). ' : '') + 'This shows what is saved in this browser only. Log in to Admin with your staff email to see everything.</div>') + PAGE[mine]();
        }
        b.appendChild(box);
      }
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
  /* admin layout: one left menu with short headings, and the page on the right */
  var HEAD = { ov: 'MAIN', dbt: 'LEARNING', jobs: 'CAREERS' };
  var LICO = { ov: 'chart', crs: 'book', pkg: 'award', ln: 'cap', husr: 'users', hcol: 'building', hbat: 'calendar', hamb: 'globe', pay: 'card', dbt: 'chat', task: 'flask', jobs: 'brief', apps: 'mail', hack: 'trophy', cert: 'award', mcq: 'list', perr: 'alert' };
  function layout(b) {
    if (b.querySelector(':scope > .adl')) return;
    var bar = b.querySelector(':scope > .xo'); if (!bar) return;
    var g = d.createElement('div'), side = d.createElement('aside'), main = d.createElement('div');
    g.className = 'adl'; side.className = 'ads'; main.className = 'adm';
    Array.prototype.slice.call(b.childNodes).forEach(function (n) { if (n === bar) return; main.appendChild(n); });
    if (w.dashTop) side.insertAdjacentHTML('beforeend', w.dashTop('a'));
    // line icons instead of emoji, and a heading before each part
    bar.removeAttribute('style'); bar.classList.add('adnav');
    Array.prototype.slice.call(bar.children).forEach(function (c) {
      var k = (/AT='(\w+)'/.exec(c.getAttribute('onclick') || '') || [])[1], t = c.textContent.replace(/^[^A-Za-z0-9]+/, '').trim();
      if (w.dashIco && LICO[k]) c.innerHTML = w.dashIco(LICO[k]) + '<span>' + esc(t) + '</span>';
      if (k == 'ln') c.setAttribute('onclick', "adLearnerOpen('');AT='ln';adRender()"); // the menu opens the list, not the last learner
      if (HEAD[k]) { var hd = d.createElement('span'); hd.className = 'sdgh'; hd.textContent = HEAD[k]; bar.insertBefore(hd, c); }
    });
    side.appendChild(bar);
    if (w.dashBottom) side.insertAdjacentHTML('beforeend', '<div class="dsp"></div>' + w.dashBottom());
    g.appendChild(side); g.appendChild(main); b.appendChild(g);
  }
  function adminOn() { d.body.classList.toggle('adm-on', (location.hash || '') == '#admin'); if (w.dashSync) w.dashSync(); }
  w.addEventListener('hashchange', adminOn);
  w.hubResetView = function () { V.q = ''; V.st = ''; V.who = 'staff'; V.pg = 0; };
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
  // The course checkout look: details, billing address, GST invoice and payment method on the left, "Your order" (promo code, GST, due today, terms, Pay)
  // on the right. Paid with CCAvenue only; the server opens the course as soon as CCAvenue confirms the payment.
  function payOn() { return !w.onlinePayOn || w.onlinePayOn(); }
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
  // what the learner typed (the same keys as the course checkout, CKF): kept while the form is drawn again. A signed-in learner
  // shares it with the course checkout, so name, phone and address come from the profile and are typed once.
  var RF = {};
  function rgv() { if (w.US && w.US.role != 'a' && w.ckPre && w.CKF) { w.ckPre(); return w.CKF; } return RF; }
  w.hubRf = function (k, v) { rgv()[k] = v; };
  w.hubPlace = function (s, c) { var D = rgv(); D.rs = s; D.rc = c; };
  w.hubGst = function (on) { rgv().rg = on; var b = $('rg_gb'); if (b) b.innerHTML = gstBoxes(); };
  function rgi(id, k, ph, ex) { return '<input id="' + id + '" placeholder="' + ph + '" value="' + esc(rgv()[k] || '') + '" oninput="hubRf(\'' + k + '\',this.value)"' + (ex ? ' ' + ex : '') + '>'; }
  function rgl(id, t) { return '<label for="' + id + '">' + t + '</label>'; }
  function gstBoxes() {
    return !rgv().rg ? '' : '<div class="rgg2"><div>' + rgl('rg_gc', 'Company / college name') + rgi('rg_gc', 'rco', 'Registered name') + '</div><div>' + rgl('rg_gn', 'GSTIN') + rgi('rg_gn', 'rgs', '15-character GSTIN', 'maxlength="15" style="text-transform:uppercase"') + '</div></div>';
  }
  function ckForm(u, sel, inp) {
    var g2 = '<div class="rgg2">', D = rgv(), learner = D !== RF, box = function (id, t, k, ph, ex) { return '<div>' + rgl(id, t) + rgi(id, k, ph, ex) + '</div>'; };
    return '<div class="two rgck"><div>' +
      '<h2 style="font-size:24px;margin:0 0 4px">Registration</h2><p class="meta" style="margin:0 0 6px">Tell us who is learning. Your certificate will carry this name.</p>' +
      g2 + box('rg_f', 'First name', 'rf', 'First name', 'autocomplete="given-name"') + box('rg_l', 'Last name', 'rl', 'Last name', 'autocomplete="family-name"') + '</div>' +
      rgl('rg_e', 'Email') + (learner || PKG ? inp('rg_e', 'email', u.email, '', ' readonly data-keep') : inp('rg_e', 'email', D.re, 'name@email.com', ' autocomplete="email" oninput="hubRf(\'re\',this.value)"')) +
      g2 + box('rg_p', 'Phone', 'rp', '10-digit mobile', 'inputmode="tel" maxlength="16" autocomplete="tel"') + box('rg_y', 'Age', 'ra', 'Age', 'inputmode="numeric" maxlength="2"') + '</div>' + (w.refBox ? w.refBox() : '') +
      // the college of a learner with an account is in their profile
      (learner || PKG ? '' : rgl('rg_co', 'College name (optional)') + rgi('rg_co', 'cl', 'Your college')) +
      '<h3 style="font-size:18px;margin:22px 0 0">Billing address</h3>' + rgl('rg_ad', 'Address') + rgi('rg_ad', 'rad', 'House / street / area', 'maxlength="150" autocomplete="street-address"') +
      g2 + w.placeBoxes('rg_s', 'rg_cy', D.rs, D.rc, 'hubPlace') + '</div>' + rgl('rg_z', 'Pincode') + rgi('rg_z', 'rz', '6-digit pincode', 'inputmode="numeric" maxlength="6" autocomplete="postal-code"') +
      '<div class="gstb"><label class="rggl"><input type="checkbox" id="rg_g"' + (D.rg ? ' checked' : '') + ' onchange="hubGst(this.checked)"><span>I need a GST invoice (company / college)</span></label><div id="rg_gb">' + gstBoxes() + '</div></div>' +
      '<input type="hidden" id="rg_a" value="">' +
      '<h3 style="font-size:18px;margin:22px 0 10px">Payment method</h3><div class="pmt" id="rg_pmt"></div><div id="rg_pmn"></div>' +
      '</div><div class="card rgord"><b style="font-size:18px">Your order</b>' + sel + '<div id="rg_ot"></div>' +
      '<div class="rgcpr"><input id="rg_cp" type="text" maxlength="40" autocomplete="off" placeholder="Promo code" aria-label="Promo code" value="' + esc(CPN ? CPN.code : '') + '" onkeydown="if(event.key==\'Enter\'){event.preventDefault();hubCoupon()}">' +
      '<button type="button" class="btn o" id="rg_cpb" onclick="hubCoupon()">Apply</button>' + (CPN ? '<button type="button" class="lk" onclick="hubCouponX()">Remove</button>' : '') + '</div><p class="rgcpm" id="rg_cpm" role="status"></p>' +
      '<div id="rg_sum"></div>' +
      '<label class="rgtc"><input type="checkbox" id="rg_tc"' + (D.rt ? ' checked' : '') + ' onchange="hubRf(\'rt\',this.checked)"> <span>I agree to the Terms &amp; Conditions and the refund policy.</span></label>' +
      '<button class="btn rgpay" id="rg_b" type="button" onclick="hubRegister(this)">Pay securely →</button>' +
      '<p class="meta" style="margin:12px 0 8px">Secured by CCAvenue.</p><div class="rgbad"><span>🔒 Encrypted checkout</span><span>🧾 GST invoice</span><span>🎓 Certificate</span><span>💬 WhatsApp support</span></div>' +
      (learner || PKG ? '<p class="meta" data-keep style="font-size:12px;margin:10px 0 0">Signed in as ' + esc(u.email) + '</p>' : '') + '</div></div>';
  }
  // the profile arrived from the server while the form is open: fill the boxes that are still empty
  w.hubRgFill = function () {
    var D = rgv(); if (D === RF || !$('rg_f')) return;
    [['rg_f', 'rf'], ['rg_l', 'rl'], ['rg_p', 'rp'], ['rg_ad', 'rad'], ['rg_z', 'rz']].forEach(function (x) { var e = $(x[0]); if (e && e !== d.activeElement && D[x[1]] && e.value !== D[x[1]]) e.value = D[x[1]]; });
    if ($('rg_s').value !== (D.rs || '') || w.placeValue('rg_cy') !== (D.rc || '').trim()) w.placeSet('rg_s', 'rg_cy', D.rs, D.rc);
  };
  // the boxes of the form: { d: values } or { bad: what to fix } (the same checks as the course checkout)
  function rgRead() {
    var v = function (i) { return String(($(i) || {}).value || '').trim(); }, D = rgv();
    var x = { name: (v('rg_f') + ' ' + v('rg_l')).trim(), email: v('rg_e'), phone: v('rg_p').replace(/\D/g, '').replace(/^(?:91|0)(?=\d{10}$)/, ''), college: v('rg_co') || (D !== RF && (w.ld('sf_users', {})[w.US.email] || {}).org) || '', course: v('rg_c'), amount: paidAmount(), coupon: CPN ? CPN.code : undefined };
    if (!x.course) return { bad: 'Please select the course.' };
    if (!(x.amount > 0)) return { bad: 'This course has no online fee. Please WhatsApp 99416 56492.' };
    if (!v('rg_f') || !v('rg_l')) return { bad: 'Please enter your first and last name.' };
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x.email)) return { bad: 'Enter a valid email.' };
    if (!/^[6-9]\d{9}$/.test(x.phone)) return { bad: 'Enter a valid 10-digit mobile number.' };
    var b = x.billing = { name: x.name, phone: x.phone, addr: v('rg_ad'), state: v('rg_s'), city: w.placeValue('rg_cy'), pin: v('rg_z') };
    if (!b.addr || !b.state || !b.city) return { bad: 'Please complete your address, state and city.' };
    if (!/^\d{6}$/.test(b.pin)) return { bad: 'Enter a valid 6-digit pincode.' };
    if (D.rg) {
      b.co = v('rg_gc'); b.gstin = v('rg_gn').toUpperCase();
      if (!b.co) return { bad: 'Enter your company or college name for the GST invoice.' };
      if (!/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(b.gstin)) return { bad: 'Enter a valid 15-character GSTIN.' };
    }
    return { d: x };
  }
  // "Your order": what is being paid for, the fee, the GST inside it and the amount due today
  function startNote(c) {
    if (!w.courseStartNote) return '';
    return PKG ? PKG.courses.map(w.cf).filter(Boolean).map(function (x) { var n = w.courseStartNote(x); return n && '<div class="meta" style="margin-top:6px">' + esc(x.t) + '</div>' + n; }).join('') : w.courseStartNote(c);
  }
  function rgOrder(list) {
    var ot = $('rg_ot'), sm = $('rg_sum'); if (!ot || !sm) return;
    var t = PKG ? PKG.name + ' package' : String(($('rg_c') || {}).value || ''), c = !PKG && (w.cxVis ? w.cxVis() : []).filter(function (x) { return String(x.t) == t; })[0];
    var r2 = function (n) { return '₹' + (+n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
    ot.innerHTML = t ? '<div class="rgoi"><div class="ico">' + (PKG ? '📦' : c && c.e ? c.e : '🎓') + '</div><div><b>' + esc(t) + '</b><div class="meta">' +
      (PKG ? 'Yearly package' + (PKG.titles.length ? '<br>Courses: ' + esc(PKG.titles.join(', ')) : '') : c && c.h ? '⏱ ' + esc(c.h) + ' hours · lifetime access' : 'Lifetime access') + '</div>' + startNote(c) + '</div></div>'
      : '<p class="meta" style="margin:12px 0">Select the course above.</p>';
    var pay = paidAmount();
    if (!t || !(pay > 0)) { sm.innerHTML = !t ? '' : '<p class="meta">' + (list === 0 ? 'This course is complimentary: no payment is needed. WhatsApp 99416 56492 to enrol.' : 'WhatsApp 99416 56492 for the fee of this course.') + '</p>'; return; }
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
    s.innerHTML = '<div class="rgck-w"><div id="rgf"></div></div>';
    host.insertBefore(s, $('courses').nextSibling);
  }
  // every course a student can pay for: InGage + Google programs and InGage courses
  // forPay: the Fee Payment list leaves out free courses (nothing to pay)
  function payCourses(forPay) {
    var g = courseNames(), c = [];
    try { c = (w.cxVis ? w.cxVis() : []).filter(function (x) { return !x.soon && !(forPay && w.isFree && w.isFree(x)); }).map(function (x) { return String(x.t); }); } catch (e) { /* not ready */ }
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
    css(); // the form styles also outside Admin
    var f = $('rgf'); if (!f) return;
    var u = w.US || {}, pre = w.HUB_PRE || (/[?&]course=([^&#]+)/.exec(location.search) || [])[1]; w.HUB_PRE = '';
    pre = pre ? decodeURIComponent(String(pre).replace(/\+/g, ' ')) : '';
    var inp = function (id, type, val, ph, extra) { return '<input id="' + id + '" type="' + type + '" value="' + esc(val || '') + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + (extra || '') + '>'; };
    var want = pre, opts = function (cur) {
      var P = payCourses(true); pre = cur || pickCourse(P.g.concat(P.c), want);
      var opt = function (t) { return '<option' + (t == pre ? ' selected' : '') + '>' + esc(t) + '</option>'; };
      return '<option value="">Select the course…</option>' + (P.g.length ? '<optgroup label="InGage + Google courses">' + P.g.map(opt).join('') + '</optgroup>' : '') + (P.c.length ? '<optgroup label="InGage courses">' + P.c.map(opt).join('') + '</optgroup>' : '');
    };
    var sel = PKG ? '<button type="button" class="lk rgalt" onclick="hubPkgClear()">Pay for a course instead</button><input type="hidden" id="rg_c" value="' + esc(PKG.name + ' package') + '">'
      : '<select id="rg_c" aria-label="Course" style="margin-top:12px" onchange="hubFee()">' + opts() + '</select>', first = pre;
    f.innerHTML = (msg || '') + ckForm(u, sel, inp);
    w.hubFee(); w.hubPm(RGM);
    if (rgv() !== RF && w.loadLearner) w.loadLearner();
    // the Google programs come from the server: add them to the list when they arrive, keeping a course already picked
    if (sb() && !PROG) w.hubPrograms(function (l) { var c = $('rg_c'); if (!l.length || !c || !f.contains(c) || c.tagName != 'SELECT') return; c.innerHTML = opts(c.value != first ? c.value : ''); w.hubFee(); });
  }
  var btnLabel = function () { var a = +String(($('rg_a') || {}).value || ''); return a > 0 ? 'Pay ₹' + a.toLocaleString('en-IN') + ' securely →' : 'Pay securely →'; };
  /* the course fee: InGage + Google programs (Admin → Courses) and InGage courses */
  function feeOf(t, progs) {
    if (!t) return null;
    var g = (progs || (sb() ? PROG || [] : SEED)).filter(function (p) { return p.title == t; })[0];
    if (g) return g.price === '' || g.price == null ? null : +g.price;
    var c = (w.cxVis ? w.cxVis() : []).filter(function (x) { return String(x.t) == t; })[0];
    return c && +c.f > 0 ? +c.f : null;
  }
  w.hubFee = function () {
    var c = $('rg_c'), a = $('rg_a'); if (!c || !a) return;
    var t = c.value, forWhat = PKG ? PKG.code : t;
    var set = function (list) {
      if ($('rg_c') !== c || c.value != t) return; // the form changed meanwhile
      var p = list > 0 ? cpPay(list, forWhat) : list, b = $('rg_b');
      // the amount is the fee of the course (or package): the server works it out again and charges its own number
      a.value = p > 0 ? p : ''; a.setAttribute('data-fee', p > 0 ? String(p) : '');
      if (b && !b.disabled) b.textContent = btnLabel();
      rgOrder(list);
    };
    if (PKG) return set(PKG.amount); // the price less any credit of a package bought before, worked out by the server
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
  // demo without the backend: a college registration or a paid course is kept in this browser
  w.hubSaveLocal = function (kind, data) {
    var all = local(), em = String(data.email || '').toLowerCase(), was = kind == 'student' && all.filter(function (r) { return r.kind == kind && String(r.data.email || '').toLowerCase() == em; })[0];
    if (was) { was.data.courses = (was.data.courses || []).concat(data.courses).filter(function (t, i, a) { return a.indexOf(t) == i; }); was.data.fees = Object.assign({}, was.data.fees, data.fees); }
    else { if (kind == 'student') data.code = nextCode(all); all.unshift({ id: uid(), kind: kind, status: K[kind].st[0][0], data: data, created_at: nowIso() }); }
    saveLocal(all); if (S[kind] && !S[kind].cloud) S[kind].ready = false;
  };
  // Pay with CCAvenue (ccav-pay.js). With the backend the server opens the course once CCAvenue confirms the payment; in demo
  // mode (test checkout) the course is opened in this browser.
  w.hubRegister = function (b) {
    var R = rgRead(), data = R.d;
    if (R.bad) return w.sw({ icon: 'warning', title: 'Please check', text: R.bad, confirmButtonText: 'OK' });
    if (!w.payCheckout || !payOn()) return w.sw({ icon: 'info', title: 'Online payment is not available right now', text: 'Please WhatsApp 99416 56492 and our team will help you pay.', confirmButtonText: 'OK' });
    var reset = function () { b.disabled = false; b.textContent = btnLabel(); };
    var tc = $('rg_tc'); if (tc && !tc.checked) return w.sw({ icon: 'warning', title: 'Please agree to the Terms & Conditions and the refund policy', confirmButtonText: 'OK' });
    b.disabled = true; b.textContent = 'Opening CCAvenue…';
    var method = { upi: 'upi', card: RGCT, nb: 'netbanking' }[RGM]; // UPI / debit card / credit card / net banking → CCAvenue opens on that tab
    if (PKG) return w.payCheckout({ method: method, amount: data.amount, coupon: data.coupon, title: PKG.name + ' package', packageCode: PKG.code, courses: PKG.courses, name: data.name, email: data.email, phone: data.phone,
      billing: data.billing }, function (e, r) {
      if (r && r.redirect) return;
      reset();
      if (e) { if (e != 'cancelled') w.sw({ icon: 'error', title: 'Payment not completed', text: e + ' You can try again with UPI or net banking, or WhatsApp 99416 56492.', confirmButtonText: 'OK' }); return; }
      var nm = PKG.name; PKG = null; if (w.spRefresh) w.spRefresh();
      regForm('<div class="hbbulk" style="background:#e7f6d6">✅ Payment received for the <b>' + esc(nm) + '</b> package. Your courses are open: go to My Learning to start.</div>');
      w.scrollTo(0, 0);
    });
    w.payCheckout({ method: method, amount: data.amount, title: data.course, name: data.name, email: data.email, phone: data.phone, billing: data.billing, registration: { name: data.name, email: data.email, phone: data.phone, college: data.college || undefined, course: data.course, coupon: data.coupon } }, function (e, r) {
      if (r && r.redirect) return; // on to CCAvenue's page
      reset();
      if (e) { if (e != 'cancelled') w.sw({ icon: 'error', title: 'Payment not completed', text: e + ' You can try again with UPI or net banking, or WhatsApp 99416 56492.', confirmButtonText: 'OK' }); return; }
      var fees = {}; fees[data.course] = data.amount;
      w.hubSaveLocal('student', { name: data.name, email: data.email, phone: data.phone, college: data.college, origin: 'Fee payment', courses: [data.course], fees: fees });
      if (w.sdReloadStudent) w.sdReloadStudent();
      regForm('<div class="hbbulk" style="background:#e7f6d6">✅ Payment received, <b>' + esc(data.name) + '</b>! <b>' + esc(data.course) + '</b> is open' + (r.test ? ' (test mode: no money was charged)' : '') + '. Payment ID <b>' + esc(r.id) + '</b>.</div>');
      w.scrollTo(0, 0);
      w.sw({ icon: 'success', title: 'Payment successful 🎉', html: 'Thank you, <b>' + esc(data.name) + '</b>! <b>' + esc(data.course) + '</b> is open. Log in with <b>' + esc(data.email) + '</b> to start learning.<br>Payment ID: <b>' + esc(r.id) + '</b>', confirmButtonText: 'OK' });
    });
  };
  function paidAmount() { var a = $('rg_a'), f = a ? a.getAttribute('data-fee') : ''; return f ? +f : ''; }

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
  w.hubImg = img0;
  w.hubMoney = money;
  // the student record of the signed-in learner: { code, name, courses, fees, batch … } or null
  w.hubMyStudent = function (cb) {
    var em = w.US && String(w.US.email || '').toLowerCase(); if (!em) return cb(null);
    if (!sb()) { var l = localRows('student').filter(function (r) { return String(r.data.email || '').toLowerCase() == em; })[0]; return cb(l ? l.data : null); }
    w.sbGet(function (c) { c.from('student_records').select().eq('email', em).limit(1).then(function (r) { cb(r.data && r.data[0] || null); }, function () { cb(null); }); });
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
