/* ingage EduTech – live internships and jobs matched to the courses.
 * The server collects them every Friday (GET /api/live-jobs → MongoDB liveJobs). Shown on the Internships page, in
 * Dashboard → Internships & Jobs, and in Admin → Jobs & internships (hide, update now).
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
  var A = { list: null, asked: 0, courses: [], st: {}, err: '', busy: false, q: '', course: '', n: 20, upd: false };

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
    return !J.q || words(J.q, [j.title, j.companyName, j.location, (j.cities || []).join(' '), j.jobType].concat((j.courseNumbers || []).map(function (n) { return nameOf(J.courses, n); })).join(' '));
  }
  // closing soon first, no last date at the end
  var soon = function (a, b) { return (a.closesAt ? +new Date(a.closesAt) : 9e15) - (b.closesAt ? +new Date(b.closesAt) : 9e15); };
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
    return '<div class="ljg"><span>' + (j.jobType == 'Internship' ? 'Internship' : 'Job') + '</span>' + names.slice(0, 2).map(function (n) { return '<span class="c">' + esc(n) + '</span>'; }).join('') +
      (names.length > 2 ? '<span class="c" title="' + esc(names.slice(2).join(', ')) + '">+' + (names.length - 2) + ' more</span>' : '') + '</div>';
  }
  function row(j) {
    var n = left(j);
    return '<li><div><h4>' + esc(j.title) + '</h4><p class="ljo">' + esc(j.companyName) + ' <span>· ' + esc(j.location || 'Location not stated') + '</span></p>' + tags(j, J.courses) + '</div>' +
      '<div class="ljd">' + (j.experience ? '<span>Experience: ' + esc(j.experience) + '</span>' : '') +
      (n == null ? '<span>' + esc(j.lastDateText || 'No last date given') + '</span>' : '<span' + (n <= 3 ? ' class="hot"' : '') + '>' + day(j.closesAt) + ' · ' + leftText(n) + '</span>') + '</div></li>';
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

  /* ---------- Admin → Jobs & internships ---------- */
  function aLoad() {
    A.asked = Date.now();
    client(function (c) {
      if (!c || !c.admin) { A.err = 'This needs the InGage backend.'; return aDraw(); }
      c.admin('live-jobs').then(function (r) {
        A.err = r.error ? (r.status == 404 ? 'The server has not been updated with live openings yet.' : r.error.message || 'Could not load the openings.') : '';
        if (!r.error && r.data) { A.list = r.data.data || []; A.courses = r.data.courses || []; A.st = r.data.status || {}; }
        aDraw();
      }, function () { A.err = 'Could not reach the server. Please try again.'; aDraw(); });
    });
  }
  function aRows() {
    var L = A.list.filter(function (j) { return (A.course === '' || hasAny(j, [+A.course])) && (!A.q || words(A.q, [j.title, j.companyName, j.location, j.jobType].join(' '))); });
    return '<div class="tw"><table style="width:100%"><thead><tr><th align="left">Opening</th><th align="left">Matching courses</th><th align="left">Last date</th><th align="left">Status</th><th></th></tr></thead><tbody>' + (L.slice(0, A.n).map(function (j) {
      return '<tr' + (j.isHidden ? ' style="opacity:.6"' : '') + '><td style="white-space:normal;min-width:240px"><b>' + esc(j.title) + '</b><div class="meta" style="font-size:12.5px">' + esc(j.companyName) + ' · ' + esc(j.location || '—') + ' · ' + esc(j.jobType) + '</div></td><td class="meta" style="white-space:normal;min-width:180px">' + esc((j.courseNumbers || []).map(function (n) { return nameOf(A.courses, n); }).filter(Boolean).join(', ')) + '</td><td style="white-space:nowrap">' + (day(j.closesAt) || '—') + '</td><td>' + (j.isHidden ? 'Hidden' : 'Visible') + '</td><td style="white-space:nowrap">' +
        (link(j.applyLink) ? '<a class="btn o hbsm" href="' + esc(j.applyLink) + '" target="_blank" rel="noopener noreferrer">Open</a> ' : '') + '<button type="button" class="btn o hbsm" onclick="ljHide(\'' + esc(j.id) + '\')" aria-label="' + (j.isHidden ? 'Show ' : 'Hide ') + esc(j.title) + '">' + (j.isHidden ? 'Show' : 'Hide') + '</button></td></tr>'; }).join('') || '<tr><td colspan="5" class="meta">No openings.</td></tr>') + '</tbody></table></div>' +
      (L.length > A.n ? '<p class="ljm"><button type="button" class="btn o" onclick="ljAMore()">Show more (' + (L.length - A.n) + ')</button></p>' : '');
  }
  function aHtml() {
    if (!A.list) return '<b>Live openings</b><p class="meta">' + (A.err ? esc(A.err) + ' <button type="button" class="btn o hbsm" onclick="ljALoad()">Try again</button>' : 'Loading…') + '</p>';
    var s = A.st, hid = A.list.filter(function (j) { return j.isHidden; }).length;
    return '<div class="jb"><b>Live openings (' + (A.list.length - hid) + ' visible' + (hid ? ', ' + hid + ' hidden' : '') + ')</b>' + (s.isOn ? '<button type="button" class="btn o" onclick="ljUpdate()"' + (A.upd ? ' disabled' : '') + '>' + (A.upd ? 'Updating…' : 'Update now') + '</button>' : '') + '</div>' +
      '<p class="meta" style="margin:6px 0 0">Internships and jobs of other companies, collected automatically every Friday and matched to our courses. ' + (s.updatedAt ? 'Last updated ' + day(s.updatedAt) + ': ' + s.matched + ' of ' + s.found + ' openings match a course.' : 'Not updated yet.') + (s.isOn ? '' : ' Automatic updates are switched off on the server.') + '</p>' +
      (s.error || A.err ? '<p role="alert" style="color:#b3261e;font-weight:600;margin:8px 0 0">' + esc(A.err || 'The last try did not work: ' + s.error) + '</p>' : '') +
      '<div class="ljf" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr));margin-top:14px"><div><label for="lja_q">Search</label><input id="lja_q" type="search" value="' + esc(A.q) + '" placeholder="Role, company or city" oninput="ljASet(\'q\',this.value)"></div><div><label for="lja_c">Course</label><select id="lja_c" onchange="ljASet(\'course\',this.value)"><option value="">All courses</option>' +
      A.courses.map(function (c) { var n = A.list.filter(function (j) { return hasAny(j, [c.courseNumber]); }).length; return '<option value="' + c.courseNumber + '"' + (A.course == c.courseNumber ? ' selected' : '') + '>' + esc(c.title) + ' (' + n + ')</option>'; }).join('') + '</select></div></div><div id="ljar">' + aRows() + '</div>';
  }
  function aDraw() { var b = $('lja'); if (b) b.innerHTML = aHtml(); }
  function aList() { var b = $('ljar'); if (b) b.innerHTML = aRows(); }
  w.ljAdmin = function () { css(); if (Date.now() - A.asked > 300000) { A.asked = Date.now(); setTimeout(aLoad, 0); } return '<div class="card" id="lja" style="margin-bottom:22px">' + aHtml() + '</div>'; };
  w.ljALoad = function () { A.err = ''; aDraw(); aLoad(); };
  w.ljASet = function (k, v) { A[k] = k == 'q' ? String(v).trim() : v; A.n = 20; aList(); };
  w.ljAMore = function () { A.n += 40; aList(); };
  w.ljHide = function (id) {
    var j = (A.list || []).filter(function (x) { return x.id == id; })[0]; if (!j || A.busy) return; A.busy = true;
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
