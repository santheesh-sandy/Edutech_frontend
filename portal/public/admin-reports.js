/* ingage EduTech – Admin reports read from MongoDB through the backend (staff only, /api/admin/…):
 *   Admin → ⚠️ Payment errors     what went wrong in a payment (server checks and what learners' browsers met)
 *   Admin → Learners → Details     one learner's enrolments, module-by-module progress, MCQ answers and certificates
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
      '<p class="meta" style="margin:6px 0 10px">Problems with online payments, kept in MongoDB (<code>paymentErrors</code>) for a year. <b>after-payment</b> means a learner paid but the course could not be added: enrol them by hand.</p>' +
      '<div class="xo" style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px">' + chip('src', '', 'All') + chip('src', 'server', 'Server checks') + chip('src', 'browser', 'Learners\' browsers') +
      '<span style="width:12px"></span>' + chip('days', 7, '7 days') + chip('days', 30, '30 days') + chip('days', 90, '90 days') + chip('days', 365, '1 year') + '</div>' +
      '<div id="adperr"><p class="meta">Loading…</p></div></div>';
  };
  w.adPerrSet = function (k, v) { if (k) PE[k] = v; if (w.adRender) w.adRender(); };
  function load() {
    var n = ++PE.seq;
    call('payment-errors', { days: PE.days, source: PE.src, limit: 300 }, function (err, d) {
      var box = w.document.getElementById('adperr');
      if (!box || n !== PE.seq) return;
      if (err) { box.innerHTML = '<p class="meta">' + esc(err.message) + '</p>'; return; }
      var rows = (d && d.data) || [];
      if (!rows.length) { box.innerHTML = '<p class="meta">✅ No payment problems in this period.</p>'; return; }
      box.innerHTML = '<p class="meta" style="margin:0 0 8px">' + rows.length + (d.total > rows.length ? ' of ' + d.total : '') + ' shown, newest first.</p><div class="tw"><table style="width:100%"><thead><tr><th align="left">When</th><th align="left">Where</th><th align="left">Problem</th><th align="left">Order · course · amount</th><th align="left">Learner</th></tr></thead><tbody>' +
        rows.map(function (r) {
          var urgent = r.stage === 'after-payment';
          return '<tr' + (urgent ? ' style="background:#fdecea"' : '') + '><td style="white-space:nowrap">' + when(r.createdAt) + '</td><td>' + (r.source === 'browser' ? '🖥️ Browser' : '🛠️ Server') + '<div class="meta" style="font-size:12px">' + esc(r.stage || '') + '</div></td>' +
            '<td>' + (urgent ? '⚠️ ' : '') + esc(r.message || '') + (r.status ? ' <span class="meta">(' + esc(r.status) + ')</span>' : '') + (r.page ? '<div class="meta" style="font-size:12px">Page: ' + esc(r.page) + '</div>' : '') + '</td>' +
            '<td>' + esc(r.orderNumber || '—') + '<div class="meta" style="font-size:12px">' + (r.courseNumber != null ? course(r.courseNumber) + ' · ' : '') + inr(r.amount) + '</div></td>' +
            '<td>' + esc(r.email || '—') + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    });
  }

  /* ---------- Admin → Learners → Details ---------- */
  w.adLearnerDetail = function (email) {
    if (!w.sw) return;
    w.sw({ title: esc(email), html: '<p class="meta">Loading…</p>', width: 900, showConfirmButton: true, confirmButtonText: 'Close' });
    call('learner-detail', { email: email }, function (err, d) {
      var box = w.document.querySelector('.swal2-html-container');
      if (!box) return;
      box.style.textAlign = 'left';
      box.innerHTML = err ? '<p class="meta">' + esc(err.message) + '</p>' : detail(d);
    });
  };
  // contact, college, education, package and the registration / Fee Payment forms the learner sent
  function profileHtml(d) {
    var P = d.profile || {}, row = function (k, v) { return v == null || String(v).trim() === '' ? '' : '<tr><th align="left" style="width:34%;font-weight:600;padding:4px 8px 4px 0">' + k + '</th><td style="padding:4px 0">' + esc(v) + '</td></tr>'; };
    var place = [P.address, P.city, P.state, P.pinCode].filter(function (x) { return x; }).join(', ');
    var rows = row('Name', P.fullName) + row('Email', (d.learner || {}).email) + row('Phone', P.phone) + row('🏫 College', P.college) +
      row('Qualification', [P.qualification, P.passingYear ? '(' + P.passingYear + ')' : ''].join(' ').trim()) + row('Stage', P.stage) + row('Career goal', P.goal) +
      row('Gender', P.gender) + row('Address', place) + row('MIRP interest', P.mirpInterest) + row('Signed in with', P.signInMethod) +
      row('Joined', P.joinedOn ? day(P.joinedOn) : '') + row('Last sign-in', P.lastSignInAt ? day(P.lastSignInAt) : '');
    var h = '<h4 style="margin:4px 0 6px">👤 Details</h4>' + (rows ? '<table style="width:100%;font-size:13.5px;border-collapse:collapse">' + rows + '</table>' : '<p class="meta">No details given yet.</p>');
    var pk = d.packages || [];
    if (pk.length) h += '<h4 style="margin:16px 0 6px">📦 Packages (' + pk.length + ')</h4>' + pk.map(function (s) {
      return '<div class="meta" style="font-size:13px;margin:3px 0"><b style="color:inherit">' + esc(s.packageName || s.packageCode) + '</b> · ' + esc(s.status || '') + ' · ' + inr(s.amountPaid) + (s.paymentMethod ? ' · ' + esc(s.paymentMethod) : '') + ' · ' + day(s.startsOn || s.createdAt) + '</div>';
    }).join('');
    var fm = d.forms || [], L = { name: 'Name', phone: 'Phone', college: 'College', course: 'Course', comp: 'Complimentary course', package: 'Package', amount: 'Amount (₹)', paid: 'Paid on', txn: 'Transaction ID', utr: 'UTR', gateway: 'Paid by', method: 'Method', coupon: 'Coupon', city: 'City', origin: 'Origin', code: 'Code' };
    if (fm.length) h += '<h4 style="margin:16px 0 6px">🧾 Forms sent (' + fm.length + ')</h4>' + fm.map(function (f, i) {
      var dt = f.details || {};
      return '<details style="margin:6px 0;border:1px solid var(--ln);border-radius:8px;padding:8px 10px"' + (i === 0 ? ' open' : '') + '><summary style="cursor:pointer"><b>' + esc(f.type == 'registration' ? 'Fee Payment / registration' : f.type == 'student' ? 'Student record' : 'User record') + '</b> <span class="meta">· ' + esc(f.status) + ' · ' + day(f.createdAt) + '</span></summary>' +
        '<table style="width:100%;font-size:13px;margin-top:6px">' + Object.keys(L).map(function (k) { return row(L[k], dt[k]); }).join('') + '</table></details>';
    }).join('');
    return h;
  }
  function detail(d) {
    var L = d.learner || {}, h = '<p style="margin:0 0 12px"><b>' + esc(L.fullName || L.email) + '</b> <span class="meta">· ' + esc(L.email) + '</span></p>';
    h += profileHtml(d);
    if (!d.isLinked && (d.enrollments || []).length) h += '<p class="meta">Module progress and MCQ answers appear after <code>npm run setup</code> has run on the server.</p>';
    h += '<h4 style="margin:14px 0 6px">📚 Enrolments (' + (d.enrollments || []).length + ')</h4>';
    h += (d.enrollments || []).map(function (e) {
      return '<div class="card" style="padding:12px;margin:8px 0"><div class="jb"><b>' + course(e.courseNumber, e.courseTitle) + '</b><span>' + (e.status === 'completed' ? '🎓 Completed' : '✅ Active') + '</span></div>' +
        '<div class="meta" style="font-size:13px;margin:4px 0 8px">Started ' + day(e.startedAt || e.enrolledOn) + (e.completedAt ? ' · Completed ' + day(e.completedAt) : '') + ' · ' + esc(e.invoiceNumber || 'no invoice') + ' · ' + inr(e.amountPaid) + ' ' + esc(e.paymentMethod || '') + ' · ' + (e.lessonsCompleted || 0) + ' lessons done</div>' +
        (e.progressPercent != null ? bar(e.progressPercent) : '') +
        ((e.modules || []).length ? '<div class="tw" style="margin-top:8px"><table style="width:100%;font-size:13px"><thead><tr><th align="left">Module</th><th align="left">Lessons</th><th align="left">Test</th><th align="left" style="width:34%">Progress</th></tr></thead><tbody>' +
          e.modules.map(function (m) { return '<tr><td>' + m.moduleNumber + '. ' + esc(m.moduleTitle || '') + '</td><td>' + (m.lessonsDone || 0) + ' / ' + (m.lessonsTotal || 0) + '</td><td>' + (!m.hasQuiz ? '—' : m.quizPassed ? '✅ Passed' : 'Not yet') + '</td><td>' + bar(m.progressPercent) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '') + '</div>';
    }).join('') || '<p class="meta">Not enrolled in any course.</p>';
    h += '<h4 style="margin:18px 0 6px">📝 MCQ tests (' + (d.quizzes || []).length + ')</h4>';
    h += (d.quizzes || []).map(function (q, i) {
      var qs = q.questions || [], right = qs.filter(function (x) { return x.isCorrect; }).length;
      return '<details style="margin:6px 0;border:1px solid var(--ln);border-radius:8px;padding:8px 10px"' + (i === 0 ? ' open' : '') + '><summary style="cursor:pointer"><b>' + course(q.courseNumber) + ' · Module ' + esc(q.moduleNumber) + (q.moduleTitle ? ': ' + esc(q.moduleTitle) : '') + '</b> — ' +
        (q.isFinished ? 'Score <b>' + esc(q.score) + ' / ' + esc(q.totalQuestions || qs.length || '?') + '</b>' : 'Not finished') + (q.attempts ? ' <span class="meta">· restarted ' + esc(q.attempts) + '×</span>' : '') + ' <span class="meta">· ' + day(q.updatedAt) + '</span></summary>' +
        (qs.length ? '<ol style="margin:8px 0 0 18px;padding:0;font-size:13px">' + qs.map(function (x) {
          return '<li style="margin:6px 0">' + esc(x.question) + '<div>' + (x.chosenAnswer == null ? '<span class="meta">No answer saved</span>' : (x.isCorrect ? '✅ ' : '❌ ') + esc(x.chosenAnswer)) +
            (!x.isCorrect && x.correctAnswer != null ? ' <span class="meta">· right answer: <b>' + esc(x.correctAnswer) + '</b></span>' : '') + '</div></li>';
        }).join('') + '</ol><p class="meta" style="margin:6px 0 0;font-size:12px">' + right + ' of ' + qs.length + ' right</p>' : '<p class="meta" style="margin:6px 0 0">The questions of this test are not in MongoDB.</p>') + '</details>';
    }).join('') || '<p class="meta">No MCQ tests taken.</p>';
    h += '<h4 style="margin:18px 0 6px">🎓 Certificates (' + (d.certificates || []).length + ')</h4>';
    h += (d.certificates || []).length ? '<div class="tw"><table style="width:100%;font-size:13px"><thead><tr><th align="left">Course</th><th align="left">Started</th><th align="left">Completed</th></tr></thead><tbody>' +
      d.certificates.map(function (c) { return '<tr><td>' + course(c.courseNumber, c.courseTitle) + '</td><td>' + day(c.startedAt) + '</td><td>' + day(c.completedAt || c.issuedOn) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="meta">No certificates yet.</p>';
    return h;
  }
})(window);
