/* ingage EduTech – student dashboard (My Learning, #learn).
 * Signed-in learners get their own dashboard with four tabs:
 *   My courses  – the courses they paid for / enrolled in, with progress; opening one shows the lesson player
 *   Explore     – InGage courses (by category) and InGage + Google programs (Admin → Career Hub → Courses)
 *   Resume builder, Internships & jobs, Placement preparation, Certification, Alumni community (career tools)
 *   Profile     – name, phone, college, city, student ID, enrolled courses and payment receipts
 * The lesson player itself is unchanged (renderLearn in index.html).
 */
(function (w) {
  'use strict';
  // Picture for the InGage + Google program card: the website's program images (/assets/courses/gcp-*.jpg). Where the
  // portal runs without the website, or for a program with no picture, the image hides itself and the globe shows.
  var GPIMG = [[/gen(erative)?\s*ai|vertex/i, 'genai'], [/cyber|security/i, 'cyber'], [/data/i, 'data'], [/foundation|gccf/i, 'gccf'], [/cloud|gce|engineer|ace/i, 'gce']];
  function gpImg(t) {
    var m = GPIMG.filter(function (r) { return r[0].test(String(t || '')); })[0];
    return m ? '<img src="/assets/courses/gcp-' + m[1] + '.jpg" alt="" loading="lazy" onerror="this.remove()">' : '';
  }
  var d = w.document, $ = function (i) { return d.getElementById(i); };
  var esc = function (v) { return w.esc(v); };
  var SD = { tab: 'home', q: '', play: false, force: false, last: '', cat: 'All', stu: undefined };

  function enrolled() { var e = w.myE ? w.myE() : {}; return Object.keys(e).filter(function (k) { return w.cf(k); }); }
  function student() { return !!(w.US && w.US.email && w.US.role != 'a' && w.US.role != 'm'); }
  function inDash() { return (location.hash || '') == '#learn'; }
  var lc = function (v) { return String(v || '').trim().toLowerCase(); };

  /* ---------- courses from the student record (Admin → Learners) ----------
   * A paid Fee Payment form adds its course to the student record at once (server: registration-access.js), and staff can
   * add one in Admin → Learners → Edit. Every course on the record shows in My Courses:
   *  - an InGage course opens its lessons (the enrolment is added once and saved to the account like a checkout payment)
   *  - an InGage + Google program shows as a program card */
  function stuTitles(s) {
    if (!s) return [];
    return [].concat(s.courses || [], s.course || []).map(function (t) { return String(t || '').trim(); })
      .filter(function (t, i, a) { return t && a.map(lc).indexOf(lc(t)) == i; });
  }
  function ingageByTitle(t) { return (w.C || []).filter(function (c) { return lc(c.t) == lc(t); })[0] || null; }
  function grantFromRecord(s) {
    if (!s || !student() || !w.enr || !w.sv) return false;
    var em = w.US.email, all = w.enr(), u = all[em] = all[em] || {}, added = false, fees = s.fees || {};
    stuTitles(s).forEach(function (t) {
      var c = ingageByTitle(t); if (!c || u[c.i]) return;
      u[c.i] = { txn: 'REG' + (s.code ? '-' + s.code : ''), inv: '', date: new Date().toLocaleDateString('en-IN'), amt: +fees[t] || 0, list: c.f, cp: '', pm: 'Fee payment', done: [], reg: 1 };
      added = true;
    });
    if (added) w.sv('sf_enr', all);
    return added;
  }
  function gPrograms(s) { return stuTitles(s).filter(function (t) { return !ingageByTitle(t); }); }
  function pct(ci) { var e = w.myE()[ci], t = w.nTot(ci) || 1; return Math.min(100, Math.round(w.dnCnt(e, ci) / t * 100)); }

  /* Logins that see only their learning: no GROW (Skill Assessment, Packages) or CAREER (Resume Builder … Alumni)
   * sections, no skill assessment page or card, no career readiness panel. CFG.learningOnly can add more emails. */
  var LEARNING_ONLY = ['ramkumar@myingage.com', 'jeyaramtechie@gmail.com'];
  var GROW_CAREER = ['GROW', 'CAREER', 'skills', 'score', 'plans', 'resume', 'jobs', 'prep', 'cert', 'alumni'];
  function learningOnly() {
    var em = String((w.US && w.US.email) || '').trim().toLowerCase(), extra = (w.CFG && w.CFG.learningOnly) || [];
    return !!em && LEARNING_ONLY.concat(extra).some(function (x) { return String(x).trim().toLowerCase() == em; });
  }
  w.sdLearningOnly = learningOnly;
  /* The menu grows with the learner: new → Skill Assessment + Profile; assessment completed → + Dashboard, Assessment Score, Packages;
   * paid → + My Courses, Explore and the career steps, each opening at its course progress (30% resume … 100% certificate, alumni). */
  var MIN_STAGE = { home: 1, score: 1, plans: 1, mine: 2, mirp: 2, explore: 2, view: 2, prog: 2, resume: 2, jobs: 2, prep: 2, cert: 2, alumni: 2, amb: 2 };
  function stage() {
    if (!student() || learningOnly()) return 2;
    var s = w.spStage ? w.spStage(enrolled().length > 0 || !!(SD.stu && gPrograms(SD.stu).length)) : 2; // paid: a course, or an InGage + Google program on the student record
    return s == null ? SD.stage : (SD.stage = s); // null: the skill report is still loading
  }
  var allowed = function (t, st) { return (MIN_STAGE[t] || 0) <= st; };
  // something is bought: Explore and the career tools are open. Before that the way in is the assessment, then a package.
  function bought() { return stage() == 2; }
  w.sdBought = bought;
  function buyBtn(cls, icon) {
    var x = bought() ? ['explore', 'Explore courses', 'compass'] : stage() ? ['plans', 'View packages', 'card'] : ['skills', 'Take the skill assessment', 'chart'];
    return '<button type="button" class="' + cls + '" onclick="sdTab(\'' + x[0] + '\')">' + (icon ? icon(x[2]) : '') + x[1] + (icon ? '' : ' →') + '</button>';
  }
  w.sdAllowed = function (t) { var s = stage(); return s == null || allowed(t, s); };
  function bar() {
    var n = enrolled().length, T = [['home', 'Dashboard', 'home'], ['LEARNING'], ['mine', 'My Courses' + (n ? ' (' + n + ')' : ''), 'book']].concat(mirpOn() ? [['mirp', 'MIRP Program', 'target']] : [], [['explore', 'Explore Courses', 'compass'], ['GROW'], ['skills', 'Skill Assessment', 'chart'], ['score', 'Assessment Score', 'target'], ['plans', 'Packages', 'card'], ['CAREER'], ['resume', 'Resume Builder', 'file'], ['jobs', 'Internships & Jobs', 'brief'], ['prep', 'Placement Preparation', 'target'], ['cert', 'Certification', 'award'], ['alumni', 'Alumni Community', 'users'], ['ACCOUNT'], ['amb', 'Ambassador', 'globe'], ['profile', 'Profile', 'user']]);
    if (learningOnly()) T = T.filter(function (t) { return t[0] != 'amb' && GROW_CAREER.indexOf(t[0]) < 0; });
    var st = stage(); if (st == null) st = 0; T = T.filter(function (t) { return t.length == 1 || allowed(t[0], st); });
    T = T.filter(function (t, i) { return t.length > 1 || (T[i + 1] && T[i + 1].length > 1); }); // no heading over an empty group
    // a career step below its milestone shows the % it opens at
    var P = n ? pct(w.ccId()) : 0, lockAt = function (k) { var x = w.stageNeed && /^(resume|jobs|prep|cert|alumni)$/.test(k) ? w.stageNeed(k) : 0; return x && P < x ? '<span class="sdlk" title="Opens at ' + x + '% course progress">🔒 ' + x + '%</span>' : ''; };
    var ic = function (k) { return w.dashIco ? w.dashIco(k) : ''; };
    var nm = String((w.US && w.US.name) || '').split(' ')[0] || 'there';
    return '<div class="sdh"><div><h2 style="margin:0">Hi, ' + esc(nm) + ' 👋</h2><p class="meta" style="margin:4px 0 0">Your student dashboard</p></div></div>' +
      '<div class="sdt" role="tablist">' + T.map(function (t) { if (t.length == 1) return '<span class="sdgh" role="presentation">' + t[0] + '</span>'; var on = (SD.tab == 'view' || SD.tab == 'prog' ? 'explore' : SD.tab) == t[0]; return '<button type="button" role="tab" aria-selected="' + on + '" class="' + (on ? 'on' : '') + '" onclick="sdTab(\'' + t[0] + '\')">' + ic(t[2]) + '<span>' + t[1] + '</span>' + lockAt(t[0]) + '</button>'; }).join('') + '</div>';
  }

  /* ---------- MIRP (Manufacturing Industry Readiness Program, course 27 – mirp-course.js) ----------
   * the dedicated learning page: the 10-day plan with each day's progress, the skill scorecard, internships and placement */
  function mirpOn() { var M = w.MIRP; return !!(M && w.cf(M.id) && enrolled().indexOf(String(M.id)) > -1); }
  w.sdMirpOn = mirpOn;
  function mirp() {
    var M = w.MIRP; if (!mirpOn()) { SD.tab = 'home'; return home(); }
    var c = w.cf(M.id), e = w.myE()[M.id] || {}, done = e.done || [], lq = (w.lmsG && w.lmsG().lq) || {}, S = M.score(lq), P = pct(M.id), ms = [];
    try { ms = w.mods(c); } catch (x) { /* no lessons */ }
    var next = -1, count = w.courseCountdown ? w.courseCountdown(c) : '';
    var days = M.days.map(function (d, i) {
      var ls = (ms[i] && ms[i].ls) || [], n = ls.filter(function (l) { return done.indexOf(l.id) > -1; }).length, all = ls.length && n >= ls.length;
      var q = lq['c' + M.id + '_m' + (i + 1) + 'q'], qs = q && q.s != null ? q.s + '/' + ((ms[i] && ms[i].qs && ms[i].qs.length) || 5) : '';
      if (!all && next < 0) next = i;
      return '<tr class="' + (all ? 'ok' : i == next ? 'nx' : '') + '"><td><b>' + esc(d.label) + '</b><div class="meta">Day ' + d.day + '</div></td><td>' + esc(d.title) + '<div class="meta">' + esc(d.mode) + ' · ' + d.hours + ' hours</div></td>' +
        '<td>' + (all ? '✅ Done' : n ? n + ' of ' + ls.length + ' sessions' : i == next && !count ? '▶ Up next' : '—') + (qs ? '<div class="meta">Test ' + qs + '</div>' : '') + '</td></tr>';
    }).join('');
    var bar = function (p) { return '<div class="sdpr"><div class="sdbar"><i style="width:' + (p || 0) + '%"></i></div><b>' + (p == null ? '—' : p + '%') + '</b></div>'; };
    var areas = S.areas.map(function (a) { return '<div class="mrpa"><div><b>' + esc(a.area) + '</b><span class="meta">Weightage ' + a.weight + '%</span></div>' + (a.percent == null ? '<span class="meta">Not assessed yet</span>' : bar(a.percent)) + '</div>'; }).join('');
    return '<div class="sdi"><h3>🏭 Manufacturing Industry Readiness Program</h3><p class="meta">10 days · 80 hours · hybrid: 7 foundation days (live online / classroom), then 3 hands-on days on the shop floor.</p></div>' +
      '<div class="mrph card"><div><small>Your progress</small><h2>' + P + '% complete</h2>' + bar(P) + '<p class="meta" style="margin:8px 0 0">' + (next < 0 ? 'All 10 days done. 🎉' : 'Next: <b>' + esc(M.days[next].label) + ' · ' + esc(M.days[next].title) + '</b>') + '</p></div>' +
      '<div class="mrps"><small>Readiness score</small><b>' + S.readiness + '%</b><span>' + esc(S.band) + '</span><span class="meta">' + S.assessed + ' of ' + S.areas.length + ' areas assessed</span></div>' +
      (count || '<button type="button" class="sdbtn" onclick="sdOpen(' + M.id + ')">' + (P >= 100 ? 'Review the program' : P > 0 ? 'Continue learning' : 'Start Module 1') + '</button>') + '</div>' +
      '<h3 class="sds" style="margin-top:22px">Program plan · 7 modules + 3 practicals (10 days)</h3><div class="card" style="padding:0;overflow:auto"><table class="mrpt"><thead><tr><th>Part</th><th>Focus</th><th>Status</th></tr></thead><tbody>' + days + '</tbody></table></div>' +
      '<h3 class="sds" style="margin-top:22px">Skill scorecard</h3><div class="card"><p class="meta" style="margin:0 0 10px">Each area comes from your daily MCQ tests. The readiness score weighs the areas as in the MIRP assessment framework; 75% or more makes you placement-ready.</p>' + areas + '</div>' +
      '<div class="grid g2" style="margin-top:22px"><div class="card"><h3 style="margin-top:0">💼 Internships &amp; roles</h3><ul class="ck">' + M.roles.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>' +
      '<button type="button" class="btn o" onclick="sdTab(\'jobs\')">See internships &amp; jobs →</button></div>' +
      '<div class="card"><h3 style="margin-top:0">🤝 Assured placement</h3><ul class="ck">' + M.placement.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul></div></div>';
  }

  /* ---------- Dashboard (home): welcome, the course to continue, numbers, my courses, career readiness ---------- */
  function waits(k) { return !!(w.courseWait && w.courseWait(w.cf(k))); } // enrolled, learning not open yet
  function nextLesson(k) {
    var e = w.myE()[k] || {}, done = e.done || [], hit = null;
    try { w.mods(w.cf(k)).some(function (m) { return m.ls.some(function (l) { if (done.indexOf(l.id) < 0) { hit = m.gen ? l.t : (m.t || l.t); return true; } return false; }); }); } catch (x) { /* no lessons */ }
    return hit;
  }
  function home() {
    var ic = function (k) { return w.dashIco ? w.dashIco(k) : ''; };
    var ids = enrolled(), nm = String((w.US && w.US.name) || '').split(' ')[0] || 'there';
    var byP = ids.slice().sort(function (a, b) { var pa = pct(a), pb = pct(b); return (pa >= 100) - (pb >= 100) || waits(a) - waits(b) || pb - pa; }); // open courses before the ones that start later
    var cur = ids.indexOf(String(w.LC)) > -1 && pct(w.LC) < 100 && !waits(w.LC) ? String(w.LC) : byP[0];
    var done = ids.filter(function (k) { return pct(k) >= 100; }).length;
    var bar = function (p) { return '<div class="sdpr"><div class="sdbar"><i style="width:' + p + '%"></i></div><b>' + p + '%</b></div>'; };
    var hero;
    if (cur) {
      var c = w.cf(cur), p = pct(cur), nx = nextLesson(cur);
      hero = '<div class="sdhero"><div class="sdhx"><h2>' + esc(c.t) + '</h2><p class="sdnext">' + (waits(cur) ? 'You are enrolled' : p >= 100 ? 'Course completed · <b>review any lesson</b>' : 'Next lesson · <b>' + esc(nx || 'Start the course') + '</b>') + '</p>' + (waits(cur) ? w.courseCountdown(c) : bar(p) +
        '<button type="button" class="sdbtn" onclick="sdOpen(' + c.i + ')">' + ic('play') + (p >= 100 ? 'Review course' : p > 0 ? 'Continue learning' : 'Start learning') + '</button>') + '</div>' +
        (c.img ? '<div class="sdhimg"><img src="' + c.img + '" alt="" loading="lazy"></div>' : '<div class="sdhimg sdhe">' + c.e + '</div>') + '</div>';
    } else {
      hero = '<div class="sdhero"><div class="sdhx"><h2>Start your learning journey</h2><p class="sdnext">' + (bought() ? 'Pick a course.' : 'Choose a package that fits your skill report.') + ' After your payment is confirmed, your courses appear here with your progress.</p>' +
        buyBtn('sdbtn', ic) + '</div><div class="sdhimg sdhe">🎓</div></div>';
    }
    var kpi = [['cap', ids.length, 'Enrolled courses'], ['check', done, 'Completed courses'], ['award', done, 'Certificates earned']].map(function (x) { return '<div class="sdk"><i>' + ic(x[0]) + '</i><div><b>' + x[1] + '</b><span>' + x[2] + '</span></div></div>'; }).join('');
    var list = byP.slice(0, 4).map(function (k) {
      var c = w.cf(k), p = pct(k);
      return '<div class="sdci sdc" role="button" tabindex="0" onclick="sdOpen(' + k + ')"><div class="im">' + (c.img ? '<img src="' + c.img + '" alt="" loading="lazy">' : c.e) + '</div><div class="sdcx"><h4>' + esc(c.t) + '</h4>' + bar(p) +
        '<span class="lnk">' + (waits(k) ? '<span>Starts ' + w.courseStartDay(c, 1) + '</span>' : p >= 100 ? 'Review course' : p > 0 ? 'Continue learning' : 'Start learning') + ic('next') + '</span></div></div>';
    }).join('');
    var art = '<svg viewBox="0 0 220 150" class="sdart" aria-hidden="true"><rect x="18" y="38" width="184" height="96" rx="22" fill="#eaf0fa"/><rect x="58" y="14" width="104" height="124" rx="12" fill="#fff" stroke="#d9e3f3" stroke-width="2"/>' +
      '<circle cx="84" cy="44" r="11" fill="#8cc63f"/><path d="M70 66c2-9 26-9 28 0" fill="#8cc63f"/><rect x="104" y="36" width="44" height="6" rx="3" fill="#d3ddef"/><rect x="104" y="50" width="34" height="6" rx="3" fill="#d3ddef"/>' +
      '<rect x="72" y="82" width="76" height="6" rx="3" fill="#e1e7f1"/><rect x="72" y="96" width="62" height="6" rx="3" fill="#e1e7f1"/><rect x="72" y="110" width="70" height="6" rx="3" fill="#e1e7f1"/>' +
      '<circle cx="160" cy="118" r="20" fill="#0b3272"/><path d="m150 118 7 7 13-14" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    var side = '<aside class="sdrd"><h3>Career readiness</h3>' + art + '<p>Build a job-ready resume and get placement ready.</p>' +
      '<button type="button" class="sdbtn" onclick="sdTab(\'resume\')">' + ic('ext') + 'Resume Builder</button>' +
      '<button type="button" class="sdcrl" onclick="sdTab(\'jobs\')">' + ic('brief') + '<span>Internships &amp; Jobs</span>' + ic('next') + '</button>' +
      '<button type="button" class="sdcrl" onclick="sdTab(\'prep\')">' + ic('target') + '<span>Placement Practice</span>' + ic('next') + '</button>' +
      '<button type="button" class="sdcrl" onclick="sdTab(\'cert\')">' + ic('award') + '<span>Certification</span>' + ic('next') + '</button></aside>';
    var only = learningOnly() || !bought();
    if (only) side = '';
    return '<div class="sdwel"><small>Student dashboard</small><h1>Welcome back, ' + esc(nm) + '</h1></div><div class="sdhome' + (only ? ' solo' : '') + '"><div class="sdhm">' + (w.spHomeCard && !learningOnly() ? w.spHomeCard() : '') + hero + '<div class="sdkpi">' + kpi + '</div>' +
      (list ? '<div class="sdsh"><h3>My courses</h3>' + (ids.length > 4 ? '<button type="button" class="lk" onclick="sdTab(\'mine\')">View all ' + ids.length + ' →</button>' : '') + '</div><div class="sdmc">' + list + '</div>' : '') + '</div>' + side + '</div>';
  }
  // search box in the top bar: Explore, filtered
  w.sdFind = function (q) { SD.q = String(q || '').trim(); SD.cat = 'All'; w.sdTab('explore'); };

  /* ---------- My courses ---------- */
  function mine() {
    var ic = function (k) { return w.dashIco ? w.dashIco(k) : ''; };
    var ids = enrolled(), stu = SD.stu, gps = gPrograms(stu);
    var empty = '<div class="card sde"><div style="font-size:44px">🎓</div><h3>You haven’t enrolled in a course yet</h3><p class="meta">After your payment is confirmed, your courses appear here with your progress.</p>' + buyBtn('btn') + '</div>';
    if (!ids.length && !gps.length) return empty;
    var prog = ids.filter(function (k) { var q = pct(k); return q > 0 && q < 100; }).length, done = ids.filter(function (k) { return pct(k) >= 100; }).length;
    var head = '<div class="sdsh sdmh"><div><h3>My courses</h3><p class="meta">' + (ids.length + gps.length) + ' enrolled · ' + prog + ' in progress · ' + done + ' completed</p></div><button type="button" class="lk" onclick="sdTab(\'explore\')">Explore more →</button></div>';
    // the InGage + Google programs from the student record (Admin → Learners)
    var g = gps.map(function (t) {
      return '<div class="sdcm sdgpc"><div class="im">' + ic('globe') + gpImg(t) + '<span class="sdst en">' + 'Enrolled' + '</span></div><div class="sdcb"><small>InGage + Google program</small><h4>' + esc(t) + '</h4>' +
        '<p class="sdnl">' + (stu.batch ? 'Batch · <b>' + esc(stu.batch) + '</b>' : 'Your trainer shares the class schedule by email and WhatsApp.') + '</p>' +
        '<div class="sdcf"><span class="meta">' + (stu.code ? 'ID · ' + esc(stu.code) : 'Live classes') + '</span><span class="sdbtn sdbs" onclick="event.stopPropagation();sdTab(\'profile\')">' + ic('user') + 'Details</span></div></div></div>';
    }).join('');
    return head + '<div class="sdmine">' + g + ids.map(function (k) {
      var c = w.cf(k), p = pct(k), nx = nextLesson(k), dn = w.dnCnt(w.myE()[k], k), tot = w.nTot(k);
      var st = p >= 100 ? '<span class="sdst dn">✓ Completed</span>' : p > 0 ? '<span class="sdst ip">In progress</span>' : '<span class="sdst en">Not started</span>';
      return '<div class="sdcm sdc" onclick="sdOpen(' + k + ')" role="button" tabindex="0"><div class="im">' + (c.img ? '<img src="' + c.img + '" alt="" loading="lazy">' : '<span class="em">' + c.e + '</span>') + st + '</div>' +
        '<div class="sdcb"><small>' + esc(w.catOf ? w.catOf(c) : c.d) + '</small><h4>' + esc(c.t) + '</h4>' +
        (waits(k) ? w.courseCountdown(c) : '<p class="sdnl">' + (p >= 100 ? 'All lessons done · <b>download your certificate</b>' : 'Next · <b>' + esc(nx || 'Start the course') + '</b>') + '</p>') +
        '<div class="sdpr"><div class="sdbar"><i style="width:' + p + '%"></i></div><b>' + p + '%</b></div><div class="sdcf"><span class="meta">' + dn + ' of ' + tot + ' lessons</span>' +
        '<span class="sdbtn sdbs">' + (waits(k) ? 'Details' : ic('play') + (p >= 100 ? 'Review' : p > 0 ? 'Continue' : 'Start')) + '</span></div></div></div>';
    }).join('') + '</div>';
  }

  /* ---------- Explore ---------- */
  function explore() {
    var V = w.cxVis().filter(function (c) { return !c.hid; }), cats = ['All'].concat(V.map(w.catOf || function (c) { return c.d; }).filter(function (v, i, a) { return a.indexOf(v) == i; }));
    if (cats.indexOf(SD.cat) < 0) SD.cat = 'All';
    var q = String(SD.q || '').toLowerCase();
    var list = V.filter(function (c) { return (SD.cat == 'All' || (w.catOf ? w.catOf(c) : c.d) == SD.cat) && (!q || (String(c.t) + ' ' + c.d + ' ' + (c.s || '')).toLowerCase().indexOf(q) > -1); });
    return '<h3 class="sds">InGage + Google courses</h3><p class="meta" style="margin:-4px 0 12px">Google-certified programs with InGage training and career support.</p><div class="grid g3" id="sdgp"><p class="meta">Loading programs…</p></div>' +
      '<h3 class="sds" style="margin-top:34px">InGage courses</h3><p class="meta" style="margin:-4px 0 12px">Hands-on, project-based courses with internships and placement support.</p>' +
      '<div class="sdcat">' + cats.map(function (c) { return '<span class="chip' + (c == SD.cat ? ' on' : '') + '" onclick="sdCat(this.textContent)">' + esc(c) + '</span>'; }).join('') + '</div>' +
      (q ? '<p class="meta sdq">' + list.length + ' course' + (list.length == 1 ? '' : 's') + ' match “' + esc(SD.q) + '” · <button type="button" class="lk" onclick="sdFind(\'\')">Clear search</button></p>' : '') +
      '<div class="grid g3">' + list.map(function (c) { return w.card(c); }).join('') + '</div>';
  }
  function programs() {
    if (!w.hubPrograms) return;
    w.hubPrograms(function (P) {
      var box = $('sdgp'); if (!box) return;
      var site = /ingageedutech\.com$|^localhost$|^127\./.test(location.hostname) ? '' : 'https://www.ingageedutech.com';
      // a program card opens its details inside the dashboard (the website's program page would leave the dashboard)
      box.onclick = function (e) {
        var a = e.target.closest && e.target.closest('.gcard,.sdp');
        var i = a ? Array.prototype.indexOf.call(box.querySelectorAll('.gcard,.sdp'), a) : -1;
        if (i < 0 || !SD.P || !SD.P[i] || (e.target.closest('button') && !e.target.closest('a'))) return;
        e.preventDefault(); w.sdProg(i);
      };
      if (P.length && w.hubCards) { box.innerHTML = w.hubCards(P, 'sdp'); SD.P = P; return; }
      box.innerHTML = P.length ? P.map(function (p, i) {
        var img = w.hubImg ? w.hubImg(p.image) : p.image;
        return '<div class="card sdp">' + (img ? '<img src="' + esc(img) + '" alt="" loading="lazy" onerror="this.remove()">' : '') + '<div class="ctag"><span class="pill">' + esc(p.category || 'Google program') + '</span>' + (function () { var m = w.hubMoney ? w.hubMoney(p.price) : p.price; return m && m != '—' ? '<span class="cst en">' + esc(m) + '</span>' : ''; })() + '</div><h3>' + esc(p.title) + '</h3><p class="meta">' + esc(p.desc || '') + '</p>' +
          '<div class="sdpa">' + (p.slug ? '<a class="btn o" target="_top" href="' + site + '/courses/' + esc(p.slug) + '">View details</a>' : '') + '<button class="btn" type="button" onclick="sdReg(' + i + ')">Register →</button></div></div>';
      }).join('') : '<p class="meta">New programs are coming soon.</p>';
      SD.P = P;
    });
  }
  w.sdReg = function (i) { var p = SD.P && SD.P[i]; w.HUB_PRE = p ? p.title : ''; w.nav('register'); };
  w.sdCat = function (c) { SD.cat = c; draw(); };
  w.sdProg = function (i) { SD.tab = 'prog'; SD.pv = i; SD.play = false; draw(); w.scrollTo(0, 0); };

  /* ---------- a course or program opened from the dashboard: its details, inside the dashboard ---------- */
  var backLnk = function () { return '<button type="button" class="lk sdback" onclick="sdTab(\'explore\')">← Back to Explore</button>'; };
  function view() {
    var c = w.cf(SD.view);
    if (!c || !w.cvHtml) return explore();
    var cv = $('cv'); if (cv) cv.innerHTML = ''; // the hidden course page would repeat this page's element ids
    w.CVI = c.i;
    return backLnk() + '<div class="sdview">' + w.cvHtml(c.i) + '</div>';
  }
  function prog() {
    var p = SD.P && SD.P[SD.pv];
    if (!p) return explore();
    var ic = function (k) { return w.dashIco ? w.dashIco(k) : ''; };
    var img = w.hubImg ? w.hubImg(p.image) : p.image, m = w.hubMoney ? w.hubMoney(p.price) : p.price;
    var mine = gPrograms(SD.stu).map(lc).indexOf(lc(p.title)) > -1 || (w.hubPickCourse && gPrograms(SD.stu).some(function (t) { return w.hubPickCourse([p.title], t); }));
    var site = /ingageedutech\.com$|^localhost$|^127\./.test(location.hostname) ? '' : 'https://www.ingageedutech.com';
    return backLnk() + '<div class="card sdpv">' + (img ? '<img src="' + esc(img) + '" alt="" loading="lazy" onerror="this.remove()">' : '') +
      '<div class="sdpvb"><small>InGage + Google program' + (p.category ? ' · ' + esc(p.category) : '') + '</small><h2>' + esc(p.title) + '</h2>' +
      (p.desc ? '<p class="sub">' + esc(p.desc) + '</p>' : '') +
      '<ul class="ck"><li>Google certification track with InGage trainers</li><li>Live classes, hands-on labs and projects</li><li>Internship and placement support from your dashboard</li></ul>' +
      (m && m != '—' ? '<p class="sdpvf">' + esc(m) + '</p>' : '') +
      '<div class="sdpa">' + (mine ? '<span class="sdst en" style="position:static">✓ Enrolled</span><button class="btn" type="button" onclick="sdTab(\'mine\')">' + ic('book') + ' My Courses →</button>'
        : '<button class="btn" type="button" onclick="sdReg(' + SD.pv + ')">Register &amp; pay →</button>') +
      (p.slug ? '<a class="btn o" target="_blank" rel="noopener" href="' + site + '/courses/' + esc(p.slug) + '">Full program page ↗</a>' : '') + '</div></div></div>';
  }

  /* ---------- Career tools (reuse the "After the course" tools from index.html inside the dashboard) ---------- */
  var intro = function (t, s) { return '<div class="sdi"><h3>' + t + '</h3><p class="meta">' + s + '</p></div>'; };
  var safe = function (fn) { try { return typeof w[fn] == 'function' ? w[fn]() : ''; } catch (e) { return '<p class="meta">This section could not load. Please refresh the page.</p>'; } };
  // each career tool opens at the same course milestone as the "Career steps" page (learner-journey.js STAGE)
  function gate(tab) {
    if (!enrolled().length) return '<div class="card sde"><div style="font-size:40px">🔒</div><h3>Enroll in a course first</h3><p class="meta">Career tools open as you progress through a course.</p>' + buyBtn('btn') + '</div>';
    var ci = w.ccId(), P = pct(ci), n = w.stageNeed ? w.stageNeed(tab) : 0;
    if (P >= n) return '';
    return '<div class="card sdcr sdlock"><div class="sdcri">🔒</div><div class="sdcrb"><b>Unlocks at ' + n + '% progress</b><span class="meta">You are at <b>' + P + '%</b> in ' + esc(w.cf(ci).t) + '. Keep learning to open this step.</span><div class="prog" style="margin-top:8px"><i style="width:' + Math.round(P / n * 100) + '%"></i></div></div><button class="btn" type="button" onclick="sdOpen(' + ci + ')">Continue learning →</button></div>';
  }
  var sub = function () { if (!enrolled().length) return ''; var ci = w.ccId(); return '<p class="sdfor">Based on <b>' + esc(w.cf(ci).t) + '</b> · ' + pct(ci) + '% complete</p>'; };
  function resume() {
    return intro('Resume builder', 'Build an ATS-friendly resume from your course. The preview updates as you type; download it as a PDF.') + sub() + (gate('resume') || safe('nxResume'));
  }
  function jobs() {
    var ids = enrolled(), roles = ids.map(function (k) { var c = w.cf(k), h = w.careerAside ? w.careerAside(c, { mi: null }) : ''; return h ? '<div class="card"><b class="meta" style="display:block;margin-bottom:4px">' + esc(c.t) + '</b>' + h + '</div>' : ''; }).join('');
    return intro('Internships & jobs', 'Internships and entry-level roles your course prepares you for. Build a resume for each role you like.') + (w.ljPanel ? w.ljPanel() : '') + sub() +
      (gate('jobs') || safe('nxJobs')) + (roles ? '<h3 class="sds" style="margin-top:30px">Roles your courses prepare you for</h3><div class="grid g2">' + roles + '</div>' : '') +
      // the internship programme (only for signed-in students: the public Internships page opens this tab)
      (w.internDash ? '<div class="sdip">' + (function () { try { return w.internDash(); } catch (e) { return ''; } })() + '</div>' : '');
  }
  var APT = [['Quantitative', 'Percentages, ratios, time & work, profit & loss, averages'], ['Logical reasoning', 'Series, coding-decoding, blood relations, puzzles'], ['Verbal ability', 'Reading comprehension, sentence correction, vocabulary'], ['Data interpretation', 'Tables, bar and pie charts, caselets']];
  function prep() {
    var g = gate('prep'), body = '';
    if (!g) { try { body = w.prepHtml ? w.prepHtml(w.ccId()) : ''; } catch (e) { body = '<p class="meta">This section could not load. Please refresh the page.</p>'; } }
    return intro('Placement preparation', 'Checklist, interview questions for your course, a mock interview with a mentor and aptitude practice.') + sub() + (g || body) +
      '<div class="card" style="margin-top:20px"><h3 style="margin-top:0">🧮 Aptitude practice (20 minutes a day)</h3>' + APT.map(function (a) { return '<div class="hbkv"><b>' + a[0] + '</b><span class="meta" style="text-align:right">' + a[1] + '</span></div>'; }).join('') + '</div>';
  }
  function cert() {
    if (SD.cert && w.finOf && w.finOf(SD.cert)) {
      return '<button type="button" class="lk sdback" onclick="sdCert(0)">← All certificates</button>' + intro('Certificate – ' + esc(w.cf(SD.cert).t), 'Download it as a PDF, add it to LinkedIn or share the certificate ID.') + safe('nxCert');
    }
    var ids = enrolled();
    var list = ids.map(function (k) {
      var c = w.cf(k), p = pct(k), fin = w.finOf ? w.finOf(k) : p >= 100, left = Math.max(0, w.nTot(k) - w.dnCnt(w.myE()[k], k));
      return '<div class="card sdcr' + (fin ? ' ok' : '') + '"><div class="sdcri">' + (fin ? '🎓' : '🔒') + '</div><div class="sdcrb"><b>' + esc(c.t) + '</b><span class="meta">' + (fin ? 'Certificate ID ' + esc(w.certIdFor ? w.certIdFor(w.US.email, k) : '') : left + ' lesson' + (left == 1 ? '' : 's') + ' to go · ' + p + '% complete') + '</span>' + (fin ? '' : '<div class="prog" style="margin-top:8px"><i style="width:' + p + '%"></i></div>') + '</div>' +
        (fin ? '<button class="btn" type="button" onclick="sdCert(' + k + ')">View certificate →</button>' : '<button class="btn o" type="button" onclick="sdOpen(' + k + ')">Continue learning →</button>') + '</div>';
    }).join('');
    return intro('Certification', 'Complete every lesson of a course to unlock its professional certificate. Then earn a global certification.') +
      (list || '<div class="card sde"><div style="font-size:40px">🎓</div><h3>No certificates yet</h3><p class="meta">Enroll in a course and complete it to get your certificate.</p>' + buyBtn('btn') + '</div>') +
      '<h3 class="sds" style="margin-top:30px">Global certifications</h3><p class="meta" style="margin:-4px 0 12px">Google-certified programs with InGage training and career support.</p><div class="grid g3" id="sdgp"><p class="meta">Loading programs…</p></div>';
  }
  w.sdCert = function (k) { SD.cert = k || 0; if (k) w.LC = k; draw(); w.scrollTo(0, 0); };
  function alumni() {
    return intro('Alumni community', 'Connect with InGage graduates for referrals, project ideas and career advice. Opens when you complete a course.') + sub() + (gate('alumni') || safe('nxAlumni'));
  }
  var TABMAP = { jobs: 'jobs', cert: 'cert', resume: 'resume', alumni: 'alumni', prep: 'prep' };
  // the tools' own buttons ("Next: …", Apply, Join, Post) refresh the dashboard instead of leaving it
  function wrapTools() {
    var nv = w.nav; if (typeof nv == 'function' && !nv.__sd) { var n2 = function (h) { if (h == 'next' && location.hash == '#learn' && w.US && SD.tab != 'mine') { SD.cert = 0; return w.sdTab(TABMAP[w.NT] || 'jobs'); } return nv.apply(this, arguments); }; n2.__sd = 1; w.nav = n2; }
    var nr = w.nxRender; if (typeof nr == 'function' && !nr.__sd) { var r2 = function () { if (location.hash == '#learn' && w.US && TABMAP[SD.tab]) return draw(); return nr.apply(this, arguments); }; r2.__sd = 1; w.nxRender = r2; }
  }

  /* ---------- Profile ---------- */
  function profile() {
    var us = w.ld('sf_users', {}), u = us[w.US.email] || {}, ids = enrolled(), en = w.myE();
    // Google programs paid online: no lessons here, but an invoice
    var cl = w.CLOUD, gp = (cl && cl.user && cl.user.email === w.US.email && cl.myPays || []).map(function (p) {
      return '<div class="sdenr"><div><b>' + esc(p.courseTitle) + '</b><div class="meta">Google program · Paid ' + w.fee(p.amount) + ' · Invoice ' + esc(p.invoiceNumber) + '</div></div><button class="btn o hbsm" type="button" onclick="payRcpt(\'' + esc(p.orderNumber) + '\')">🧾 Receipt</button></div>';
    }).join('');
    var inp = function (id, lab, val, type, more) { return '<label for="' + id + '">' + lab + '</label><input id="' + id + '" type="' + (type || 'text') + '" value="' + esc(val || '') + '"' + (more ? ' ' + more : '') + '>'; };
    var ini = String(w.US.name || '?').split(' ').map(function (x) { return x[0]; }).join('').slice(0, 2).toUpperCase();
    return '<div class="two sdpro"><div class="card"><div style="display:flex;gap:14px;align-items:center;margin-bottom:8px"><div class="sdav">' + esc(ini) + '</div><div><b style="font-size:18px">' + esc(w.US.name || '') + '</b><div class="meta" id="sdcode">' + (SD.stu && SD.stu.code ? 'Student ID: ' + esc(SD.stu.code) : '') + '</div></div></div>' +
      inp('sd_n', 'Full name', w.US.name) + inp('sd_p', 'Phone', u.ph, 'tel') + inp('sd_o', 'College / organisation', u.org || w.US.org) +
      '<h3 style="font-size:18px;margin:22px 0 0">Address</h3><p class="meta" style="margin:4px 0 0">Filled in for you when you buy a course.</p>' +
      inp('sd_a', 'Address', u.addr, 'text', 'maxlength="150" placeholder="House / street / area" autocomplete="street-address"') +
      '<div class="sdad">' + w.placeBoxes('sd_s', 'sd_c', u.state, u.city) + '</div>' +
      inp('sd_z', 'PIN code', u.pin, 'text', 'inputmode="numeric" maxlength="6" placeholder="6-digit PIN code"') +
      '<br><div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn" type="button" onclick="sdSave()">Save profile</button><button class="btn o" type="button" onclick="sdPw()">Change password</button></div></div>' +
      '<div class="card"><h3 style="margin-top:0">My enrolments</h3>' + gp + (ids.length ? ids.map(function (k) {
        var c = w.cf(k), e = en[k] || {};
        return '<div class="sdenr"><div><b>' + esc(c.t) + '</b><div class="meta">' + pct(k) + '% complete' + (w.pkEnr(e) ? ' · ' + esc(e.packageName || 'Package') + ' package' : e.amt ? ' · Paid ' + w.fee(e.amt) : '') + (e.inv ? ' · Invoice ' + esc(e.inv) : '') + '</div></div>' + (e.amt ? '<button class="btn o hbsm" type="button" onclick="rcpt(null,' + k + ')">🧾 Receipt</button>' : '') + '</div>';
      }).join('') : gp ? '' : '<p class="meta">No enrolments yet.</p>' + buyBtn('btn') + '') + '</div></div>';
  }
  // Change password: a secure reset link is emailed to the account address
  w.sdPw = function () {
    var em = w.US && w.US.email; if (!em) return;
    w.sw({ icon: 'question', title: 'Change your password?', html: 'We will email a secure link to <b>' + esc(em) + '</b> to set a new password.', showCancelButton: true, confirmButtonText: 'Send link', cancelButtonText: 'Cancel', reverseButtons: true }).then(function (r) {
      if (!r.isConfirmed) return;
      if (!(w.sbOn && w.sbOn()) || !w.sbGet) return w.sw({ icon: 'info', title: 'Not available here', text: 'Password changes need the InGage server.', confirmButtonText: 'OK' });
      w.sbGet(function (c) {
        c.auth.resetPasswordForEmail(em, { redirectTo: w.setPwLink ? w.setPwLink() : location.origin + location.pathname }).then(function (x) {
          if (x && x.error) return w.sw({ icon: 'error', title: 'Link not sent', text: x.error.message, confirmButtonText: 'OK' });
          w.sw({ icon: 'success', title: 'Check your email', html: 'A link to set a new password is on its way to <b>' + esc(em) + '</b>.', confirmButtonText: 'OK' });
        });
      });
    });
  };
  w.sdSave = function () {
    var v = function (i) { return String(($(i) || {}).value || '').trim(); }, em = w.US.email;
    if (!v('sd_n')) return w.sw({ icon: 'warning', title: 'Please enter your name', confirmButtonText: 'OK' });
    if (v('sd_p') && !/^[+\d][\d\s-]{7,}$/.test(v('sd_p'))) return w.sw({ icon: 'warning', title: 'Please enter a valid phone number', confirmButtonText: 'OK' });
    if (v('sd_z') && !/^\d{6}$/.test(v('sd_z'))) return w.sw({ icon: 'warning', title: 'Please enter a 6-digit PIN code', confirmButtonText: 'OK' });
    var a = { name: v('sd_n'), phone: v('sd_p'), college: v('sd_o'), addr: v('sd_a'), city: w.placeValue('sd_c'), state: v('sd_s'), pin: v('sd_z') };
    // shown only once it is saved: p is the profile as the server saved it
    var ok = function (p) {
      if (!w.US || w.US.email !== em) return; // signed out or changed account meanwhile
      var us = w.ld('sf_users', {}), u = us[em] = us[em] || {};
      u.n = p.full_name || a.name; u.ph = p.phone || ''; u.org = p.college || ''; u.city = p.city || ''; u.addr = p.addr || ''; u.state = p.state || ''; u.pin = p.pin || ''; w.sv('sf_users', us);
      w.US.name = u.n; w.US.org = u.org; w.sv('sf_sess', w.US);
      w.sw({ toast: true, position: 'top-end', icon: 'success', title: 'Profile saved', timer: 1600, showConfirmButton: false }); draw();
    };
    if (!w.cloudSaveAccount || !(w.CFG && w.CFG.api && w.CFG.api.url)) return ok({ full_name: a.name, phone: a.phone, college: a.college, addr: a.addr, city: a.city, state: a.state, pin: a.pin }); // demo build: this browser only
    var btn = d.querySelector('[onclick="sdSave()"]'); if (btn) { btn.disabled = true; btn.textContent = 'Saving…'; }
    w.cloudSaveAccount(a).then(function (saved) {
      if (btn) { btn.disabled = false; btn.textContent = 'Save profile'; }
      if (saved) return ok(saved);
      w.sw({ icon: 'error', title: 'Profile not saved', text: 'We could not reach the server. Please check your connection and try again.', confirmButtonText: 'OK' });
    });
  };

  /* ---------- drawing ---------- */
  var orig = null;
  function snap() { return [w.LC, w.LS, w.LTAB].join('|'); }
  // a learner with no skill report yet: the pre-assessment page opens over the dashboard first (skill-plans.js)
  function draw() { try { draw0(); } finally { SD.snap = snap(); if (w.dashTopBar) w.dashTopBar(); if (w.pageKeep) w.pageKeep(); if (w.spGate && !learningOnly()) w.spGate(student(), Object.keys(w.myE ? w.myE() : {}).length); } }
  // a refresh opens the same dashboard page again (page-memory.js)
  w.dashHere = function () {
    var p = SD.tab == 'prog' && SD.P && SD.P[SD.pv];
    return { tab: SD.tab, play: SD.play, cert: SD.cert, view: SD.view, cat: SD.cat, q: SD.q, program: p ? p.title : SD.backTo, course: w.LC, lesson: w.LS, lessonTab: w.LTAB };
  };
  function goBack(o) {
    SD.tab = o.tab || 'home'; SD.play = !!o.play; SD.cert = o.cert || 0; SD.view = o.view; SD.cat = o.cat || 'All'; SD.q = o.q || '';
    if (o.course) { w.LC = o.course; w.LS = o.lesson || null; w.LTAB = o.lessonTab || 'ov'; }
    // a Google program: its details are read from the server first
    if (SD.tab != 'prog' || !w.hubPrograms) return;
    SD.backTo = o.program;
    w.hubPrograms(function (P) {
      var t = SD.backTo; SD.backTo = undefined; SD.P = P;
      if (SD.tab != 'prog' || !inDash()) return;
      SD.pv = P.map(function (p) { return p.title; }).indexOf(t);
      if (SD.pv < 0) SD.tab = 'explore';
      draw();
    });
  }
  function side() { return '<aside class="sda">' + (w.dashTop ? w.dashTop('s') : '') + bar() + '<div class="dsp"></div>' + (w.dashBottom ? w.dashBottom() : '') + '</aside>'; }
  function draw0() {
    var lw = $('lw'); if (!lw || !w.US) return;
    if (learningOnly() && GROW_CAREER.indexOf(SD.tab) > -1) SD.tab = 'home'; // a hidden section (old link or refresh) opens the dashboard
    var st = stage(); if (st != null && !allowed(SD.tab, st)) { SD.tab = allowed('home', st) ? 'home' : 'skills'; SD.play = false; } // a menu not open yet at this stage
    if (w.dashSync) w.dashSync();
    if (SD.tab == 'mine' && SD.play && enrolled().length) {
      orig();
      var m = d.createElement('div'); m.className = 'sdm';
      while (lw.firstChild) m.appendChild(lw.firstChild);
      m.insertAdjacentHTML('afterbegin', '<button type="button" class="lk sdback" onclick="sdTab(\'mine\')">← All my courses</button>');
      var g = d.createElement('div'); g.className = 'sdl'; g.innerHTML = side(); g.appendChild(m); lw.appendChild(g);
      loadStudent();
      return;
    }
    if (w.vpStopAll) w.vpStopAll();
    lw.innerHTML = '<div class="sdl">' + side() + '<div class="sdm"><div class="sdpanel">' + ({ home: home, mine: mine, explore: explore, view: view, prog: prog, resume: resume, jobs: jobs, prep: prep, cert: cert, alumni: alumni, profile: profile, mirp: mirp, skills: function () { return w.spAssess ? w.spAssess() : ''; }, score: function () { return w.spAssess ? w.spAssess(true) : ''; }, plans: function () { return w.spPlans ? w.spPlans() : ''; } }[SD.tab] || mine)() + '</div></div></div>';
    if (SD.tab == 'explore' || (SD.tab == 'cert' && !SD.cert)) programs();
    loadStudent();
  }
  // the student record: once per sign-in. Its courses are added to My Courses, then the page redraws.
  function loadStudent() {
    if (SD.stu !== undefined || SD.stuBusy || !w.hubMyStudent || !w.US) return;
    // The initial dashboard response includes the student record. Its completion redraws this page.
    var cloud = w.CLOUD;
    if (w.sbOn && w.sbOn() && w.SB && w.SB.learnerDashboard && cloud && !cloud.loaded) return;
    var em = w.US.email; SD.stuBusy = true;
    function received(s) {
      SD.stuBusy = false;
      if (!w.US || w.US.email != em) return; // signed out meanwhile
      SD.stu = s || null;
      var added = grantFromRecord(s);
      var e = $('sdcode'); if (e && s && s.code) e.textContent = 'Student ID: ' + s.code;
      if (inDash() && !SD.play && (added || gPrograms(s).length) && !(d.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(d.activeElement.tagName))) draw();
    }
    if (cloud && cloud.student !== undefined && cloud.user && cloud.user.email === em) received(cloud.student);
    else w.hubMyStudent(received);
  }
  // skill-plans.js: redraw after its data arrives (only while the dashboard shows one of its panels)
  w.sdDraw = function () { if (inDash() && w.US && !(SD.tab == 'mine' && SD.play)) draw(); };
  w.sdTab = function (t) {
    if (t == 'amb') { w.top.location.href = (/ingageedutech\.com$|^localhost$|^127\./.test(location.hostname) ? '' : 'https://www.ingageedutech.com') + '/student-ambassador'; return; } // a page of the website; it knows this login
    if (t != 'explore') SD.q = ''; SD.tab = t; SD.play = false; SD.cert = 0; draw(); w.scrollTo(0, 0); };
  w.sdOpen = function (k) { w.LC = k; w.LS = null; SD.tab = 'mine'; SD.play = true; draw(); w.scrollTo(0, 0); };
  // open a dashboard tab from anywhere (e.g. the Internships link → "Internships & Jobs")
  w.sdGo = function (t) { if (inDash()) return w.sdTab(t); SD.next = t; w.nav('learn'); };

  function css() {
    if ($('sdcss')) return; var s = d.createElement('style'); s.id = 'sdcss';
    s.textContent = '.sdad{display:grid;grid-template-columns:1fr 1fr;gap:12px}@media(max-width:560px){.sdad{grid-template-columns:1fr;gap:0}}.sdh{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:0 0 14px}.sdt{display:flex;gap:6px;flex-wrap:wrap;border-bottom:1px solid var(--ln,#e3e8ef);margin:0 0 22px}' +
      '.sdt button{border:0;background:none;padding:12px 16px;font:inherit;font-weight:700;color:#55606e;cursor:pointer;border-bottom:3px solid transparent;margin-bottom:-1px}.sdt button.on{color:var(--brt,#3d6b0e);border-bottom-color:var(--br,#7fae2e)}' +
      '.sdback{background:none;border:0;padding:0 0 14px;cursor:pointer;font:inherit;font-weight:700}.sde{text-align:center;padding:36px 20px}.sds{margin:0 0 8px}.sdcat{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 14px}' +
      '.sdp img{width:100%;border-radius:12px;aspect-ratio:16/9;object-fit:cover;display:block;margin-bottom:10px}.sdpa{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.sdtile h3{margin:8px 0 6px}' +
      '.sdav{width:54px;height:54px;border-radius:50%;background:#eaf0fa;color:#0b3272;display:grid;place-items:center;font-weight:800;font-size:20px}.sdenr{display:flex;justify-content:space-between;gap:10px;align-items:center;padding:10px 0;border-bottom:1px solid var(--ln,#eef1f5)}' +
      '.sdl{display:grid;grid-template-columns:240px minmax(0,1fr);gap:26px;align-items:start}.sda{position:sticky;top:84px;background:#fff;border:1px solid var(--ln,#e3e8ef);border-radius:16px;padding:16px 12px}.sda .sdh{flex-direction:column;align-items:flex-start;padding:0 6px 12px;border-bottom:1px solid var(--ln,#eef1f5)}.sda .sdh h2{font-size:19px}' +
      '.sda .sdt{flex-direction:column;flex-wrap:nowrap;border:0;margin:10px 0 0;gap:2px}.sda .sdt button{text-align:left;border:0;border-left:3px solid transparent;border-radius:10px;margin:0;padding:11px 12px}.sda .sdt button:hover{background:#f4f6f9}.sda .sdt button.on{background:#f1f6e8;border-left-color:var(--br,#7fae2e)}.sdt button{display:flex;align-items:center;gap:8px}.mrph{display:grid;grid-template-columns:1fr auto auto;gap:18px;align-items:center}.mrph small,.mrps small{color:#64748b;font-weight:700;text-transform:uppercase;font-size:12px}.mrph h2{margin:2px 0 6px}.mrps{display:flex;flex-direction:column;align-items:center;padding:10px 18px;border-radius:14px;background:#f1f6e8}.mrps b{font-size:30px;color:#3d6b0e}.mrpt{width:100%;border-collapse:collapse}.mrpt th,.mrpt td{text-align:left;padding:10px 14px;border-bottom:1px solid #eef2f7;vertical-align:top}.mrpt tr.ok td:first-child{color:#3d6b0e}.mrpt tr.nx{background:#fffaf0}.mrpa{display:grid;grid-template-columns:minmax(0,1fr) 220px;gap:12px;align-items:center;padding:8px 0;border-bottom:1px solid #eef2f7}.mrpa:last-child{border:0}.mrpa b{display:block}@media(max-width:720px){.mrph{grid-template-columns:1fr}.mrpa{grid-template-columns:1fr}}.sdlk{margin-left:auto;font-size:11px;font-weight:700;color:#8a6d1a;background:#fff6de;border-radius:99px;padding:1px 7px;white-space:nowrap}.sdm{min-width:0}' +
      '@media(max-width:900px){.sdl{grid-template-columns:1fr;gap:14px}.sda{position:static}.sda .sdt{flex-direction:row;flex-wrap:wrap}.sda .sdh{border:0;padding-bottom:0}}' +
      '.sdfor{margin:-6px 0 16px;font-size:14px;color:#55606e}.sdlock{border-color:#e3e8ef}.sdi{margin:0 0 18px}.sdi h3{margin:0 0 4px;font-size:22px}.sdi .meta{margin:0}.sdban{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;margin:0 0 20px;padding:16px 20px;border-radius:16px;background:#0f2340;color:#fff}.sdban b{display:block;margin-bottom:2px}.sdban .meta{color:#c9d5e5}.sdpp{padding:22px}.sdpph{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:0 0 10px}.sdpph span{font-weight:700;color:#3d6b0e}.sdck{list-style:none;margin:16px 0 0;padding:0;display:grid;gap:8px}.sdck li{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border:1px solid #e3e8ef;border-radius:12px}.sdck li.on{background:#f3f9ea;border-color:#cfe5b0}.sdck label{display:flex;gap:12px;align-items:flex-start;margin:0;cursor:pointer;text-transform:none;letter-spacing:0;font-weight:400;flex:1}.sdck input{width:18px;height:18px;margin:2px 0 0;flex:none;accent-color:#5f8f1a}.sdck b{display:block;color:#0f1f3d}.sdck small{display:block;color:#6b7686;font-size:13px;margin-top:2px}.sdck li.on b{text-decoration:line-through;text-decoration-color:#7fae2e}.sdq{margin:8px 0 0;padding-left:20px;display:grid;gap:6px;color:#1f2d44}.sdcr{display:flex;align-items:center;gap:16px;margin:0 0 12px;padding:16px 18px}.sdcr.ok{border-color:#cfe5b0;background:#fbfdf7}.sdcri{font-size:28px;width:48px;height:48px;border-radius:12px;display:grid;place-items:center;background:#f1f3f6;flex:none}.sdcr.ok .sdcri{background:#e7f6d6}.sdcrb{flex:1;min-width:0}.sdcrb b{display:block}@media(max-width:640px){.sdcr{flex-wrap:wrap}.sdcrb{flex:1 1 180px}.sdck li{flex-wrap:wrap}}.sdpro{align-items:start}.hbsm{padding:6px 10px!important;font-size:13px!important}@media(max-width:640px){.sdt button{padding:10px 10px;font-size:14px}}';
    s.textContent += '.sdwel small{display:block;font:500 15px Inter,sans-serif;color:#5b6779}.sdwel h1{font:700 32px/1.2 Inter,sans-serif;letter-spacing:-.02em;color:#0f1f3d;margin:6px 0 22px}.sdhome{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:24px;align-items:start}.sdhome.solo{grid-template-columns:minmax(0,1fr)}.sdhm{min-width:0}.sdhero{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,.8fr);gap:20px;align-items:center;padding:32px 34px;border-radius:24px;background:linear-gradient(135deg,#e4ecf9 0%,#f4f7fd 58%,#eef6e1 100%);border:1px solid #d9e3f3;overflow:hidden;min-height:260px}.sdhero h2{font:700 30px/1.2 Inter,sans-serif!important;letter-spacing:-.02em;color:#0f1f3d;margin:0 0 14px}.sdnext{font-size:16px;color:#2a3548;margin:0 0 20px}.sdnext b{font-weight:500}.sdpr{display:flex;align-items:center;gap:14px;margin:0 0 22px}.sdpr .sdbar{flex:1;max-width:400px}.sdpr b{font-weight:600!important;color:#0f1f3d;font-size:15px;min-width:40px}.sdbar{height:10px;border-radius:99px;background:#e1e8f2;overflow:hidden}.sdbar i{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,#7fae2e,#8cc63f)}.sdbtn{display:inline-flex;align-items:center;gap:10px;border:0;border-radius:12px;background:#0b3272;color:#fff;font:600 15.5px Inter,sans-serif;padding:13px 24px;cursor:pointer;box-shadow:0 8px 18px rgba(21,66,143,.22);transition:background .2s,transform .2s,box-shadow .2s}.sdbtn:hover{background:#0b3272;transform:translateY(-1px);box-shadow:0 12px 24px rgba(21,66,143,.28)}.sdbtn .dic{width:18px;height:18px}.sdbtn .dic path{fill:none}.sdhimg{justify-self:end;width:100%;max-width:330px;aspect-ratio:4/3;border-radius:20px;overflow:hidden;box-shadow:0 22px 44px rgba(15,31,61,.18);transform:rotate(-2deg);background:#fff}.sdhimg img{width:100%;height:100%;object-fit:cover;display:block}.sdhe{display:grid;place-items:center;font-size:86px;background:#fff}.sdkpi{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;margin:20px 0 30px}.sdk{display:flex;align-items:center;gap:14px;padding:16px 18px;background:#fff;border:1px solid #e3e8ef;border-radius:18px;box-shadow:0 1px 2px rgba(15,31,61,.04)}.sdk i{width:48px;height:48px;flex:none;border-radius:16px;background:#eaf0fa;color:#0b3272;display:grid;place-items:center}.sdk i .dic{width:26px;height:26px}.sdk b{display:block;font:700 30px/1 Inter,sans-serif!important;color:#0f1f3d;margin-bottom:6px}.sdk span{display:block;font-size:14px;line-height:1.3;color:#5b6779}.sdsh{display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin:0 0 14px}.sdsh h3{font:700 24px Inter,sans-serif!important;letter-spacing:-.01em;margin:0;color:#0f1f3d}.sdsh .lk{background:none;border:0;cursor:pointer;font:600 14px Inter,sans-serif;color:#0b3272}.sdmc{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:16px}.sdci{display:flex;gap:18px;align-items:center;padding:16px;background:#fff;border:1px solid #e3e8ef;border-radius:18px;cursor:pointer;transition:border-color .2s,box-shadow .2s,transform .2s}.sdci:hover{border-color:#c6d4ec;box-shadow:0 10px 24px rgba(15,31,61,.07);transform:translateY(-2px)}.sdci .im{width:128px;height:100px;flex:none;border-radius:14px;overflow:hidden;background:#eaf0fa;display:grid;place-items:center;font-size:38px}.sdci .im img{width:100%;height:100%;object-fit:cover}.sdcx{min-width:0;flex:1}.sdci h4{font:600 17px/1.3 Inter,sans-serif;color:#0f1f3d;margin:0 0 12px}.sdci .sdpr{margin:0 0 10px}.sdci .sdbar{height:8px}.sdci .lnk{display:inline-flex;align-items:center;gap:4px;color:#0b3272;font:600 14.5px Inter,sans-serif}.sdci .lnk .dic{width:16px;height:16px}.sdrd{position:sticky;top:96px;background:#fff;border:1px solid #e3e8ef;border-radius:22px;padding:26px 24px 12px;box-shadow:0 1px 2px rgba(15,31,61,.04)}.sdrd h3{font:700 24px Inter,sans-serif!important;letter-spacing:-.01em;margin:0 0 10px;color:#0f1f3d}.sdart{display:block;width:100%;max-width:240px;margin:6px auto 12px}.sdrd p{color:#3c4860;font-size:15.5px;line-height:1.55;margin:0 0 18px}.sdrd .sdbtn{width:100%;justify-content:center;margin-bottom:16px}.sdcrl{display:flex;align-items:center;gap:12px;width:100%;padding:15px 4px;background:none;border:0;border-top:1px solid #e9eef5;color:#1f2a40;font:500 15px Inter,sans-serif;text-align:left;cursor:pointer}.sdcrl:hover{color:#0b3272}.sdcrl span{flex:1}.sdcrl .dic{color:#4b5870}.sdcrl:hover .dic{color:#0b3272}.sdcrl .dic:last-child{width:16px;height:16px}.sdq{margin:-4px 0 14px}.sdq .lk{background:none;border:0;cursor:pointer;font:600 13px Inter,sans-serif;color:#0b3272;padding:0}.sdmh{align-items:flex-end}.sdmh .lk{white-space:nowrap}.sdmh .meta{margin:4px 0 0}.sdmine{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:18px}.sdcm{display:flex;flex-direction:column;background:#fff;border:1px solid #e3e8ef;border-radius:18px;overflow:hidden;cursor:pointer;transition:border-color .2s,box-shadow .2s,transform .2s}.sdcm:hover{border-color:#c6d4ec;box-shadow:0 12px 28px rgba(15,31,61,.08);transform:translateY(-2px)}.sdcm .im{position:relative;height:190px;flex:none;overflow:hidden;background:linear-gradient(135deg,#eaf0fa,#f2f8e8);display:grid;place-items:center;color:#0b3272}.sdcm .im img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}.sdcm .im .em{font-size:46px}.sdcm .im .dic{width:46px;height:46px}.sdst{position:absolute;top:12px;left:12px;padding:5px 11px;border-radius:99px;font:600 12px Inter,sans-serif;background:#fff;color:#0b3272;box-shadow:0 2px 8px rgba(15,31,61,.12)}.sdst.ip{color:#9a5b00}.sdst.dn{color:#3d6b0e}.sdcb{display:flex;flex-direction:column;flex:1;padding:16px 18px 18px}.sdcb small{font:600 12px Inter,sans-serif;letter-spacing:.04em;text-transform:uppercase;color:#7fae2e}.sdcb h4{font:600 17px/1.35 Inter,sans-serif;color:#0f1f3d;margin:6px 0 8px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:46px}.sdnl{font-size:14px;color:#5b6779;margin:0 0 14px;line-height:1.45;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:40px}.sdgpc .sdcf{margin-top:auto;padding-top:12px;border-top:1px solid #eef2f7}.sdnl b{font-weight:500;color:#2a3548}.sdcb .sdpr{margin:auto 0 12px}.sdcb .sdbar{height:8px}.sdcf{display:flex;align-items:center;justify-content:space-between;gap:10px}.sdcf .meta{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}.sdcf .sdbs{flex:none}.sdbs{padding:9px 16px;font-size:14px;box-shadow:none}.sdgpc{cursor:default}.sdgpc .im{background:linear-gradient(135deg,#0b3272,#0b3272);color:#fff}@media(max-width:1250px){.sdhome{grid-template-columns:1fr}.sdrd{position:static}}@media(max-width:720px){.sdhero{grid-template-columns:1fr;padding:24px}.sdhimg{display:none}.sdkpi{grid-template-columns:1fr}.sdwel h1{font-size:26px}.sdmc{grid-template-columns:1fr}.sdci .im{width:96px;height:80px}}';
    // course / program details inside the dashboard, and the internship programme under Internships & Jobs
    s.textContent += '.sdview>.two{align-items:start}.sdview>.two>div:last-child{position:sticky;top:16px}@media(max-width:820px){.sdview>.two>div:last-child{position:static}}' +
      '.sdpv{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);gap:24px;padding:22px;align-items:start}.sdpv>img{width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:16px;display:block}' +
      '.sdpvb small{font:600 12px Inter,sans-serif;letter-spacing:.04em;text-transform:uppercase;color:#5e9620}.sdpvb h2{font:700 26px/1.25 Inter,sans-serif;color:#0f1f3d;margin:6px 0 10px}.sdpvb .sub{margin:0 0 12px}.sdpvf{font:700 22px Inter,sans-serif;color:#0b3272;margin:6px 0 0}' +
      '@media(max-width:760px){.sdpv{grid-template-columns:1fr;padding:16px}}' +
      '.sdip{margin-top:34px;padding-top:6px;border-top:1px solid #e3e8ef}.sdip h2{font:700 22px Inter,sans-serif;color:#0f1f3d;margin:26px 0 8px}.sdip .ip-tbl{min-width:520px}';
    d.head.appendChild(s);
  }

  // a tab asked for before the dashboard opened (e.g. Internships → Internships & Jobs, also across a sign-in), 30 minutes
  function takeNext() {
    if (SD.next) return;
    try { var nt = JSON.parse(sessionStorage.getItem('sf_next_tab') || 'null'); sessionStorage.removeItem('sf_next_tab'); if (nt && Date.now() - nt.at < 18e5) SD.next = nt.t; } catch (e) { /* storage blocked */ }
  }
  function hook() {
    if (typeof w.renderLearn != 'function' || w.renderLearn.__sd) return;
    orig = w.renderLearn; wrapTools();
    var nw = function () {
      if (!w.US) return orig.apply(this, arguments);
      css();
      if (SD.em != w.US.email) { SD.em = w.US.email; SD.stu = undefined; SD.P = null; } // another account: its own record
      var entering = SD.last != '#learn';
      if (entering) takeNext();
      if (entering) { SD.tab = SD.force ? 'mine' : SD.next || 'home'; SD.play = SD.force; SD.force = false; SD.next = null; SD.last = '#learn'; }
      else if (snap() !== SD.snap) { SD.tab = 'mine'; SD.play = true; } // a course, lesson or lesson tab was picked: show it
      draw();
    };
    nw.__sd = 1; w.renderLearn = nw;
    // the page may already show My Learning (opened at /courses#learn before this file loaded): show the dashboard
    SD.last = location.hash || '';
    if (SD.last == '#learn' && w.US && $('lw')) {
      css(); takeNext();
      var back = !SD.next && w.pageBack && w.pageBack('dash');
      if (back) goBack(back); else { SD.tab = SD.next || 'home'; SD.play = false; }
      SD.next = null; draw();
    }
    // "Continue learning" / "Start learning" on a course opens its lessons directly
    var en = w.enroll;
    if (typeof en == 'function' && !en.__sd) { var e2 = function (i) { if (w.US && w.myE()[i]) { SD.force = true; SD.tab = 'mine'; SD.play = true; } return en.apply(this, arguments); }; e2.__sd = 1; w.enroll = e2; }
    var pd = w.paid;
    if (typeof pd == 'function' && !pd.__sd) { var p2 = function () { SD.force = true; SD.play = true; SD.tab = 'mine'; return pd.apply(this, arguments); }; p2.__sd = 1; w.paid = p2; }
    // A signed-in student opening a course (course cards, the header's course menu, "Continue learning", search):
    // an enrolled course opens its lessons in the dashboard; inside the dashboard any other course shows its details
    // there too, instead of the public course page.
    var sh = w.show;
    if (typeof sh == 'function' && !sh.__sd) {
      var s2 = function (i) {
        if (student() && w.cf(i)) {
          if (w.myE()[i]) {
            if (w.cl_) w.cl_();
            if (inDash()) return w.sdOpen(i);
            SD.force = true; w.LC = i; w.LS = null; return w.nav('learn');
          }
          if (inDash()) { if (w.cl_) w.cl_(); SD.tab = 'view'; SD.view = i; SD.play = false; draw(); w.scrollTo(0, 0); return; }
        }
        return sh.apply(this, arguments);
      };
      s2.__sd = 1; w.show = s2;
    }
  }

  /* ---------- one session for every tab ----------
   * Logging out in one tab (or the session ending) logs out the others too, and a page brought back with the browser's
   * Back button after a log out no longer shows the old dashboard. */
  function sessCheck() {
    var s = null; try { s = JSON.parse(localStorage.getItem('sf_sess') || 'null'); } catch (e) { return; }
    if (w.US && (!s || s.email != w.US.email) && typeof w.doLogout == 'function') {
      SD.stu = undefined; SD.em = null;
      if (s && s.email) { w.location.reload(); return; } // another account signed in elsewhere: start again as that account
      w.doLogout();
    }
  }
  w.addEventListener('storage', function (e) { if (e.key == 'sf_sess' || e.key == null) sessCheck(); });
  w.addEventListener('pageshow', function (e) { if (e.persisted) sessCheck(); });
  hook();
  w.addEventListener('load', hook);
  w.addEventListener('hashchange', function () { SD.last = location.hash || ''; });
})(window);
