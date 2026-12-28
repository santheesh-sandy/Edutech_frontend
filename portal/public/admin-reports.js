/* ingage EduTech – Admin reports read from MongoDB through the backend (staff only, /api/admin/…):
 *   Admin → ⚠️ Payment errors     what went wrong in a payment (server checks and what learners' browsers met)
 *   Admin → Learners → a learner   their own page: details, courses with module progress, skill assessment, payments, tests
 * Without the backend (demo mode) both say that they need it. Loaded after index.html's own scripts.
 */
(function (w) {
  'use strict';
  var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var on = function () { return !!(w.sbOn && w.sbOn()); };
  var day = function (v) { if (!v) return '—'; var d = new Date(v); return isNaN(d) ? esc(v) : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }); };
  var when = function (v) { var d = new Date(v); return isNaN(d) ? '—' : d.toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }); };
  var inr = function (n) { return n == null || n === '' ? '—' : '₹' + (+n || 0).toLocaleString('en-IN'); };
  var course = function (n, t) { var c = w.cf && w.cf(+n); return esc(t || (c && c.t) || ('Course ' + n)); };
  function call(what, q, cb) {
    if (!on()) return cb({ message: 'This needs the InGage backend (demo mode keeps no server records).' });
    w.sbGet(function (sb) {
      if (!sb || !sb.admin) return cb({ message: 'The server connection is not ready. Please reload the page.' });
      sb.admin(what, q).then(function (r) { cb(r.error, r.data); }, function (e) { cb({ message: String(e && e.message || e) }); });
    });
  }
  var bar = function (p) { p = Math.max(0, Math.min(100, +p || 0)); return '<div style="display:flex;align-items:center;gap:8px"><div style="flex:1;min-width:60px;height:8px;background:var(--ln);border-radius:4px;overflow:hidden"><div style="width:' + p + '%;height:100%;background:' + (p >= 100 ? '#2e7d32' : 'var(--ac,#3f51b5)') + '"></div></div><b style="font-size:13px">' + p + '%</b></div>'; };

  /* ---------- Admin → Payment errors ---------- */
  var PE = { src: '', days: 30, seq: 0 };
  w.adPerr = function () {
    var chip = function (k, v, l) { return '<span class="chip' + (PE[k] === v ? ' on' : '') + '" onclick="adPerrSet(\'' + k + '\',' + JSON.stringify(v).replace(/"/g, '&quot;') + ')">' + l + '</span>'; };
    setTimeout(load, 0);
    return '<div class="card"><div class="jb"><b>Payment errors</b><button class="btn o" onclick="adPerrSet()">↻ Refresh</button></div>' +
      '<p class="meta" style="margin:6px 0 10px">Problems with online payments, kept in MongoDB (<code>paymentErrors</code>) for a year. <b>after-payment</b> means a learner paid but the course could not be added: open it for them in Learners → Edit.</p>' +
      '<div class="xo" style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px">' + chip('src', '', 'All') + chip('src', 'server', 'Server checks') + chip('src', 'browser', 'Learners\' browsers') +
      '<span style="width:12px"></span>' + chip('days', 7, '7 days') + chip('days', 30, '30 days') + chip('days', 90, '90 days') + chip('days', 365, '1 year') + '</div>' +
      '<div id="adperr"><p class="meta">Loading…</p></div></div>';
  };
  w.adPerrSet = function (k, v) { if (k) PE[k] = v; if (w.PGS) w.PGS.perr = 0; if (w.adRender) w.adRender(); };
  function load() {
    var n = ++PE.seq;
    call('payment-errors', { days: PE.days, source: PE.src, limit: 300 }, function (err, d) {
      var box = w.document.getElementById('adperr');
      if (!box || n !== PE.seq) return;
      if (err) { box.innerHTML = '<p class="meta">' + esc(err.message) + '</p>'; return; }
      PE.rows = (d && d.data) || []; PE.total = (d && d.total) || 0;
      drawErrors();
    });
  }
  // one page of what was read (the pager changes the page without asking the server again)
  function drawErrors() {
      var box = w.document.getElementById('adperr'), rows = PE.rows; if (!box) return;
      if (!rows.length) { box.innerHTML = '<p class="meta">✅ No payment problems in this period.</p>'; return; }
      box.innerHTML = '<p class="meta" style="margin:0 0 8px">' + (PE.total > rows.length ? 'The newest ' + rows.length + ' of ' + PE.total : rows.length + (rows.length == 1 ? ' problem' : ' problems')) + ', newest first.</p><div class="tw"><table style="width:100%"><thead><tr><th align="left">When</th><th align="left">Where</th><th align="left">Problem</th><th align="left">Order · course · amount</th><th align="left">Learner</th></tr></thead><tbody>' +
        w.adPg('perr', rows).map(function (r) {
          var urgent = r.stage === 'after-payment';
          return '<tr' + (urgent ? ' style="background:#fdecea"' : '') + '><td style="white-space:nowrap">' + when(r.createdAt) + '</td><td>' + (r.source === 'browser' ? '🖥️ Browser' : '🛠️ Server') + '<div class="meta" style="font-size:12px">' + esc(r.stage || '') + '</div></td>' +
            '<td>' + (urgent ? '⚠️ ' : '') + esc(r.message || '') + (r.status ? ' <span class="meta">(' + esc(r.status) + ')</span>' : '') + (r.page ? '<div class="meta" style="font-size:12px">Page: ' + esc(r.page) + '</div>' : '') + '</td>' +
            '<td>' + esc(r.orderNumber || '—') + '<div class="meta" style="font-size:12px">' + (r.courseNumber != null ? course(r.courseNumber) + ' · ' : '') + inr(r.amount) + '</div></td>' +
            '<td>' + esc(r.email || '—') + '</td></tr>';
        }).join('') + '</tbody></table></div>' + w.adPgBar('perr', rows.length);
  }
  w.PGF.perr = drawErrors;

  /* ---------- Admin → Learners → one learner, on a page with tabs ---------- */
  var LP = { e: '', tab: 'about', key: '', d: null, err: '' };
  var TABS = [['about', 'Details'], ['courses', 'Courses'], ['skill', 'Skill assessment'], ['pay', 'Payments'], ['tests', 'Tests & certificates']];
  // the open learner's email; with a value: opens (or with '' closes) one
  w.adLearnerOpen = function (v) { if (v !== undefined) { LP.e = String(v || '').toLowerCase(); LP.tab = 'about'; LP.key = ''; } return LP.e; };
  w.adLearnerDetail = function (email) { w.adLearnerOpen(email); w.AT = 'ln'; w.adRender(); w.scrollTo(0, 0); };
  w.adLearnerTab = function (t) { LP.tab = t; w.adRender(); };
  w.adInitials = function (n) { var s = String(n || '').trim() || '?', t = 0, i; for (i = 0; i < s.length; i++) t += s.charCodeAt(i); return '<span class="adav t' + t % 6 + '" aria-hidden="true">' + esc(s.charAt(0).toUpperCase()) + '</span>'; };
  // x: the learner's row of the list, status: its label, skill: the Skill assessment tab (skill-plans.js)
  w.adLearnerPage = function (x, status, skill) {
    var key = LP.e + '|' + (x.rec ? x.rec.data.updated_at || '' : ''); // read again after an edit
    if (on() && LP.key != key) {
      LP.key = key; LP.d = null; LP.err = '';
      call('learner-detail', { email: LP.e }, function (err, d) {
        if (LP.key != key) return; // another learner is open now
        LP.d = d; LP.err = err ? err.message || 'Could not load this learner.' : '';
        setTimeout(function () { if (LP.key == key && w.AT == 'ln' && w.location.hash == '#admin') w.adRender(); }, 0);
      });
    }
    var d = LP.key == key && LP.d || {}, wait = on() && !LP.d && !LP.err, bt = function (t, fn, c) { return '<button type="button" class="btn ' + c + '" onclick="' + fn + '(adLearnerOpen())">' + t + '</button>'; };
    var body = LP.tab == 'skill' ? skill : LP.tab == 'about' ? about(d, x) : wait ? '<p class="meta">Loading…</p>' : { courses: courses, pay: pays, tests: tests }[LP.tab](d, x);
    return '<button type="button" class="lk lrpbk" onclick="adLearnerOpen(\'\');adRender()">← All learners</button><div class="card lrp"><div class="lrph">' + (safePhoto((d.profile || {}).photo) ? '<img class="lrpav" src="' + d.profile.photo + '" alt="Profile photo of ' + esc(x.n) + '">' : w.adInitials(x.n)) + '<div class="lrpn"><h3>' + esc(x.n) + ' <span class="adst ' + x.s + '">' + status + '</span></h3><div class="meta">' + [x.e, x.ph, x.o].filter(Boolean).map(esc).join(' · ') + '</div></div><div class="hba">' +
      (w.hubEdit ? bt('Edit', 'adPeopleEdit', 'o') + bt('Delete', 'hubDelLearner', 'hbdel') : '') + '</div><button type="button" class="lrpx" aria-label="Close" title="Close" onclick="adLearnerOpen(\'\');adRender()"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>' +
      '<div class="hbf lrpt">' + TABS.map(function (t) { return '<span class="chip' + (LP.tab == t[0] ? ' on' : '') + '" onclick="adLearnerTab(\'' + t[0] + '\')">' + t[1] + '</span>'; }).join('') + '</div>' +
      (LP.err ? '<p class="meta" style="color:#b91c1c">' + esc(LP.err) + '</p>' : '') + body + '</div>';
  };
  function safePhoto(p) { return /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(p || ''); }
  var SITU = { school: 'At school', college: 'At college', graduate: 'Graduate', working: 'Working', career_break: 'Career break', other: 'Other' };
  var row = function (k, v) { return v == null || String(v).trim() === '' ? '' : '<tr><th>' + k + '</th><td>' + esc(v) + '</td></tr>'; };
  function about(d, x) {
    var P = d.profile || {}, R = (x.rec && x.rec.data) || {};
    return '<table class="lrptb"><tbody>' + row('Name', P.fullName || x.n) + row('Student ID', R.code || (d.learner || {}).studentCode) + row('Email', x.e) + row('Phone', P.phone || x.ph) + row('College', P.college || x.o) +
      row('Qualification', [P.qualification, P.passingYear ? '(' + P.passingYear + ')' : ''].join(' ').trim()) + row('Stage', P.stage) + row('Career goal', P.goal) + row('Current situation', P.currentSituation && P.currentSituation !== P.stage ? SITU[P.currentSituation] || P.currentSituation : '') + (P.education !== P.qualification ? row('Education', P.education) : '') + row('Hours per week', P.hoursPerWeek) + row('Resume', P.resumeFileName) + row('Gender', P.gender) +
      row('Address', [P.address, P.city || x.city, P.state, P.pinCode].filter(Boolean).join(', ')) + row('MIRP interest', P.mirpInterest || x.mi) + row('Batch', R.batch) + row('Notes', R.note) +
      row('Signs in with', P.signInMethod) + row('Joined', P.joinedOn ? day(P.joinedOn) : '') + row('Last sign-in', P.lastSignInAt ? day(P.lastSignInAt) : '') + row('Profile updated', P.updatedAt ? day(P.updatedAt) : '') + '</tbody></table>';
  }
  function pays(d) {
    var h = '', en = (d.enrollments || []).filter(function (e) { return +e.amountPaid > 0 && !e.packageCode; }), pk = d.packages || [];
    if (en.length) h += '<h4>Courses paid (' + en.length + ')</h4>' + en.map(function (e) {
      return '<div class="lrpi"><b>' + course(e.courseNumber, e.courseTitle) + '</b><span>' + inr(e.amountPaid) + '</span><div class="meta">' + [e.paymentMethod, e.invoiceNumber, day(e.enrolledOn || e.startedAt)].filter(Boolean).map(esc).join(' · ') + '</div></div>';
    }).join('');
    if (pk.length) h += '<h4>Packages (' + pk.length + ')</h4>' + pk.map(function (s) {
      return '<div class="lrpi"><b>' + esc(s.packageName || s.packageCode) + '</b><span>' + inr(s.amountPaid) + '</span><div class="meta">' + [s.status, s.paymentMethod, s.invoiceNumber, day(s.startsOn || s.createdAt)].filter(Boolean).map(esc).join(' · ') + '</div>' + (s.price > s.amountPaid || s.paymentReference ? '<div class="meta">' + [s.price > s.amountPaid ? 'List price ' + inr(s.price) : '', s.creditApplied ? 'Credit − ' + inr(s.creditApplied) : '', s.couponCode ? 'Coupon ' + esc(s.couponCode) + (s.couponDiscount ? ' − ' + inr(s.couponDiscount) : '') : '', s.paymentReference ? 'Transaction ' + esc(s.paymentReference) : ''].filter(Boolean).join(' · ') + '</div>' : '') + '</div>';
    }).join('');
    var fm = d.forms || [], L = { name: 'Name', phone: 'Phone', college: 'College', course: 'Course', amount: 'Amount (₹)', coupon: 'Coupon', paymentMethod: 'Paid by', transactionId: 'Transaction ID', orderNumber: 'Order number', invoiceNumber: 'Invoice' };
    if (fm.length) h += '<h4>Fee Payment form (' + fm.length + ')</h4>' + fm.map(function (f) {
      var dt = f.details || {};
      return '<div class="lrpi"><b>' + esc(dt.course || 'Course fee') + '</b><span>' + (f.isOpened ? 'Course opened' : 'Opens when they sign up with this email') + '</span><table class="lrptb"><tbody>' + Object.keys(L).map(function (k) { return row(L[k], dt[k]); }).join('') + row('Date', day(f.createdAt)) + '</tbody></table></div>';
    }).join('');
    return h || '<p class="meta">No payments yet.</p>';
  }
  function courses(d, x) {
    var have = {}, h = ''; (d.enrollments || []).forEach(function (e) { var c = w.cf && w.cf(+e.courseNumber); have[String(e.courseTitle || '').toLowerCase()] = have[String((c && c.t) || '').toLowerCase()] = 1; });
    if (!d.isLinked && (d.enrollments || []).length) h += '<p class="meta">Module progress and MCQ answers appear after <code>npm run setup</code> has run on the server.</p>';
    h += (d.enrollments || []).map(function (e) {
      return '<div class="card" style="padding:12px;margin:8px 0"><div class="jb"><b>' + course(e.courseNumber, e.courseTitle) + '</b><span>' + (e.status === 'completed' ? '🎓 Completed' : '✅ Active') + '</span></div>' +
        '<div class="meta" style="font-size:13px;margin:4px 0 8px">Started ' + day(e.startedAt || e.enrolledOn) + (e.completedAt ? ' · Completed ' + day(e.completedAt) : '') + ' · ' + esc(e.invoiceNumber || 'no invoice') + ' · ' + (e.packageCode ? 'Included in ' + esc(e.packageName || e.packageCode) + ' package' : inr(e.amountPaid) + ' ' + esc(e.paymentMethod || '')) + ' · ' + (e.lessonsCompleted || 0) + ' lessons done</div>' +
        (e.progressPercent != null ? bar(e.progressPercent) : '') +
        ((e.modules || []).length ? '<div class="tw" style="margin-top:8px"><table style="width:100%;font-size:13px"><thead><tr><th align="left">Module</th><th align="left">Lessons</th><th align="left">Test</th><th align="left" style="width:34%">Progress</th></tr></thead><tbody>' +
          e.modules.map(function (m) { return '<tr><td>' + m.moduleNumber + '. ' + esc(m.moduleTitle || '') + '</td><td>' + (m.lessonsDone || 0) + ' / ' + (m.lessonsTotal || 0) + '</td><td>' + (!m.hasQuiz ? '—' : m.quizPassed ? '✅ Passed' : 'Not yet') + '</td><td>' + bar(m.progressPercent) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '') + '</div>';
    }).join('');
    // on the student record only: a Google program, or a course that opens when they sign up
    h += (x.cs || []).filter(function (c) { return !have[String(c.t).toLowerCase()]; }).map(function (c) { return '<div class="lrpi"><b>' + esc(c.t) + '</b><span>' + (c.n ? c.d + ' of ' + c.n + ' lessons' : x.on ? 'Opened' : 'Opens when they sign up') + '</span></div>'; }).join('');
    return h || '<p class="meta">No course yet. Use Edit to open one.</p>';
  }
  function tests(d) {
    var h = '<h4>MCQ tests (' + (d.quizzes || []).length + ')</h4>';
    h += (d.quizzes || []).map(function (q, i) {
      var qs = q.questions || [], right = qs.filter(function (x) { return x.isCorrect; }).length;
      return '<details style="margin:6px 0;border:1px solid var(--ln);border-radius:8px;padding:8px 10px"' + (i === 0 ? ' open' : '') + '><summary style="cursor:pointer"><b>' + course(q.courseNumber) + ' · Module ' + esc(q.moduleNumber) + (q.moduleTitle ? ': ' + esc(q.moduleTitle) : '') + '</b> — ' +
        (q.isFinished ? 'Score <b>' + esc(q.score) + ' / ' + esc(q.totalQuestions || qs.length || '?') + '</b>' : 'Not finished') + (q.attempts ? ' <span class="meta">· restarted ' + esc(q.attempts) + '×</span>' : '') + ' <span class="meta">· ' + day(q.updatedAt) + '</span></summary>' +
        (qs.length ? '<ol style="margin:8px 0 0 18px;padding:0;font-size:13px">' + qs.map(function (x) {
          return '<li style="margin:6px 0">' + esc(x.question) + '<div>' + (x.chosenAnswer == null ? '<span class="meta">No answer saved</span>' : (x.isCorrect ? '✅ ' : '❌ ') + esc(x.chosenAnswer)) +
            (!x.isCorrect && x.correctAnswer != null ? ' <span class="meta">· right answer: <b>' + esc(x.correctAnswer) + '</b></span>' : '') + '</div></li>';
        }).join('') + '</ol><p class="meta" style="margin:6px 0 0;font-size:12px">' + right + ' of ' + qs.length + ' right</p>' : '<p class="meta" style="margin:6px 0 0">The questions of this test are not in MongoDB.</p>') + '</details>';
    }).join('') || '<p class="meta">No MCQ tests taken.</p>';
    h += '<h4>Certificates (' + (d.certificates || []).length + ')</h4>';
    h += (d.certificates || []).length ? '<div class="tw"><table style="width:100%;font-size:13px"><thead><tr><th align="left">Course</th><th align="left">Started</th><th align="left">Completed</th></tr></thead><tbody>' +
      d.certificates.map(function (c) { return '<tr><td>' + course(c.courseNumber, c.courseTitle) + '</td><td>' + day(c.startedAt) + '</td><td>' + day(c.completedAt || c.issuedOn) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="meta">No certificates yet.</p>';
    return h;
  }
  try {
    var st = w.document.createElement('style');
    st.textContent = '.lrpbk{display:inline-block;margin:0 0 12px;background:none;border:0;padding:0;font:600 14.5px Inter,sans-serif;color:#1d4fa3;cursor:pointer}.lrp{padding:22px}.lrph{display:flex;gap:16px;align-items:center;flex-wrap:wrap}.lrph .adav{width:54px;height:54px;font-size:19px}.lrpav{width:72px;height:72px;border-radius:50%;object-fit:cover;border:1px solid #e3e8ef}.lrpn{flex:1 1 240px;min-width:0}.lrpn h3{margin:0 0 4px;font-size:21px}.lrpn .adst{vertical-align:middle;margin-left:6px}' +
      '.lrpt{margin:20px 0 18px!important;padding:0 0 16px;border-bottom:1px solid #e3e8ef}.lrp h4{margin:20px 0 8px;font-size:15px}.lrptb{width:100%;max-width:760px;border-collapse:collapse;font-size:14.5px}.lrptb th{white-space:normal;text-align:left;width:190px;font-weight:600;color:#55606e;padding:9px 12px 9px 0;vertical-align:top;text-transform:none;letter-spacing:0;background:none}.lrptb td{padding:9px 0;white-space:normal;overflow-wrap:anywhere}.lrptb tr+tr{border-top:1px solid #eef1f5}' +
      '.lrpi{border:1px solid #e3e8ef;border-radius:12px;padding:12px 14px;margin:8px 0;display:flex;flex-wrap:wrap;gap:2px 12px;justify-content:space-between;font-size:14.5px}.lrpi>.meta,.lrpi>table{flex:1 0 100%}.lrpsc{display:flex;align-items:center;gap:14px;max-width:560px;margin:10px 0;font-size:14.5px}.lrpsc span{flex:0 0 190px}.lrpsc .adbar{flex:1}.lrp{position:relative}.lrph{padding-right:56px}.lrpx{position:absolute;top:18px;right:18px;width:42px;height:42px;border:1px solid #cfd8e6;border-radius:50%;background:#fff;color:#0f1b33;padding:0;display:flex;align-items:center;justify-content:center;cursor:pointer}.lrpx:hover{background:#eef4ff}@media(max-width:560px){.lrptb th{width:120px}.lrpsc span{flex-basis:120px}}';
    w.document.head.appendChild(st);
  } catch (e) { /* no head */ }
})(window);
