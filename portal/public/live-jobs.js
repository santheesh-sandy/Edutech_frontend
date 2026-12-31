/* ingage EduTech – internships and jobs of the courses: added by staff (MongoDB companyOpenings) and collected by the
 * server every Friday (liveJobs), together in GET /api/live-jobs. Shown on the Internships page, in
 * Dashboard → Internships & Jobs, and in Admin → Jobs & internships (course by course: add, edit, hide, delete, update now).
 * A learner sees only the openings of the courses they have. The job only: no pay and no apply button.
 * Requests: a learner's page asks for their courses only (none without a course); every list is asked for once and used
 * again; Admin's list is asked for again after 5 minutes.
 */
(function (w) {
  'use strict';
  var d = w.document, $ = function (i) { return d.getElementById(i); };
  var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var link = function (u) { return /^https?:\/\//i.test(u || '') ? u : ''; };
  var STEP = 10, TYPES = [['', 'All'], ['Internship', 'Internships'], ['Fresher job', 'Jobs']];
  var J = { list: null, key: '', courses: [], at: null, err: '', busy: false, type: '', q: '', course: null, city: '', n: STEP };
  var A = { me: null, list: null, added: [], asked: 0, courses: [], st: {}, err: '', busy: false, q: '', src: '', type: '', open: 0, n: 20, upd: false };

  function client(cb) { if (!(w.sbOn && w.sbOn() && w.sbGet)) return cb(null); w.sbGet(function (c) { cb(c && c.liveJobs ? c : null); }); }
  var day = function (v) { var t = v ? new Date(v) : null; return t && !isNaN(t) ? t.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }) : ''; };
  var DAY = 864e5, IST = 5.5 * 36e5, dayNo = function (t) { return Math.floor((+t + IST) / DAY); };
  function left(j) { return j.closesAt ? dayNo(new Date(j.closesAt)) - dayNo(Date.now()) : null; }
  var leftText = function (n) { return n <= 0 ? 'Closes today' : n == 1 ? '1 day left' : n + ' days left'; };
  function mine() { try { return w.US && w.myE ? Object.keys(w.myE()).map(Number) : []; } catch (e) { return []; } }
  var nameOf = function (list, n) { var c = list.filter(function (x) { return x.courseNumber == n; })[0]; return c ? c.title : ''; };
  var hasAny = function (j, ids) { return (j.courseNumbers || []).some(function (n) { return ids.indexOf(n) > -1; }); };
  var words = function (q, t) { t = t.toLowerCase(); return q.toLowerCase().split(/\s+/).every(function (x) { return t.indexOf(x) > -1; }); };

  // a learner: only the openings of the courses they have. Anyone else (visitor, staff): every matched opening
  var learner = function () { return !!(w.US && w.US.role != 'a'); };
  var want = function () { return learner() ? 'c' + mine().sort(function (a, b) { return a - b; }).join(',') : ''; };
  function load() {
    var key = want(), ids = learner() ? mine() : null;
    if (J.busy && J.key == key) return;
    J.key = key; J.list = null; J.course = ''; J.city = ''; J.err = '';
    if (ids && !ids.length) { J.list = []; J.busy = false; return draw(); }
    J.busy = true;
    client(function (c) {
      var end = function (e) { if (J.key != key) return; J.busy = false; J.err = e || ''; draw(); };
      if (!c) return end('off');
      c.liveJobs.list(ids).then(function (r) {
        if (J.key != key) return; // signed in or a course added meanwhile: the newer request counts
        if (r.error || !r.data) return end(r.status == 404 ? 'off' : 'fail');
        J.list = r.data.data || []; J.courses = r.data.courses || []; J.at = r.data.updatedAt; end();
      }, function () { end('fail'); });
    });
  }
  function fits(j, skipType) {
    var c = J.course;
    if (!skipType && J.type && j.jobType != J.type) return false;
    if (c && !hasAny(j, [+c])) return false;
    if (J.city && (j.cities || []).indexOf(J.city) < 0) return false;
    return !J.q || words(J.q, [j.title, j.companyName, j.industrySector, j.employmentType, j.location, (j.cities || []).join(' '), j.jobType].concat((j.courseNumbers || []).map(function (n) { return nameOf(J.courses, n); })).join(' '));
  }
  // those added by InGage first, then closing soon, no last date at the end
  var soon = function (a, b) { return (b.isAdded ? 1 : 0) - (a.isAdded ? 1 : 0) || (a.closesAt ? +new Date(a.closesAt) : 9e15) - (b.closesAt ? +new Date(b.closesAt) : 9e15); };
  function css() {
    if ($('ljcss')) return; var s = d.createElement('style'); s.id = 'ljcss';
    s.textContent = '.ljw{margin:0 0 30px}.ljh{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:4px 16px;margin:0 0 14px}.ljh h2,.ljh h3{margin:0;font-size:22px;color:#0f1f3d}.ljh p{margin:0;color:#52658a;font-size:14px}' +
      '.ljt{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 12px}.ljt button{border:1px solid #d5deea;background:#fff;border-radius:99px;padding:9px 15px;font:600 14px Inter,sans-serif;color:#33425c;cursor:pointer}.ljt button[aria-pressed=true]{background:#0b3272;border-color:#0b3272;color:#fff}.ljt b{font-weight:600;opacity:.75;margin-left:5px}' +
      '.ljf{display:grid;grid-template-columns:2fr 1.6fr 1fr;gap:10px;margin:0 0 14px}.ljf input,.ljf select{width:100%;box-sizing:border-box;margin:0;min-width:0}.ljf label{display:block;font-size:12.5px;font-weight:600;color:#52658a;margin:0 0 4px;text-transform:none;letter-spacing:0}' +
      '.ljl{list-style:none;margin:0;padding:0;background:#fff;border:1px solid #e3e8ef;border-radius:16px;overflow:hidden}.ljl>li{display:grid;grid-template-columns:minmax(0,1fr) 210px;gap:10px 22px;align-items:center;padding:16px 20px;border-top:1px solid #edf1f6}.ljl>li:first-child{border-top:0}.ljl>li:hover{background:#f8fbff}' +
      '.ljl h4{margin:0;font-size:16.5px;line-height:1.35;color:#0f1f3d;overflow-wrap:anywhere}.ljo{margin:3px 0 8px;color:#33425c;font-size:14px;overflow-wrap:anywhere}.ljo span{color:#52658a}.ljg{display:flex;flex-wrap:wrap;gap:6px}.ljg span{font-size:12px;font-weight:600;padding:3px 10px;border-radius:99px;background:#eef3fa;color:#0b3272}.ljg .c{background:#edf6df;color:#3f6d10}' +
      '.ljd{margin:0;font-size:13.5px;display:grid;gap:3px}.ljd b{color:#0f1f3d}.ljd span{color:#52658a}.ljd .hot{color:#b3261e;font-weight:700}.ljn{color:#52658a;font-size:13px;margin:12px 0 0}.ljm{text-align:center;margin:14px 0 0}.lje{padding:26px 20px;text-align:center;color:#52658a}.ljl>li.lje{display:block}' +
      '@media(max-width:860px){.ljf{grid-template-columns:1fr 1fr}.ljl>li{grid-template-columns:1fr}}@media(max-width:480px){.ljf{grid-template-columns:1fr}.ljl>li{padding:15px 16px}}';
    d.head.appendChild(s);
  }
  function tags(j, courses) {
    var names = (j.courseNumbers || []).map(function (n) { return nameOf(courses, n); }).filter(Boolean);
    return '<div class="ljg"><span>' + esc(j.employmentType || (j.jobType == 'Internship' ? 'Internship' : 'Job')) + '</span>' + names.slice(0, 2).map(function (n) { return '<span class="c">' + esc(n) + '</span>'; }).join('') +
      (names.length > 2 ? '<span class="c" title="' + esc(names.slice(2).join(', ')) + '">+' + (names.length - 2) + ' more</span>' : '') + '</div>';
  }
  function row(j) {
    var n = left(j);
    return '<li><div><h4>' + esc(j.title) + '</h4><p class="ljo">' + esc(j.companyName) + ' <span>· ' + esc([j.industrySector, j.location || 'Location not stated'].filter(Boolean).join(' · ')) + '</span></p>' + tags(j, J.courses) + (j.perksBenefits ? '<p class="ljo" style="margin:8px 0 0"><span>Perks: ' + esc(j.perksBenefits) + '</span></p>' : '') + '</div>' +
      '<div class="ljd">' + (j.experience ? '<span>Experience: ' + esc(j.experience) + '</span>' : '') +
      (j.isAdded ? (j.eligibility ? '<span>Eligibility: ' + esc(j.eligibility) + '</span>' : '') + '<span><b>' + (+j.vacancies || 1) + (j.vacancies == 1 ? ' vacancy' : ' vacancies') + '</b></span>' : n == null ? '<span>' + esc(j.lastDateText || 'No last date given') + '</span>' : '<span' + (n <= 3 ? ' class="hot"' : '') + '>' + day(j.closesAt) + ' · ' + leftText(n) + '</span>') + '</div></li>';
  }
  function results() {
    var L = J.list.filter(function (j) { return fits(j); }).sort(soon), all = J.list.filter(function (j) { return fits(j, true); });
    return '<div class="ljt" role="group" aria-label="Type of opening">' + TYPES.map(function (t) {
      return '<button type="button" aria-pressed="' + (t[0] == J.type) + '" onclick="ljSet(\'type\',\'' + t[0] + '\')">' + t[1] + '<b>' + all.filter(function (j) { return !t[0] || j.jobType == t[0]; }).length + '</b></button>'; }).join('') + '</div>' +
      '<ul class="ljl">' + (L.slice(0, J.n).map(row).join('') || '<li class="lje">Nothing matches right now. Choose another course or city, or clear the search.</li>') + '</ul>' +
      (L.length > J.n ? '<p class="ljm"><button type="button" class="btn o" onclick="ljMore()">Show more (' + (L.length - J.n) + ')</button></p>' : '');
  }
  function html() {
    if (!J.list) return J.err ? '<div class="ljh"><h2>Live openings</h2></div><div class="card lje">The openings could not load. <button type="button" class="btn o hbsm" onclick="ljLoad()">Try again</button></div>' : '<div class="card lje" role="status">Loading live openings…</div>';
    var opt = function (v, t, on) { return '<option value="' + esc(v) + '"' + (String(on) == String(v) ? ' selected' : '') + '>' + esc(t) + '</option>'; }, c = J.course || '', cities = {}, P = J.list, own = learner();
    if (own && !P.length) return '<div class="ljh"><h2>Live openings for your courses</h2></div><div class="card lje">' + (J.key != 'c' ? 'No internships or jobs for your courses right now. New ones are added every Friday.' : 'Internships and jobs for your course are shown here once you have a course.') + '</div>';
    P.forEach(function (j) { (j.cities || []).forEach(function (x) { cities[x] = (cities[x] || 0) + 1; }); });
    return '<div class="ljh"><h2>Live openings for ' + (own ? 'your' : 'our') + ' courses</h2><p>' + P.length + ' open now' + (J.at ? ' · Updated ' + day(J.at) : '') + '</p></div>' +
      '<div class="ljf"><div><label for="lj_q">Search</label><input id="lj_q" type="search" value="' + esc(J.q) + '" placeholder="Role, company or city" autocomplete="off" oninput="ljSet(\'q\',this.value)"></div>' +
      '<div><label for="lj_c">Course</label><select id="lj_c" onchange="ljSet(\'course\',this.value)">' + opt('', own ? 'All my courses' : 'All courses', c) + J.courses.map(function (x) { return opt(x.courseNumber, x.title, c); }).join('') + '</select></div>' +
      '<div><label for="lj_p">City</label><select id="lj_p" onchange="ljSet(\'city\',this.value)">' + opt('', 'All cities', J.city) + Object.keys(cities).sort(function (a, b) { return cities[b] - cities[a]; }).map(function (x) { return opt(x, x + ' (' + cities[x] + ')', J.city); }).join('') + '</select></div></div>' +
      '<div id="ljr" aria-live="polite">' + results() + '</div><p class="ljn">These openings are from other companies. We don’t run their hiring.</p>';
  }
  // nothing to show: the server has no openings, or is not updated yet. A learner is told why instead
  var off = function () { return J.err == 'off' || !!(J.list && !J.list.length && !learner()); };
  function draw() {
    [].forEach.call(d.querySelectorAll('.ljw'), function (b) { b.hidden = off(); b.innerHTML = b.hidden ? '' : html(); });
  }
  // data-keep: last dates stay readable (public/lms/embed.js removes dates from learner pages)
  // the panel; the list loads once and stays while the page is open (again only for another account or a new course)
  w.ljPanel = function () {
    css(); if (J.key != want()) { J.list = null; J.err = ''; }
    if (!J.list && !J.err) setTimeout(load, 0);
    return '<div class="ljw" data-keep' + (off() ? ' hidden' : '') + '>' + (off() ? '' : html()) + '</div>';
  };
  w.ljLoad = function () { J.err = ''; draw(); load(); };
  w.ljSet = function (k, v) { J[k] = k == 'q' ? String(v).trim() : v; J.n = STEP; [].forEach.call(d.querySelectorAll('.ljw #ljr'), function (b) { b.innerHTML = results(); }); };
  w.ljMore = function () { J.n += STEP * 2; [].forEach.call(d.querySelectorAll('.ljw #ljr'), function (b) { b.innerHTML = results(); }); };

  // the openings already loaded (chatbot)
  w.ljNow = function () { return J.list || []; };

  /* ---------- Admin → Jobs & internships: every course with its openings, those added here and the automatic ones ---------- */
  var KINDS = ['Full-time', 'Part-time', 'Internship', 'Contract', 'Freelance'];
  // the form and the table: [name, label, needed, longest text]
  var F = [['clientCompany', 'Client Company', 1, 160], ['industrySector', 'Industry / Sector', 0, 160], ['employmentType', 'Employment Type', 1], ['roleDomain', 'Role / Domain', 1, 160], ['vacancies', 'Vacancies', 1],
    ['eligibility', 'Eligibility', 0, 500], ['experience', 'Experience', 0, 120], ['location', 'Location', 0, 200], ['salaryStipend', 'Salary / Stipend', 0, 160], ['perksBenefits', 'Perks & Benefits', 0, 1000]];
  var isIntern = function (o) { return o.employmentType ? o.employmentType == 'Internship' : o.jobType == 'Internship'; };
  function aLoad() {
    A.asked = Date.now();
    client(function (c) {
      if (!c || !c.admin) { A.err = 'This needs the InGage backend.'; return aDraw(); }
      c.admin('live-jobs').then(function (r) {
        A.err = r.error ? r.error.message || 'Could not load the openings.' : '';
        if (!r.error && r.data) { A.list = r.data.data || []; A.added = r.data.added || []; A.courses = r.data.courses || []; A.st = r.data.status || {}; }
        aDraw();
      }, function () { A.err = 'Could not reach the server. Please try again.'; aDraw(); });
    });
  }
  // the openings of one course that fit the filters
  function aFit(o) {
    return (!A.type || (A.type == 'intern') == isIntern(o)) && (!A.q || words(A.q, [o.title, o.companyName, o.roleDomain, o.clientCompany, o.industrySector, o.location, o.eligibility, o.employmentType || o.jobType].join(' ')));
  }
  function aOf(n) { return { added: A.src == 'auto' ? [] : A.added.filter(function (o) { return hasAny(o, [n]) && aFit(o); }), auto: A.src == 'added' ? [] : A.list.filter(function (o) { return hasAny(o, [n]) && aFit(o); }) }; }
  var td = function (label, html, c) { return '<td data-l="' + esc(label) + '"' + (c ? ' class="' + c + '"' : '') + '>' + html + '</td>'; };
  var ab = function (label, call, c, say) { return '<button type="button" class="btn ' + c + ' hbsm" onclick="' + call + '"' + (say ? ' aria-label="' + esc(say) + '"' : '') + '>' + label + '</button>'; };
  var shown = function (o) { return '<span class="ljs' + (o.isHidden ? ' off' : '') + '">' + (o.isHidden ? 'Hidden' : 'Visible') + '</span>'; };
  function addedTable(L) {
    return '<h4>Added by InGage (' + L.length + ')</h4><div class="ljtw"><table class="ljtb wide"><thead><tr>' + F.map(function (f) { return '<th>' + esc(f[1]) + '</th>'; }).join('') + '<th>Status</th></tr></thead><tbody>' + L.map(function (o) {
      var id = esc(o.id), n = o.roleDomain + ', ' + o.clientCompany;
      return '<tr' + (o.isHidden ? ' class="off"' : '') + '>' + F.map(function (f) { var v = o[f[0]]; v = v === '' || v == null ? '—' : esc(v); return td(f[1], f[0] == 'clientCompany' ? '<b>' + v + '</b>' : v); }).join('') + 
        td('', shown(o) + '<div class="ljb">' + ab('Edit', "ljEdit('" + id + "')", 'o', 'Edit ' + n) + ab(o.isHidden ? 'Show' : 'Hide', "ljHide('" + id + "')", 'o', (o.isHidden ? 'Show ' : 'Hide ') + n) + ab('Delete', "ljDel('" + id + "')", 'o hbdel', 'Delete ' + n) + '</div>', 'act') + '</tr>'; }).join('') + '</tbody></table></div>';
  }
  function autoTable(L) {
    return '<h4>Collected automatically (' + L.length + ')</h4><div class="ljtw"><table class="ljtb"><thead><tr><th>Role</th><th>Company</th><th>Type</th><th>Location</th><th>Last date</th><th>Status</th><th></th></tr></thead><tbody>' + L.slice(0, A.n).map(function (j) {
      return '<tr' + (j.isHidden ? ' class="off"' : '') + '>' + td('Role', '<b>' + esc(j.title) + '</b>') + td('Company', esc(j.companyName)) + td('Type', j.jobType == 'Internship' ? 'Internship' : 'Job') + td('Location', esc(j.location || '—')) + td('Last date', day(j.closesAt) || '—') + td('Status', shown(j)) +
        td('', '<div class="ljb">' + (link(j.applyLink) ? '<a class="btn o hbsm" href="' + esc(j.applyLink) + '" target="_blank" rel="noopener noreferrer">Open</a>' : '') + ab(j.isHidden ? 'Show' : 'Hide', "ljHide('" + esc(j.id) + "')", 'o', (j.isHidden ? 'Show ' : 'Hide ') + j.title) + '</div>', 'act') + '</tr>'; }).join('') + '</tbody></table></div>' +
      (L.length > A.n ? '<p class="ljm"><button type="button" class="btn o hbsm" onclick="ljAMore()">Show more (' + (L.length - A.n) + ')</button></p>' : '');
  }
  function aRows() {
    var on = A.q || A.type || A.src, rows = A.courses.map(function (c) { var o = aOf(c.courseNumber); o.c = c; return o; }).filter(function (o) { return !on || o.added.length + o.auto.length; });
    return rows.map(function (o) {
      var n = o.c.courseNumber, open = A.open == n, a = o.added.length, b = o.auto.length;
      return '<section class="ljc' + (open ? ' on' : '') + '" id="ljc' + n + '"><div class="ljch"><button type="button" class="ljct" aria-expanded="' + open + '" onclick="ljAOpen(' + n + ')"><b>' + esc(o.c.title) + '</b><span>' + (a + b ? '<i' + (a ? ' class="g"' : '') + '>' + a + ' added</i><i>' + b + ' automatic</i>' : '<i>No openings yet</i>') + '</span></button>' +
        ab('+ Add', "ljEdit(''," + n + ')', 'o', 'Add a job or internship to ' + o.c.title) + '</div>' +
        (open ? '<div class="ljcb">' + (a ? addedTable(o.added) : '') + (b ? autoTable(o.auto) : '') + (a + b ? '' : '<p class="meta" style="margin:0">Nothing here yet. Use “+ Add” to add the first job or internship of this course.</p>') + '</div>' : '') + '</section>'; }).join('') || '<p class="lje">Nothing matches. Clear the search or choose “All”.</p>';
  }
  function aHtml() {
    if (!A.list) return '<b>Jobs &amp; internships</b><p class="meta">' + (A.err ? esc(A.err) + ' <button type="button" class="btn o hbsm" onclick="ljALoad()">Try again</button>' : 'Loading…') + '</p>';
    var s = A.st, pick = function (id, label, k, L) { return '<div><label for="' + id + '">' + label + '</label><select id="' + id + '" onchange="ljASet(\'' + k + '\',this.value)">' + L.map(function (x) { return '<option value="' + x[0] + '"' + (A[k] == x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></div>'; };
    return '<div class="ljah"><div><b>Jobs &amp; internships by course</b><p class="meta">' + A.added.length + ' added by InGage, ' + A.list.length + ' collected automatically. Learners see the visible ones of their own courses, without the salary.</p></div><div class="ljb">' + ab('+ Add job or internship', 'ljEdit()', '') + (s.isOn ? '<button type="button" class="btn o hbsm" onclick="ljUpdate()"' + (A.upd ? ' disabled' : '') + '>' + (A.upd ? 'Updating…' : 'Update automatic ones') + '</button>' : '') + '</div></div>' +
      '<p class="meta" style="margin:4px 0 0">' + (s.updatedAt ? 'Automatic openings are updated every Friday, last on ' + day(s.updatedAt) + '.' : 'Automatic openings are not updated yet.') + (s.isOn ? '' : ' Automatic updates are switched off on the server.') + '</p>' +
      (s.error || A.err ? '<p role="alert" style="color:#b3261e;font-weight:600;margin:8px 0 0">' + esc(A.err || 'The last automatic update did not work: ' + s.error) + '</p>' : '') +
      '<div class="ljf ljaf"><div><label for="lja_q">Search</label><input id="lja_q" type="search" value="' + esc(A.q) + '" placeholder="Role, company or city" oninput="ljASet(\'q\',this.value)"></div>' + pick('lja_s', 'Show', 'src', [['', 'All openings'], ['added', 'Added by InGage'], ['auto', 'Collected automatically']]) + pick('lja_t', 'Type', 'type', [['', 'Jobs and internships'], ['intern', 'Internships'], ['job', 'Jobs']]) + '</div><div id="ljar">' + aRows() + '</div>';
  }
  function aCss() {
    if ($('ljacss')) return; var s = d.createElement('style'); s.id = 'ljacss';
    s.textContent = '.ljah{display:flex;flex-wrap:wrap;gap:12px 20px;justify-content:space-between;align-items:flex-start}.ljah>div:first-child{flex:1 1 320px;min-width:0}.ljah b{font-size:17px}.ljah p{margin:4px 0 0}.ljb{display:flex;flex-wrap:wrap;gap:6px}.ljah .btn{padding:10px 16px!important}.ljaf{margin:16px 0}' +
      '.ljc{border:1px solid #e3e8ef;border-radius:14px;margin:0 0 10px;background:#fff}.ljc.on{border-color:#b9cbe6}.ljch{display:flex;align-items:center;gap:10px;padding:0 14px 0 0}.ljct{flex:1;min-width:0;display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;justify-content:space-between;text-align:left;border:0;background:none;padding:14px 6px 14px 16px;font:inherit;color:#0f1f3d;cursor:pointer;border-radius:14px}.ljct:before{content:"";width:8px;height:8px;border:solid #52658a;border-width:0 2px 2px 0;transform:rotate(-45deg);flex:none;transition:transform .15s}.ljc.on .ljct:before{transform:rotate(45deg)}.ljct:focus-visible{outline:2px solid #15428f;outline-offset:-2px}.ljct b{flex:1 1 200px;min-width:0;font-size:15px}.ljct span{display:flex;gap:6px;flex-wrap:wrap}.ljct i{font:600 12.5px Inter,sans-serif;background:#eef3fa;color:#33425c;border-radius:99px;padding:4px 10px;white-space:nowrap}.ljct i.g{background:#e7f6d6;color:#3d6b0e}' +
      '.ljcb{border-top:1px solid #edf1f6;padding:14px 16px 16px}.ljcb h4{margin:0 0 8px;font-size:14px;color:#33425c}.ljtw+h4{margin-top:20px}.ljtw{overflow-x:auto}.ljtb{width:100%;border-collapse:collapse;font-size:13.5px}.ljtb th{text-align:left;font-size:11.5px;letter-spacing:.04em;text-transform:uppercase;color:#55606e;padding:8px;border-bottom:1px solid #e3e8ef;vertical-align:bottom}.ljtb td,.ljtb th{white-space:normal!important}.ljtb td{padding:10px 8px;border-bottom:1px solid #eef1f5;vertical-align:top;overflow-wrap:break-word;max-width:230px}.ljtb.wide{font-size:13px}.ljtb.wide th,.ljtb.wide td{padding-left:6px!important;padding-right:6px!important}.ljtb.wide th{text-transform:none!important;letter-spacing:0!important;font-size:12px!important}.ljtb.wide .act .ljs{display:block;text-align:center;margin-bottom:6px}.ljtb tr.off td:not(.act){opacity:.55}.ljtb .act .ljb{justify-content:flex-end;flex-wrap:nowrap}.ljtb.wide .act .ljb{flex-direction:column;align-items:stretch}.ljtb.wide .act .btn{text-align:center}.ljs{font-size:12px;font-weight:700;border-radius:99px;padding:3px 9px;background:#e7f6d6;color:#3d6b0e}.ljs.off{background:#eceff3;color:#55606e}' +
      '.ljfm{display:grid;grid-template-columns:1fr 1fr;gap:12px 16px;text-align:left}.ljfm .ljfw{grid-column:1/-1}.ljfm label,.ljfm .lb{display:block;font-weight:600;font-size:13px;color:#33425c;margin:0 0 4px;text-transform:none;letter-spacing:0}.ljfm input:not([type=checkbox]),.ljfm select{width:100%;box-sizing:border-box;margin:0;height:44px;border:1px solid #cfd9e6;border-radius:10px;padding:0 12px;font:400 15px Inter,sans-serif;color:#0f1f3d;background:#fff}.ljfc{display:grid;grid-template-columns:1fr 1fr;gap:2px 14px;max-height:170px;overflow:auto;border:1px solid #cfd9e6;border-radius:10px;padding:8px 12px}.ljfm .ljfc label{display:flex;gap:8px;align-items:flex-start;font-weight:500;font-size:14px;margin:0;padding:5px 0;cursor:pointer}.ljfc input{width:auto;margin:2px 0 0;flex:none}' +
      '@media(max-width:820px){.ljtb.wide{min-width:0}.ljtb thead{display:none}.ljtb,.ljtb tbody,.ljtb tr,.ljtb td{display:block;width:auto;max-width:none}.ljtb tr{border:1px solid #e3e8ef;border-radius:12px;padding:8px 12px;margin:0 0 10px}.ljtb td{border:0;padding:5px 0;display:grid;grid-template-columns:118px minmax(0,1fr);gap:10px}.ljtb td:before{content:attr(data-l);color:#55606e;font-size:12.5px;font-weight:600}.ljtb td.act{display:block;padding-top:8px}.ljtb.wide .act .ljs{display:inline-block}.ljtb td.act:before{content:none}.ljtb .act .ljb,.ljtb.wide .act .ljb{flex-direction:row;flex-wrap:wrap;justify-content:flex-start}.ljtw{overflow:visible}.ljs{justify-self:start}}' +
      '@media(max-width:560px){.ljfm,.ljfc{grid-template-columns:1fr}.ljch{padding-right:10px}.ljct{padding-left:12px}.ljct b{flex-basis:calc(100% - 30px)}.ljct span{margin-left:22px}}';
    d.head.appendChild(s);
  }
  function aDraw() { var b = $('lja'); if (b) b.innerHTML = aHtml(); }
  function aList() { var b = $('ljar'); if (b) b.innerHTML = aRows(); }
  w.ljAdmin = function () {
    css(); aCss(); var me = (w.US && w.US.email) || '';
    if (A.me !== me) { A.me = me; A.list = null; A.err = ''; A.asked = 0; } // another staff login in this tab
    if (Date.now() - A.asked > 300000) { A.asked = Date.now(); setTimeout(aLoad, 0); }
    return '<div class="card" id="lja">' + aHtml() + '</div>';
  };
  w.ljALoad = function () { A.err = ''; aDraw(); aLoad(); };
  w.ljASet = function (k, v) { A[k] = k == 'q' ? String(v).trim() : v; A.n = 20; aList(); };
  w.ljAOpen = function (n) { A.open = A.open == n ? 0 : n; A.n = 20; aList(); var b = d.querySelector('#ljc' + n + ' .ljct'); if (b) b.focus({ preventScroll: true }); };
  w.ljAMore = function () { A.n += 40; aList(); };
  function say(t) { w.sw({ toast: true, position: 'top-end', icon: 'success', title: t, timer: 1600, showConfirmButton: false }); }
  function done(open) { A.busy = false; J.list = null; if (open) A.open = open; aLoad(); }
  var addedOf = function (id) { return A.added.filter(function (o) { return o.id == id; })[0]; };
  // add ('' or nothing; course: ticked at the start) or change one
  w.ljEdit = function (id, course) {
    var o = id ? addedOf(id) : null, on = o ? o.courseNumbers : course ? [course] : []; if (id && !o) return;
    var html = '<div class="ljfm"><div class="ljfw"><span class="lb" id="ljf_cl">Courses * <span class="meta" style="font-weight:400">(learners of these courses see it)</span></span><div class="ljfc" role="group" aria-labelledby="ljf_cl">' + A.courses.map(function (c) { return '<label><input type="checkbox" value="' + c.courseNumber + '"' + (on.indexOf(c.courseNumber) > -1 ? ' checked' : '') + '> ' + esc(c.title) + '</label>'; }).join('') + '</div></div>' +
      F.map(function (f) {
        var i = 'ljf_' + f[0], v = o ? o[f[0]] : '', more = ' id="' + i + '"' + (f[3] ? ' maxlength="' + f[3] + '"' : '');
        return '<div><label for="' + i + '">' + esc(f[1]) + (f[2] ? ' *' : '') + '</label>' + (f[0] == 'employmentType' ? '<select' + more + '><option value="">Choose…</option>' + KINDS.map(function (k) { return '<option' + (k == v ? ' selected' : '') + '>' + k + '</option>'; }).join('') + '</select>' :
          '<input' + more + (f[0] == 'vacancies' ? ' type="number" min="1" step="1" inputmode="numeric"' : ' type="text"') + ' autocomplete="off" value="' + esc(v) + '">') + '</div>'; }).join('') + '</div>';
    w.Swal.fire({ title: o ? 'Edit job or internship' : 'Add job or internship', width: 760, showCancelButton: true, confirmButtonText: o ? 'Save' : 'Add', focusConfirm: false, html: html,
      preConfirm: function () {
        var b = {}, bad = ''; b.courseNumbers = [].map.call(d.querySelectorAll('.ljfc input:checked'), function (x) { return +x.value; });
        if (!b.courseNumbers.length) bad = 'Please choose at least one course.';
        F.forEach(function (f) { b[f[0]] = String($('ljf_' + f[0]).value || '').trim(); if (f[2] && !b[f[0]] && !bad) bad = 'Please ' + (f[0] == 'employmentType' ? 'choose the ' : 'enter ') + f[1] + '.'; });
        b.vacancies = +b.vacancies; if (!bad && !(b.vacancies >= 1 && b.vacancies % 1 == 0)) bad = 'Vacancies must be a whole number from 1.';
        if (bad) { w.Swal.showValidationMessage(bad); return false; }
        return new Promise(function (ok) { // the form stays open, with what was typed, until it is saved
          var no = function (m) { w.Swal.showValidationMessage(esc(m || 'Not saved. Please try again.')); ok(false); };
          client(function (c) { if (!c) return no('This needs the InGage backend.'); c.liveJobs.save(id || '', b).then(function (r) { if (r.error) no(r.error.message); else ok(b); }, function () { no('Could not reach the server. Please try again.'); }); });
        });
      }
    }).then(function (r) { if (!r.isConfirmed) return; var L = r.value.courseNumbers; done(L.indexOf(A.open) > -1 ? A.open : L[0]); say(o ? 'Saved' : 'Added'); });
  };
  w.ljDel = function (id) {
    var o = addedOf(id), k = o ? o.courseNumbers.length : 0; if (!o || A.busy) return;
    w.sw({ icon: 'warning', title: 'Delete this opening?', text: o.roleDomain + ' · ' + o.clientCompany + (k > 1 ? '. It is in ' + k + ' courses and is removed from all of them.' : '.') + ' This cannot be undone. To only stop showing it, use Hide.', showCancelButton: true, confirmButtonText: 'Delete', confirmButtonColor: '#b3261e', reverseButtons: true }).then(function (r) {
      if (!r.isConfirmed) return; A.busy = true;
      client(function (c) { c.liveJobs.remove(id).then(function (x) { if (x.error) { A.busy = false; A.err = x.error.message || 'Not deleted. Please try again.'; return aDraw(); } done(); say('Deleted'); }, function () { A.busy = false; A.err = 'Could not reach the server. Please try again.'; aDraw(); }); });
    });
  };
  w.ljHide = function (id) {
    var j = addedOf(id) || (A.list || []).filter(function (x) { return x.id == id; })[0]; if (!j || A.busy) return; A.busy = true;
    var end = function (e) { A.busy = false; A.err = e || ''; aDraw(); };
    client(function (c) {
      if (!c) return end('This needs the InGage backend.');
      c.liveJobs.hide(id, !j.isHidden).then(function (r) { if (r.error) return end(r.error.message || 'Not saved. Please try again.'); j.isHidden = !j.isHidden; J.list = null; end(); }, function () { end('Could not reach the server. Please try again.'); });
    });
  };
  w.ljUpdate = function () {
    if (A.upd) return; A.upd = true; A.err = ''; aDraw();
    var end = function (e) { A.upd = false; J.list = null; if (e) { A.err = e; return aDraw(); } aLoad(); };
    client(function (c) {
      if (!c) return end('This needs the InGage backend.');
      c.liveJobs.refresh().then(function (r) { end(r.error ? r.error.message || 'Not updated. Please try again.' : ''); }, function () { end('Could not reach the server. Please try again.'); });
    });
  };
})(window);
