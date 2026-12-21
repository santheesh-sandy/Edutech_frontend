/* ingage EduTech – Manufacturing Industry Readiness Program, MIRP (course 27): the program itself
 * (the skill scorecard and Admin → MIRP).
 * Its lessons and tests are in mirp-course.js, which a backend build leaves out (course content then comes from MongoDB);
 * this file is always in the page. Loaded before mirp-course.js and the main script.
 */
(function (w) {
  'use strict';
  var ID = 27;
  // assessment framework: [key, area, weightage %]
  var AREAS = [
    ['maths', 'Applied Mathematics', 15], ['physics', 'Applied Physics', 12], ['chem', 'Applied Chemistry', 8],
    ['logic', 'Logical and Analytical Thinking', 10], ['english', 'English and Workplace Communication', 10],
    ['mfg', 'Manufacturing Practical Skills', 25], ['quality', 'Quality and Safety', 10], ['work', 'Workplace and Interview Readiness', 10]];
  // the 10 days: [title, hours, mode, assessment area] (sessions and tests: mirp-course.js / Admin → Courses)
  var DAYS = [
    ['Applied Mathematics for the shop floor', 8, 'Live online / classroom', 'maths'],
    ['Applied Physics for machines and processes', 8, 'Live online / classroom', 'physics'],
    ['Applied Chemistry: materials, lubricants and cleanliness', 8, 'Live online / classroom', 'chem'],
    ['Logical and analytical thinking for problem-solving', 8, 'Live online / classroom', 'logic'],
    ['English and workplace communication', 8, 'Live online / classroom', 'english'],
    ['Quality, safety and shop-floor practices', 8, 'Live online / classroom', 'quality'],
    ['Workplace and interview readiness', 8, 'Live online / classroom', 'work'],
    ['Measurement, inspection and engineering drawings', 8, 'On-site practical', 'mfg'],
    ['Manufacturing processes, assembly and torque discipline', 8, 'On-site practical', 'mfg'],
    ['Fuel injection system orientation, quality control and evaluation', 8, 'On-site practical', 'mfg']];
  /* ---------- MIRP skill scorecard ----------
   * area % = average of the MCQ test scores of the days in that area (best score kept by the portal);
   * readiness = Σ area % × weightage. Areas with no test taken yet count as 0 and are shown as "not assessed". */
  var bandOf = function (p) { return p >= 75 ? 'Ready for placement' : p >= 60 ? 'Nearly ready' : p >= 40 ? 'Developing' : 'Getting started'; };
  w.MIRP = {
    id: ID, areas: AREAS, hours: 80, // Days 1–7: Module 1–7; Days 8–10 (on the shop floor): Practical 1–3
    days: DAYS.map(function (d, i) { var pr = /On-site/.test(d[2]); return { day: i + 1, title: d[0], hours: d[1], mode: d[2], area: d[3], practical: pr, label: pr ? 'Practical ' + (i - 6) : 'Module ' + (i + 1) }; }),
    // questions in each day's test (the course content may change it; 5 by default)
    perTest: 5,
    // the scorecard from a learner's test results ({ quizId: { s: score } }, as in lmsData.lq)
    score: function (lq) {
      lq = lq || {};
      var by = {};
      DAYS.forEach(function (d, i) {
        var id = 'c' + ID + '_m' + (i + 1) + 'q', r = lq[id], n = (w.QSET && w.QSET[id] && w.QSET[id].length) || w.MIRP.perTest;
        (by[d[3]] = by[d[3]] || []).push(r && r.s != null ? Math.max(0, Math.min(100, Math.round(+r.s / n * 100))) : null);
      });
      var total = 0, done = 0;
      var rows = AREAS.map(function (a) {
        var got = (by[a[0]] || []).filter(function (x) { return x != null; }), pct = got.length ? Math.round(got.reduce(function (s, x) { return s + x; }, 0) / got.length) : null;
        if (pct != null) { total += pct * a[2] / 100; done++; }
        return { key: a[0], area: a[1], weight: a[2], percent: pct };
      });
      total = Math.round(total);
      return { areas: rows, readiness: total, assessed: done, band: bandOf(total), ready: done == AREAS.length && total >= 75 };
    },
    // program details shared by the dashboard page and the Admin report
    benefits: ['80 hours in 10 days: 56 hours of engineering and workplace foundation, 24 hours of practical exposure',
      'Hybrid: live online or classroom sessions, then hands-on days on a manufacturing shop floor',
      'A skill scorecard across 8 competency areas, shared with hiring partners',
      'Internship and job opportunities in manufacturing, with assured placement support'],
    placement: ['Every candidate gets a readiness record: eligibility and academic details, test results, practical evaluation and interview readiness.',
      'Candidates who finish all 10 days and reach a readiness score of 75% or more are put forward to our manufacturing hiring partners for interviews.',
      'Candidates below 75% get a re-assessment after guided practice on their weak areas.',
      'Placement support continues until the candidate is placed: interview scheduling, feedback and preparation for the next interview.'],
    roles: ['Production Trainee', 'Quality Inspector (Trainee)', 'Assembly Technician', 'Machine Operator (CNC trainee)', 'Maintenance Technician (Trainee)'],
  };

  /* ---------- Admin → Learning → MIRP: every enrolled learner with progress and the skill scorecard ----------
   * (the program's days, sessions and tests are edited in Admin → Courses, course 27) */
  function rows(D) {
    var M = w.MIRP;
    return Object.keys(D.en || {}).filter(function (e) { return D.en[e] && D.en[e][ID]; }).map(function (e) {
      var u = (D.us || {})[e] || {}, S = M.score(((D.lm || {})[e] || {}).lq), en = D.en[e][ID], tot = w.nTot ? w.nTot(ID) : 0;
      var p = tot && w.dnCnt ? Math.min(100, Math.round(w.dnCnt(en, ID) / tot * 100)) : 0;
      return { n: u.n || e.split('@')[0], e: e, p: p, S: S, date: en.date || '' };
    }).sort(function (a, b) { return b.S.readiness - a.S.readiness || b.p - a.p; });
  }
  w.adMirp = function (D) {
    var M = w.MIRP, esc = w.esc, R = rows(D), ready = R.filter(function (r) { return r.S.ready; }).length;
    var th = M.areas.map(function (a) { return '<th title="' + esc(a[1]) + '">' + esc(a[1].split(' ')[a[1].indexOf('Applied') == 0 ? 1 : 0]) + ' <small>' + a[2] + '%</small></th>'; }).join('');
    var body = R.map(function (r) {
      return '<tr><td><b>' + esc(r.n) + '</b><div class="meta">' + esc(r.e) + '</div></td><td>' + r.p + '%</td>' + r.S.areas.map(function (a) { return '<td>' + (a.percent == null ? '—' : a.percent + '%') + '</td>'; }).join('') +
        '<td><b>' + r.S.readiness + '%</b><div class="meta">' + esc(r.S.band) + '</div></td></tr>';
    }).join('');
    return '<div class="card"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:center"><div><h3 style="margin:0">🏭 Manufacturing Industry Readiness Program</h3>' +
      '<p class="meta" style="margin:4px 0 0">' + R.length + ' enrolled · ' + ready + ' placement-ready (all 8 areas assessed, 75% or more) · days, sessions and tests are edited in Courses → course ' + ID + '.</p></div>' +
      '<button class="btn o" type="button" onclick="adMirpCsv()">⬇ Download CSV</button></div>' +
      (R.length ? '<div style="overflow:auto;margin-top:14px"><table class="mrpadm" style="width:100%;border-collapse:collapse;font-size:13.5px"><thead><tr><th align="left">Learner</th><th>Progress</th>' + th + '<th>Readiness</th></tr></thead><tbody>' + body + '</tbody></table></div>'
        : '<p class="meta" style="margin:14px 0 0">No learner is enrolled in MIRP yet.</p>') + '</div>' + (w.adMirpLeads ? w.adMirpLeads() : '');
  };
  // email (lower case) → { p: progress %, S: scorecard } of every learner enrolled in MIRP (Admin → Learners)
  w.adMirpMap = function (D) { var m = {}; rows(D || w.adData()).forEach(function (r) { m[String(r.e).toLowerCase()] = r; }); return m; };
  w.adMirpCsv = function () {
    var M = w.MIRP, R = rows(w.adData());
    w.csvDl('mirp-scorecards.csv', [['Learner', 'Email', 'Progress %'].concat(M.areas.map(function (a) { return a[1] + ' (' + a[2] + '%)'; }), ['Readiness %', 'Band'])].concat(R.map(function (r) {
      return [r.n, r.e, r.p].concat(r.S.areas.map(function (a) { return a.percent == null ? '' : a.percent; }), [r.S.readiness, r.S.band]);
    })));
  };
})(window);
