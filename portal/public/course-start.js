/* ingage EduTech – a course on sale before its learning opens (field "start", yyyy-mm-dd, Admin → Courses → Edit; from
 * 00:00 India time). Learners can enroll and pay; until that day the course shows a countdown instead of its lessons.
 * The server keeps the lesson files and test questions back too (backend: services/course-start.js).
 */
(function (w) {
  'use strict';
  var d = w.document, timer = null;
  var at = function (c) { return c && c.start ? Date.parse(c.start + 'T00:00:00+05:30') || 0 : 0; };
  // milliseconds until learning opens; 0 = open
  w.courseWait = function (c) { return Math.max(0, at(c) - Date.now()); };
  // the start date as HTML; data-keep: public/lms/embed.js removes all other dates from learners' pages
  w.courseStartDay = function (c, short) {
    var t = new Date(at(c)).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: short ? 'short' : 'long', year: short ? undefined : 'numeric' });
    return '<span data-keep>' + t + '</span>';
  };
  // one line for the checkout; '' when the course is open
  w.courseStartNote = function (c) { return w.courseWait(c) ? '<div class="csn">📅 Learning starts on ' + w.courseStartDay(c) + '</div>' : ''; };

  // when lessons open, for course cards and the top of the course page; '' for a course that is not on sale yet
  w.courseOpens = function (c) {
    var wait = w.courseWait(c), S = w.COURSE_SYNC;
    // "Open now" is said only once the server's list with the start dates is here
    if (c.soon || (!wait && S && w.sbOn && w.sbOn() && !S.known[c.i])) return '';
    return '<span class="cso' + (wait ? ' wait' : '') + '">' + (wait ? '📅 Learning starts on ' + w.courseStartDay(c) : '✅ Open now · start learning today') + '</span>';
  };

  function parts(ms) {
    var s = Math.ceil(ms / 1000);
    return [[Math.floor(s / 86400), 'days'], [Math.floor(s / 3600) % 24, 'hours'], [Math.floor(s / 60) % 60, 'minutes'], [s % 60, 'seconds']]
      .map(function (x) { return '<span><b>' + (x[0] < 10 ? '0' : '') + x[0] + '</b>' + x[1] + '</span>'; }).join('');
  }
  function tick() {
    var open = false, all = d.querySelectorAll('[data-cst]');
    Array.prototype.forEach.call(all, function (el) {
      var left = +el.getAttribute('data-cst') - Date.now();
      if (left > 0) el.innerHTML = parts(left); else { open = true; el.removeAttribute('data-cst'); el.textContent = 'Open now'; }
    });
    if (open && w.location.hash == '#learn') return w.location.reload(); // the lessons come from the server now
    if (!all.length) { w.clearInterval(timer); timer = null; }
  }
  // the countdown; '' when the course is open
  w.courseCountdown = function (c) {
    var ms = w.courseWait(c); if (!ms) return '';
    if (!timer) timer = w.setInterval(tick, 1000);
    return '<div class="csbox"><small>Learning starts on ' + w.courseStartDay(c) + '</small><div class="cst" role="timer" data-cst="' + at(c) + '">' + parts(ms) + '</div></div>';
  };
  // the page of an enrolled course that is not open yet
  w.courseWaitPage = function (c) {
    return '<div class="card cswait"><div class="cswe">' + c.e + '</div><h2>' + w.esc(c.t) + '</h2><p class="sub">You are enrolled. Your lessons and tests open here on ' + w.courseStartDay(c) + '.</p>' + w.courseCountdown(c) + '</div>';
  };

  var s = d.createElement('style');
  s.textContent = '.cso{display:inline-block;max-width:100%;padding:6px 12px;border-radius:10px;background:#e9f6e4;color:#2c6416;font-size:13px;font-weight:600;line-height:1.4}.cso.wait{background:#eef4fd;color:#0b3272}.lxc .cso{align-self:flex-start;margin:0 0 12px}.cvso{margin:0 0 18px}.csn{margin:6px 0 0;font-size:13.5px;font-weight:600;color:#0b3272}.csbox{margin:14px 0}.csbox small,.sdcb .csbox small{display:block;margin:0 0 8px;font-size:14px;font-weight:600;color:#0b3272;text-transform:none;letter-spacing:0}.cst{display:flex;gap:8px;max-width:340px}' +
    '.cst span{flex:1;min-width:0;padding:10px 2px;border-radius:12px;background:#0b3272;color:#d7e2f3;text-align:center;font-size:12px}.cst b{display:block;font-size:24px;line-height:1.2;color:#fff;font-variant-numeric:tabular-nums}' +
    '.cswait{text-align:center;padding:40px 20px}.cswait .cswe{font-size:48px}.cswait .sub{margin-left:auto;margin-right:auto}.cswait .cst{margin:0 auto}';
  d.head.appendChild(s);
})(window);
