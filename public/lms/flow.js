/* InGage EduTech – student and admin flow on the learning portal (loaded after embed.js, see scripts/sync-lms.mjs).
 *
 * Student
 *   Sign in → no courses yet: choose a course, confirm enrollment and pay → a confirmed payment unlocks the Student
 *   Dashboard. Already enrolled: Student Dashboard → Explore → pick another course → pay inside the dashboard.
 *   Every course payment that is not confirmed yet is listed on the dashboard (Dashboard, My Courses, Explore):
 *     Pending (QR payment under verification) → "Check status"   Failed (online payment failed / QR rejected) → "Retry payment"
 *   Courses already owned stay available while a new payment is pending or failed.
 *
 * Admin
 *   Admin Dashboard opens on Overview. The left menu has two groups:
 *     Admin Dashboard        Overview, Courses, Learners, Payments, QR payments, Doubts, Practical tasks, Jobs &
 *                            internships, Applications, Hackathons, Certificates, MCQ results
 *     LMS · Google Courses   Registrations, College registrations, Students, Users, Batches, Career Readiness
 *   Overview links to every page of both groups.
 */
(function (w) {
  'use strict';
  var d = w.document, $ = function (i) { return d.getElementById(i); };
  var FK = 'sf_payfail'; // { email: { courseId: { m: message, ts } } } – failed online payments, this browser only

  function esc(v) { return w.esc ? w.esc(v) : String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function me() { return w.US && w.US.email; }
  function load(k) { try { return (w.ld && w.ld(k, {})) || {}; } catch (e) { return {}; } }
  function save(k, v) { try { if (w.sv) w.sv(k, v); } catch (e) { /* storage blocked */ } }
  function course(ci) { try { return w.cf ? w.cf(ci) : null; } catch (e) { return null; } }
  function owned(ci) { try { return !!(w.myE && w.myE()[ci]); } catch (e) { return false; } }
  function ico(n) { return w.dashIco ? w.dashIco(n) : ''; }
  function toast(icon, title) { if (w.sw) w.sw({ toast: true, position: 'top-end', icon: icon, title: title, timer: 2200, showConfirmButton: false }); }

  /* ---------- styles ---------- */
  var st = d.createElement('style');
  st.textContent =
    '.pfs{margin:0 0 20px;padding:18px 20px;border:1px solid #e3e8ef;border-radius:16px;background:#fff}' +
    '.pfs-h{display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap;margin:0 0 6px}.pfs-h b{font-size:16px}' +
    '.pfs-n{font-size:13px;color:#55606e;margin:0 0 8px}' +
    '.pfs-r{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;padding:12px 0;border-top:1px solid #eef1f5}' +
    '.pfs-t{min-width:0;flex:1}.pfs-t b{display:block;font-size:15px}.pfs-t span{font-size:13px;color:#55606e}' +
    '.pfs-b{display:inline-block;padding:2px 10px;border-radius:999px;font-size:12px;font-weight:700;margin-right:8px}' +
    '.pfs-b.pend{background:#fff4d6;color:#8a5a00}.pfs-b.fail{background:#fde3e3;color:#a12626}' +
    '.pfs .btn{padding:8px 14px!important;font-size:13px!important}' +
    '.aov{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:18px;margin:0 0 22px}' +
    '.aov .card{padding:18px 20px}.aov h3{margin:0 0 4px;font-size:17px;display:flex;align-items:center;gap:8px}.aov p{margin:0 0 12px;font-size:13px;color:#55606e}' +
    '.aov-l{display:flex;flex-wrap:wrap;gap:8px}.aov-l button{border:1px solid #dfe6ee;background:#f8fafc;border-radius:999px;padding:7px 13px;font:600 13px Inter,system-ui,sans-serif;color:#0f1f3d;cursor:pointer}' +
    '.aov-l button:hover{border-color:#8dc63f;background:#f1f6e8}';
  (d.head || d.documentElement).appendChild(st);

  /* ================= Student: course payment status ================= */

  // failed online payments (Razorpay or its test checkout) are remembered so the dashboard can offer "Retry payment"
  function hookCheckout() {
    var rc = w.rzpCheckout;
    if (typeof rc != 'function' || rc.__pf) return;
    var n = function (o, cb) {
      var ci = w.CK, e = me();
      return rc.call(this, o, function (err, r) {
        if (e && ci != null) {
          var a = load(FK); a[e] = a[e] || {};
          if (err && err != 'cancelled') a[e][ci] = { m: String(err).slice(0, 200), ts: Date.now() };
          else if (!err) delete a[e][ci];
          save(FK, a);
        }
        return cb.apply(this, arguments);
      });
    };
    n.__pf = 1; w.rzpCheckout = n;
  }

  function statusList() {
    var e = me(); if (!e) return [];
    var out = [], q = load('sf_qrp')[e] || {}, f = load(FK)[e] || {};
    Object.keys(q).forEach(function (ci) {
      var r = q[ci], c = course(ci); if (!c || owned(ci)) return;
      if (r.st == 'pend') out.push({ ci: ci, st: 'pend', t: c.t, info: 'UPI (QR) · UTR ' + r.utr + ' · under verification' });
      else if (r.st == 'rej') out.push({ ci: ci, st: 'fail', t: c.t, info: 'UPI (QR) payment not confirmed' + (r.note ? ' · ' + r.note : '') });
    });
    Object.keys(f).forEach(function (ci) {
      var c = course(ci); if (!c || owned(ci) || out.some(function (o) { return o.ci == ci; })) return;
      out.push({ ci: ci, st: 'fail', t: c.t, info: 'Online payment failed' + (f[ci].m ? ' · ' + f[ci].m : '') + ' · no money was taken' });
    });
    return out;
  }

  function panel() {
    var L = statusList(); if (!L.length) return '';
    return '<div class="pfs" id="pfs"><div class="pfs-h"><b>Course payments</b></div>' +
      '<p class="pfs-n">Your existing courses stay available while a new payment is pending or failed.</p>' +
      L.map(function (x) {
        var btn = x.st == 'pend'
          ? '<button type="button" class="btn o" onclick="pfCheck()">Check status</button>'
          : '<button type="button" class="btn" onclick="pfRetry(' + JSON.stringify(String(x.ci)).replace(/"/g, '&quot;') + ')">Retry payment →</button>';
        return '<div class="pfs-r"><div class="pfs-t"><b>' + esc(x.t) + '</b><span><span class="pfs-b ' + x.st + '">' + (x.st == 'pend' ? 'Pending' : 'Failed') + '</span>' + esc(x.info) + '</span></div>' + btn + '</div>';
      }).join('') + '</div>';
  }

  // put the panel at the top of Dashboard, My Courses and Explore (not inside an open course)
  function inject() {
    if ((w.location.hash || '') != '#learn' || !w.US || w.US.role == 'a') return;
    var lw = $('lw'), p = lw && lw.querySelector('.sdpanel'); if (!p) return;
    var on = lw.querySelector('.sdt button.on'), tab = on ? (/sdTab\('(\w+)'\)/.exec(on.getAttribute('onclick') || '') || [])[1] : '';
    var old = $('pfs'); if (old) old.remove();
    if (tab == 'profile') { var pb = $('pfpb'); if (pb) pb.remove(); profileButtons(); return; }
    if (['home', 'mine', 'explore'].indexOf(tab) < 0) return;
    var h = panel(); if (h) p.insertAdjacentHTML('afterbegin', h);
  }

  w.pfRetry = function (ci) {
    var a = load(FK), e = me();
    if (e && a[e]) { delete a[e][ci]; save(FK, a); }
    if (typeof w.enroll == 'function') w.enroll(isNaN(+ci) ? ci : +ci); // checkout opens over the dashboard
  };

  w.pfCheck = function () {
    var e = me(), before = statusList().filter(function (x) { return x.st == 'pend'; }).length;
    var after = function () {
      if (w.renderLearn && (w.location.hash || '') == '#learn') w.renderLearn();
      inject();
      var now = statusList().filter(function (x) { return x.st == 'pend'; }).length;
      if (now < before) toast('success', 'Payment confirmed – your course is in My Courses');
      else toast('info', 'Still under verification. We will open the course as soon as it is confirmed.');
    };
    var C = w.CLOUD || {};
    if (e && w.qrPull && w.sbGet && C.uid) {
      try { w.sbGet(function (c) { if (c) w.qrPull(c, C.uid, e); setTimeout(after, 1500); }); return; } catch (x) { /* offline */ }
    }
    after();
  };

  function watchDashboard() {
    var lw = $('lw'); if (!lw || lw.__pf) return;
    lw.__pf = 1;
    try { new w.MutationObserver(function () { if (!$('pfs') || !lw.contains($('pfs'))) inject(); }).observe(lw, { childList: true }); } catch (e) { /* no observer */ }
    inject();
  }

  /* ================= Admin: two groups and an Overview that links them ================= */

  var GROUPS = { learn: 'ADMIN DASHBOARD', hub: 'LMS · GOOGLE COURSES' };

  function chipsOf(g) {
    return Array.prototype.map.call(d.querySelectorAll('.ads .adgp[data-g="' + g + '"] .chip'), function (c) {
      var k = (/AT='(\w+)'/.exec(c.getAttribute('onclick') || '') || [])[1];
      return { k: k, label: String(c.textContent || '').trim() };
    }).filter(function (x) { return x.k && x.k != 'ov'; });
  }

  /* ---------- Overview: welcome, KPI cards, analytics, course distribution, recent enrollments & activities ---------- */
  var OV = { r: 30, m: 'enr' }, DAY = 864e5;
  var CAT = ['#257de0', '#f47230', '#00b894', '#f2a600'], OTHER = '#b8c0cc'; // validated categorical order + neutral "Others"
  st.textContent +=
    '.aov-on>.grid{display:none!important}' + // the old number grid: replaced by the KPI cards
    '.ovh{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap;margin:0 0 20px}.ovh h2{margin:0;font:800 30px/1.2 Inter,system-ui,sans-serif;color:#0f1f3d;letter-spacing:-.02em}.ovh p{margin:4px 0 0;color:#55606e;font-size:15px}' +
    '.ovr{display:inline-flex;background:#eef2f7;border-radius:999px;padding:3px}.ovr button{border:0;background:none;border-radius:999px;padding:7px 14px;font:600 13px Inter,system-ui,sans-serif;color:#3d4a5c;cursor:pointer}.ovr button.on{background:#15428f;color:#fff}' +
    '.ovk{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:18px;margin:0 0 20px}@media(max-width:1100px){.ovk{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:560px){.ovk{grid-template-columns:1fr}}' +
    '.ovc{position:relative;overflow:hidden;background:#fff;border:1px solid #e6ebf2;border-radius:18px;padding:18px 18px 46px;box-shadow:0 6px 20px -14px rgba(15,31,61,.25);cursor:pointer;transition:transform .2s,box-shadow .2s}.ovc:hover{transform:translateY(-2px);box-shadow:0 12px 26px -14px rgba(15,31,61,.3)}' +
    '.ovc .ovi{width:52px;height:52px;border-radius:14px;display:grid;place-items:center;color:#fff;font:800 24px Inter,sans-serif;flex:none}.ovc .ovi .dic{width:26px;height:26px}' +
    '.ovc .ovt{display:flex;gap:14px;align-items:center}.ovc b{display:block;font:800 26px/1.1 Inter,sans-serif;color:#0f1f3d}.ovc span.l{font-size:14px;color:#3d4a5c}' +
    '.ovc .ovd{position:absolute;top:16px;right:16px;font:700 13px Inter,sans-serif;color:#1f7a35}.ovc .ovd.dn{color:#b42318}.ovc .ovd.nu{color:#6b7686;font-weight:600}' +
    '.ovc svg.wv{position:absolute;left:0;right:0;bottom:0;width:100%;height:46px}' +
    '.ovg{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(0,1fr);gap:18px;margin:0 0 20px}@media(max-width:1200px){.ovg{grid-template-columns:1fr}}' +
    '.ovp{background:#fff;border:1px solid #e6ebf2;border-radius:18px;padding:18px 20px;min-width:0}.ovp .ovph{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 10px}.ovp h3{margin:0;font:700 18px Inter,sans-serif;color:#0f1f3d;display:flex;align-items:center;gap:8px}.ovp h3 .dic{width:20px;height:20px;color:#15428f}' +
    '.ovp .va{font:600 14px Inter,sans-serif;color:#15428f;cursor:pointer;background:none;border:0}' +
    '.ovch{position:relative}.ovch svg{display:block;width:100%;height:auto}.ovch text{font:12px Inter,system-ui,sans-serif;fill:#6b7686}' +
    '.ovtip{position:absolute;pointer-events:none;background:#fff;border:1px solid #e3e8ef;border-radius:10px;padding:6px 10px;font:600 13px Inter,sans-serif;color:#0f1f3d;box-shadow:0 8px 20px -10px rgba(15,31,61,.35);white-space:nowrap;transform:translate(-50%,-110%);display:none}.ovtip small{display:block;font-weight:500;color:#6b7686}' +
    '.ovdn{display:flex;align-items:center;gap:22px;flex-wrap:wrap}.ovdn svg{width:190px;height:190px;flex:none}.ovdl{flex:1;min-width:170px;display:grid;gap:10px}.ovdl div{display:flex;align-items:center;gap:10px;font-size:14px;color:#0f1f3d}.ovdl i{width:12px;height:12px;border-radius:3px;flex:none}.ovdl span{flex:1}.ovdl b{font-weight:600;color:#3d4a5c}' +
    '.ovtb{width:100%;border-collapse:collapse}.ovtb th{text-align:left;font:600 13px Inter,sans-serif;color:#55606e;background:#f6f8fb;padding:10px 12px}.ovtb td{padding:11px 12px;border-top:1px solid #eef1f5;font-size:14px;color:#0f1f3d}' +
    '.ovav{display:inline-grid;place-items:center;width:28px;height:28px;border-radius:50%;font:700 12px Inter,sans-serif;margin-right:10px;vertical-align:middle}' +
    '.ovst{display:inline-block;padding:3px 10px;border-radius:999px;font:600 12px Inter,sans-serif}.ovst.a{background:#e6f6ec;color:#1f7a35}.ovst.c{background:#e8f0fe;color:#1a56c4}' +
    '.ovac{display:grid;gap:0}.ovac div{display:grid;grid-template-columns:14px 1fr auto;gap:12px;padding:10px 0;position:relative}.ovac div:not(:last-child)::after{content:"";position:absolute;left:6px;top:28px;bottom:-8px;width:2px;background:#e6ebf2}' +
    '.ovac i{width:12px;height:12px;border-radius:50%;margin-top:4px;border:2px solid #fff;box-shadow:0 0 0 1px #d5dce6}.ovac b{font-size:14px;color:#0f1f3d}.ovac small{display:block;color:#55606e;font-size:13px}.ovac em{font-style:normal;font-size:12px;color:#6b7686;white-space:nowrap}' +
    '.ovemp{padding:28px 10px;text-align:center;color:#6b7686;font-size:14px}' +
    // admin sidebar: dark navy like the reference design
    'body.adm-on .ads{background:linear-gradient(180deg,#0f3370,#0a192f)!important;border:0!important;color:#c9d4ea}' +
    'body.adm-on .ads .dsb1,body.adm-on .ads .dsb2{color:#fff!important}body.adm-on .ads .dsb1{color:#8dc63f!important}body.adm-on .ads .dsb small,body.adm-on .ads .dsu small{color:#9fb0cf!important}' +
    'body.adm-on .ads .dsu{background:rgba(255,255,255,.07)!important;border-color:rgba(255,255,255,.08)!important}body.adm-on .ads .dsu b{color:#fff!important}' +
    'body.adm-on .ads .adg{color:#9fb0cf!important;background:none!important}body.adm-on .ads .adg:hover{background:rgba(255,255,255,.06)!important}body.adm-on .ads .adgn{background:rgba(255,255,255,.12)!important;color:#dbe4f5!important}' +
    'body.adm-on .ads .adgb{border-left-color:rgba(255,255,255,.12)!important}' +
    'body.adm-on .ads .chip{background:transparent!important;color:#dbe4f5!important;border-color:transparent!important}body.adm-on .ads .chip:hover{background:rgba(255,255,255,.08)!important}' +
    'body.adm-on .ads .chip.on{background:#15428f!important;color:#fff!important;box-shadow:0 8px 18px -8px rgba(21,66,143,.6)}' +
    'body.adm-on .ads .dso{background:#15428f!important;color:#fff!important;border-color:rgba(255,255,255,.14)!important;box-shadow:0 -14px 18px -6px #0a192f!important}';

  function pTime(x) {
    if (x && x.ts) return +x.ts;
    var m = /(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(String((x && x.date) || ''));
    return m ? new Date(+m[3], +m[2] - 1, +m[1]).getTime() : 0;
  }
  function inr(n) { return '₹' + Math.round(+n || 0).toLocaleString('en-IN'); }
  function ago(t) {
    if (!t) return '';
    var s = (Date.now() - t) / 1000;
    if (s < 3600) return Math.max(1, Math.round(s / 60)) + ' min ago';
    if (s < 86400) return Math.round(s / 3600) + ' hours ago';
    if (s < 86400 * 7) return Math.round(s / 86400) + ' days ago';
    return new Date(t).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  }
  function nice(v) { if (v <= 4) return 4; var p = Math.pow(10, Math.floor(Math.log10(v))), n = v / p; return (n <= 2 ? 2 : n <= 5 ? 5 : 10) * p; }

  function ovData() {
    var D = w.adData(), now = Date.now(), R = OV.r * DAY;
    var pays = D.pays.map(function (p) { return { e: p.e, n: p.n, ci: p.ci, amt: +p.x.amt || 0, t: pTime(p.x), inv: p.x.inv, fin: D.fin.indexOf(p) > -1 }; });
    var inR = function (p, a, b) { return p.t && p.t > now - a && p.t <= now - b; };
    var cur = pays.filter(function (p) { return inR(p, R, 0); }), prev = pays.filter(function (p) { return inR(p, 2 * R, R); });
    var sum = function (L) { return L.reduce(function (a, p) { return a + p.amt; }, 0); };
    var cats = {};
    pays.forEach(function (p) { var c = course(p.ci), k = (c && (w.catOf ? w.catOf(c) : c.d)) || 'Other'; cats[k] = (cats[k] || 0) + 1; });
    return { D: D, pays: pays, cur: cur, prev: prev, sum: sum, cats: cats };
  }
  function trend(a, b) {
    if (!b) return a ? '<span class="ovd nu">New</span>' : '<span class="ovd nu">—</span>';
    var p = Math.round((a - b) / b * 100);
    return '<span class="ovd' + (p < 0 ? ' dn' : '') + '" title="vs previous ' + OV.r + ' days">' + (p < 0 ? '↓ ' : '↑ ') + Math.abs(p) + '%</span>';
  }
  function wave(col) {
    return '<svg class="wv" viewBox="0 0 300 46" preserveAspectRatio="none" aria-hidden="true"><path d="M0 30 C40 14 70 40 110 26 S180 8 220 24 S280 36 300 18 V46 H0Z" fill="' + col + '" opacity=".14"/><path d="M0 38 C50 26 90 44 140 32 S230 22 300 34 V46 H0Z" fill="' + col + '" opacity=".1"/></svg>';
  }
  function kpis(O) {
    var D = O.D, cards = [
      ['#2f7cf6', ico('users') || '👥', Object.keys(D.us).length, 'Total Students', '<span class="ovd nu">All time</span>', 'ln'],
      ['#16a34a', ico('cap') || ico('book') || '🎓', D.pays.length, 'Total Enrollments', trend(O.cur.length, O.prev.length), 'pay'],
      ['#7c3aed', '₹', inr(D.rev), 'Total Revenue (Incl. GST)', trend(O.sum(O.cur), O.sum(O.prev)), 'pay'],
      ['#f97316', ico('award') || '🏅', D.fin.length, 'Certificates Earned', '<span class="ovd nu">All time</span>', 'cert']];
    return '<div class="ovk">' + cards.map(function (c) {
      return '<div class="ovc" role="button" tabindex="0" onclick="AT=\'' + c[5] + '\';adRender();scrollTo(0,0)"><div class="ovt"><span class="ovi" style="background:' + c[0] + '">' + c[1] + '</span><div><b>' + c[2] + '</b><span class="l">' + c[3] + '</span></div></div>' + c[4] + wave(c[0]) + '</div>';
    }).join('') + '</div>';
  }
  // one series at a time (Enrollments or Revenue): two measures of different scale never share an axis
  function series(O) {
    var n = OV.r == 90 ? 13 : OV.r, step = OV.r == 90 ? 7 * DAY : DAY, end = new Date(); end.setHours(23, 59, 59, 999);
    var B = []; for (var i = n - 1; i >= 0; i--) B.push({ a: end.getTime() - (i + 1) * step, b: end.getTime() - i * step, v: 0 });
    O.pays.forEach(function (p) { B.forEach(function (k) { if (p.t > k.a && p.t <= k.b) k.v += OV.m == 'rev' ? p.amt : 1; }); });
    return B;
  }
  function chart(O, W0) {
    var B = series(O), W = Math.max(320, Math.round(W0 || 640)), H = 240, L = 46, Rr = 12, T = 14, Bt = 28, pw = W - L - Rr, ph = H - T - Bt;
    var max = nice(Math.max.apply(null, B.map(function (k) { return k.v; }).concat([1])));
    var x = function (i) { return L + (B.length < 2 ? pw / 2 : i * pw / (B.length - 1)); }, y = function (v) { return T + ph - v / max * ph; };
    var fmt = function (v) { return OV.m == 'rev' ? (v >= 1e5 ? '₹' + (v / 1e5).toFixed(v % 1e5 ? 1 : 0) + 'L' : v >= 1e3 ? '₹' + Math.round(v / 1e3) + 'k' : '₹' + v) : String(v); };
    var g = '';
    for (var t = 0; t <= 4; t++) { var v = max * t / 4, yy = y(v); g += '<line x1="' + L + '" x2="' + (W - Rr) + '" y1="' + yy + '" y2="' + yy + '" stroke="#eef1f5"/><text x="' + (L - 8) + '" y="' + (yy + 4) + '" text-anchor="end">' + fmt(Math.round(v)) + '</text>'; }
    var lab = function (k) { return new Date(k.b).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }); };
    var every = Math.max(1, Math.ceil(B.length / 6));
    B.forEach(function (k, i) { if (i % every == 0 || i == B.length - 1) g += '<text x="' + x(i) + '" y="' + (H - 8) + '" text-anchor="middle">' + lab(k) + '</text>'; });
    var pts = B.map(function (k, i) { return x(i).toFixed(1) + ',' + y(k.v).toFixed(1); }).join(' ');
    var col = '#257de0';
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + (OV.m == 'rev' ? 'Revenue' : 'Enrollments') + ' over the last ' + OV.r + ' days">' + g +
      '<polygon points="' + L + ',' + y(0) + ' ' + pts + ' ' + x(B.length - 1) + ',' + y(0) + '" fill="' + col + '" opacity=".1"/>' +
      '<polyline points="' + pts + '" fill="none" stroke="' + col + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>' +
      '<line class="xh" y1="' + T + '" y2="' + (T + ph) + '" stroke="#9aa6b8" stroke-dasharray="3 3" style="display:none"/><circle class="xd" r="5" fill="' + col + '" stroke="#fff" stroke-width="2" style="display:none"/>' +
      '<rect class="hit" x="' + L + '" y="' + T + '" width="' + pw + '" height="' + ph + '" fill="transparent"/></svg>';
    var total = B.reduce(function (a, k) { return a + k.v; }, 0);
    return { html: '<div class="ovch" id="ovch">' + svg + '<div class="ovtip" id="ovtip"></div></div>', B: B, x: x, y: y, W: W, fmt: fmt, lab: lab, total: total, step: step0() };
    function step0() { return OV.r == 90 ? 'week ending ' : ''; }
  }
  function bindChart(C) {
    var box = $('ovch'); if (!box) return;
    var svg = box.querySelector('svg'), hit = svg.querySelector('.hit'), xh = svg.querySelector('.xh'), xd = svg.querySelector('.xd'), tip = $('ovtip');
    var move = function (ev) {
      var r = svg.getBoundingClientRect(), sx = (ev.clientX - r.left) / r.width * C.W, best = 0, bd = 1e9;
      C.B.forEach(function (k, i) { var dd = Math.abs(C.x(i) - sx); if (dd < bd) { bd = dd; best = i; } });
      var k = C.B[best], px = C.x(best), py = C.y(k.v);
      xh.setAttribute('x1', px); xh.setAttribute('x2', px); xh.style.display = ''; xd.setAttribute('cx', px); xd.setAttribute('cy', py); xd.style.display = '';
      tip.innerHTML = (OV.m == 'rev' ? inr(k.v) : k.v + ' enrollment' + (k.v == 1 ? '' : 's')) + '<small>' + C.step + C.lab(k) + '</small>';
      tip.style.left = (px / C.W * r.width) + 'px'; tip.style.top = (py / 240 * r.height) + 'px'; tip.style.display = 'block';
    };
    var out = function () { xh.style.display = 'none'; xd.style.display = 'none'; tip.style.display = 'none'; };
    hit.addEventListener('mousemove', move); hit.addEventListener('mouseleave', out);
    hit.addEventListener('touchstart', function (e) { if (e.touches[0]) move(e.touches[0]); }, { passive: true });
  }
  function donut(O) {
    var E = Object.keys(O.cats).map(function (k) { return [k, O.cats[k]]; }).sort(function (a, b) { return b[1] - a[1]; });
    var tot = E.reduce(function (a, x) { return a + x[1]; }, 0);
    if (!tot) return '<div class="ovemp">No enrollments yet. The split by course category appears here.</div>';
    var top = E.slice(0, 4), rest = E.slice(4).reduce(function (a, x) { return a + x[1]; }, 0);
    var S = top.map(function (x, i) { return { k: x[0], v: x[1], c: CAT[i] }; }); if (rest) S.push({ k: 'Others', v: rest, c: OTHER });
    var r = 70, C = 2 * Math.PI * r, off = 0, gap = S.length > 1 ? 2 : 0, arcs = '';
    S.forEach(function (s) { var len = s.v / tot * C; arcs += '<circle r="' + r + '" cx="95" cy="95" fill="none" stroke="' + s.c + '" stroke-width="26" stroke-dasharray="' + Math.max(0, len - gap) + ' ' + (C - Math.max(0, len - gap)) + '" stroke-dashoffset="' + (-off) + '" transform="rotate(-90 95 95)"><title>' + esc(s.k) + ': ' + s.v + ' (' + Math.round(s.v / tot * 100) + '%)</title></circle>'; off += len; });
    return '<div class="ovdn"><svg viewBox="0 0 190 190" role="img" aria-label="Enrollments by course category">' + arcs +
      '<text x="95" y="92" text-anchor="middle" style="font:800 28px Inter,sans-serif;fill:#0f1f3d">' + tot + '</text><text x="95" y="114" text-anchor="middle" style="font:500 13px Inter,sans-serif;fill:#55606e">Enrollments</text></svg>' +
      '<div class="ovdl">' + S.map(function (s) { return '<div><i style="background:' + s.c + '"></i><span>' + esc(s.k) + '</span><b>' + Math.round(s.v / tot * 100) + '%</b></div>'; }).join('') + '</div></div>';
  }
  var AVC = [['#e8f0fe', '#1a56c4'], ['#f3e8ff', '#7c3aed'], ['#ffedd5', '#c2410c'], ['#dcfce7', '#15803d']];
  function recent(O) {
    var L = O.pays.slice().sort(function (a, b) { return b.t - a.t; }).slice(0, 5);
    if (!L.length) return '<div class="ovemp">No enrollments yet.</div>';
    return '<div class="tw"><table class="ovtb"><thead><tr><th>#</th><th>Student name</th><th>Course</th><th>Enroll date</th><th>Status</th></tr></thead><tbody>' + L.map(function (p, i) {
      var c = course(p.ci) || {}, av = AVC[i % AVC.length];
      return '<tr><td>' + (i + 1) + '</td><td><span class="ovav" style="background:' + av[0] + ';color:' + av[1] + '">' + esc(String(p.n || '?').charAt(0).toUpperCase()) + '</span>' + esc(p.n) + '</td><td>' + esc(c.t || '') + '</td><td>' + (p.t ? new Date(p.t).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—') + '</td><td>' + (p.fin ? '<span class="ovst c">Completed</span>' : '<span class="ovst a">Active</span>') + '</td></tr>';
    }).join('') + '</tbody></table></div>';
  }
  function activity(O) {
    var A = [];
    O.pays.forEach(function (p) {
      var c = course(p.ci) || {};
      if (p.amt) A.push({ t: p.t, c: '#16a34a', b: 'Payment received – ' + inr(p.amt), s: (p.inv ? 'Invoice ' + p.inv + ' · ' : '') + p.n });
      A.push({ t: p.t, c: '#15428f', b: 'New enrollment', s: p.n + ' – ' + (c.t || '') });
      if (p.fin) A.push({ t: p.t, c: '#7c3aed', b: 'Course completed', s: p.n + ' – ' + (c.t || '') });
    });
    var q = load('sf_qrp');
    Object.keys(q).forEach(function (e) { Object.keys(q[e] || {}).forEach(function (ci) { var r = q[e][ci]; if (r.st == 'pend') A.push({ t: +r.ts || pTime(r), c: '#f59e0b', b: 'QR payment to verify – ' + inr(r.amt), s: ((r.bill && r.bill.name) || e) + ' – ' + ((course(ci) || {}).t || '') }); }); });
    A = A.filter(function (a) { return a.t; }).sort(function (a, b) { return b.t - a.t; }).slice(0, 5);
    if (!A.length) return '<div class="ovemp">Payments, enrollments and completions will show here.</div>';
    return '<div class="ovac">' + A.map(function (a) { return '<div><i style="background:' + a.c + '"></i><span><b>' + esc(a.b) + '</b><small>' + esc(a.s) + '</small></span><em>' + ago(a.t) + '</em></div>'; }).join('') + '</div>';
  }
  w.ovSet = function (k, v) { OV[k] = v; var o = $('aov'); if (o) o.remove(); overview(); };

  function overview() {
    var main = d.querySelector('#adb .adm'); if (!main) return;
    main.classList.toggle('aov-on', w.AT == 'ov');
    if (w.AT != 'ov' || $('aov') || typeof w.adData != 'function') return;
    var a = chipsOf('learn'), b = chipsOf('hub'); if (!a.length && !b.length) return;
    var O = ovData(), C = chart(O, 640), nm = String((w.US && w.US.name) || 'Admin').split(' ')[0];
    var list = function (L) { return '<div class="aov-l">' + L.map(function (x) { return '<button type="button" onclick="AT=\'' + x.k + '\';' + (/^h/.test(x.k) && w.hubResetView ? 'hubResetView();' : '') + 'adRender();scrollTo(0,0)">' + esc(x.label) + '</button>'; }).join('') + '</div>'; };
    var rng = '<div class="ovr" role="group" aria-label="Time range">' + [7, 30, 90].map(function (r) { return '<button type="button" class="' + (OV.r == r ? 'on' : '') + '" aria-pressed="' + (OV.r == r) + '" onclick="ovSet(\'r\',' + r + ')">' + r + 'D</button>'; }).join('') + '</div>';
    var met = '<div class="ovr" role="group" aria-label="Measure">' + [['enr', 'Enrollments'], ['rev', 'Revenue']].map(function (m) { return '<button type="button" class="' + (OV.m == m[0] ? 'on' : '') + '" aria-pressed="' + (OV.m == m[0]) + '" onclick="ovSet(\'m\',\'' + m[0] + '\')">' + m[1] + '</button>'; }).join('') + '</div>';
    main.insertAdjacentHTML('afterbegin', '<div id="aov">' +
      '<div class="ovh"><div><h2>Welcome, ' + esc(nm) + '!</h2><p>Here’s what’s happening with your InGage EduTech platform.</p></div>' + rng + '</div>' +
      kpis(O) +
      '<div class="ovg"><div class="ovp"><div class="ovph"><h3>' + ico('chart') + 'Overview Analytics</h3>' + met + '</div>' +
      '<p class="meta" style="margin:0 0 6px;font-size:13px">' + (OV.m == 'rev' ? 'Revenue ' + inr(C.total) : C.total + ' enrollment' + (C.total == 1 ? '' : 's')) + ' in the last ' + OV.r + ' days</p>' + C.html + '</div>' +
      '<div class="ovp"><div class="ovph"><h3>' + ico('book') + 'Course Distribution</h3></div>' + donut(O) + '</div></div>' +
      '<div class="ovg"><div class="ovp"><div class="ovph"><h3>' + ico('list') + 'Recent Enrollments</h3><button type="button" class="va" onclick="AT=\'pay\';adRender();scrollTo(0,0)">View all →</button></div>' + recent(O) + '</div>' +
      '<div class="ovp"><div class="ovph"><h3>' + ico('chat') + 'Recent Activities</h3><button type="button" class="va" onclick="AT=\'pay\';adRender();scrollTo(0,0)">View all →</button></div>' + activity(O) + '</div></div>' +
      '<div class="aov">' +
      '<div class="card"><h3>' + ico('chart') + 'Admin Dashboard</h3><p>Courses, learners, payments, doubts, tasks, jobs, hackathons and certificates.</p>' + list(a) + '</div>' +
      '<div class="card"><h3>' + ico('book') + 'LMS · Google Courses</h3><p>Registrations, college registrations, students, users, InGage + Google courses, batches and career readiness.</p>' + list(b) + '</div>' +
      '</div></div>');
    // draw the chart at the panel's real width, so its labels keep their size on every screen
    var bx = $('ovch'); if (bx && bx.clientWidth) { C = chart(O, bx.clientWidth); bx.outerHTML = C.html; }
    bindChart(C);
  }

  function relabel() {
    Object.keys(GROUPS).forEach(function (g) {
      var l = d.querySelector('.ads .adgp[data-g="' + g + '"] .adgl'); if (l && l.textContent != GROUPS[g]) l.textContent = GROUPS[g];
    });
  }

  function hookAdmin() {
    var ar = w.adRender;
    if (typeof ar != 'function' || ar.__flow) return;
    var n = function () { var r = ar.apply(this, arguments); try { relabel(); overview(); editorExtras(); } catch (e) { /* layout not ready */ } return r; };
    n.__flow = 1; n.__hub = ar.__hub; w.adRender = n;
    // Career Hub pages load their data later and redraw the page: keep the labels / overview in place
    var b = $('adb');
    if (b && !b.__flow && w.MutationObserver) {
      b.__flow = 1;
      new w.MutationObserver(function () { relabel(); overview(); editorExtras(); }).observe(b, { childList: true, subtree: true });
    }
    if ((w.location.hash || '') == '#admin' && w.US && w.US.role == 'a') { relabel(); overview(); }
  }

  /* ================= Profile photo (students and admins) ================= */
  // Saved in MongoDB (profiles.avatar, a 192×192 JPEG) and cached in this browser (sf_pic). Shown in the sidebar, the top bar and Profile.
  var PK = 'sf_pic', picCss = d.createElement('style');
  (d.head || d.documentElement).appendChild(picCss);
  function photo() { var e = me(); return e ? load(PK)[e] || '' : ''; }
  function applyPhoto() {
    var p = photo();
    var css = '.dsav,.sdav,.dtu i{cursor:pointer}';
    if (p) css += '.dsav,.sdav,.dtu i{background:url("' + p + '") center/cover no-repeat!important;color:transparent!important;font-size:0!important}';
    if (picCss.textContent != css) picCss.textContent = css;
  }
  w.pfPhoto = function () {
    if (!me()) return;
    var inp = d.createElement('input'); inp.type = 'file'; inp.accept = 'image/png,image/jpeg,image/webp';
    inp.onchange = function () {
      var f = inp.files && inp.files[0]; if (!f) return;
      if (!/^image\//.test(f.type)) return toast('warning', 'Please choose a JPG, PNG or WebP picture');
      if (f.size > 8 * 1024 * 1024) return toast('warning', 'Please choose a picture under 8 MB');
      var rd = new w.FileReader();
      rd.onload = function () {
        var img = new w.Image();
        img.onload = function () {
          var S = 192, cv = d.createElement('canvas'), s = Math.min(img.width, img.height);
          cv.width = cv.height = S;
          cv.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, S, S); // centre square crop
          var url = cv.toDataURL('image/jpeg', 0.85), a = load(PK); a[me()] = url; save(PK, a);
          applyPhoto(); inject();
          pushPhoto(url).then(function (ok) { if (ok) toast('success', 'Profile photo updated'); else if (w.sw) w.sw({ icon: 'error', title: 'Photo not saved', text: 'We could not reach the server. Please try again.', confirmButtonText: 'OK' }); });
        };
        img.onerror = function () { toast('error', 'That picture could not be opened'); };
        img.src = rd.result;
      };
      rd.readAsDataURL(f);
    };
    inp.click();
  };
  // server copy: saved with the account, loaded once per sign-in on any device
  function uid() { return w.CLOUD && w.CLOUD.uid; }
  function pushPhoto(url) {
    if (!uid() || !w.sbGet) return Promise.resolve(true);
    return new Promise(function (res) {
      w.sbGet(function (c) { c.from('profiles').upsert({ avatar: url || null }).then(function (r) { res(!(r && r.error)); }, function () { res(false); }); });
    });
  }
  var pulledFor = '';
  function pullPhoto() {
    if (!w.US || location.hash !== (w.US.role === 'a' ? '#admin' : '#learn')) return;
    var id = uid(); if (!id || pulledFor == id || !w.sbGet) return;
    function got(url) {
      var a = load(PK), e = me(); if (!e) return;
      if (url && a[e] !== url) { a[e] = url; save(PK, a); applyPhoto(); inject(); }
      else if (!url && a[e]) pushPhoto(a[e]); // a photo chosen before this fix: upload it once
    }
    // the sign-in load (cloud-sync.js) already read the photo: no second request
    var CA = w.CLOUD_AVATAR, C = w.CLOUD;
    if (CA && CA.id == id) { pulledFor = id; got(CA.url); return; }
    if (C && C.uid == id && C.pulling) return; // still loading: look again in 3 seconds
    pulledFor = id;
    w.sbGet(function (c) {
      c.from('profiles').select('avatar').eq('id', id).maybeSingle().then(function (r) { got(r && r.data && r.data.avatar); }, function () { pulledFor = ''; });
    });
  }
  setInterval(pullPhoto, 3000);
  w.pfPhotoDel = function () { var a = load(PK); delete a[me()]; save(PK, a); applyPhoto(); inject(); pushPhoto(null); toast('success', 'Profile photo removed'); };
  // the avatar in the sidebar, the top bar and on Profile opens the picture picker
  d.addEventListener('click', function (e) {
    var t = e.target && e.target.closest && e.target.closest('.dsav,.sdav,.dtu i');
    if (t && w.US) { e.preventDefault(); w.pfPhoto(); }
  });
  // Profile page: upload / remove buttons under the name
  function profileButtons() {
    var av = d.querySelector('#lw .sdpro .sdav'); if (!av || $('pfpb')) return;
    var box = av.parentNode && av.parentNode.querySelector('div > b'); if (!box) return;
    box.parentNode.insertAdjacentHTML('beforeend', '<div id="pfpb" style="display:flex;gap:12px;margin-top:6px">' +
      '<a class="lk" style="font-size:13px;cursor:pointer" onclick="pfPhoto()">📷 ' + (photo() ? 'Change photo' : 'Upload photo') + '</a>' +
      (photo() ? '<a class="lk" style="font-size:13px;cursor:pointer" onclick="pfPhotoDel()">Remove</a>' : '') + '</div>');
    av.title = 'Change profile photo';
  }

  /* ================= Video finished → "Next activity in 3…" ================= */
  // The portal used to jump to the next lesson the moment a video ended. Now the finished lesson stays on screen with a
  // 3-second countdown: Next activity (or waiting) opens the next lesson, Cancel stays here ("Next lesson →" remains).
  var nx = null;
  st.textContent +=
    '.nxo{position:fixed;inset:0;z-index:3000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:24px;text-align:center;' +
    'background:rgba(8,12,20,.72);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);color:#fff;font-family:Inter,system-ui,sans-serif;animation:nxin .2s ease}' +
    '@keyframes nxin{from{opacity:0}to{opacity:1}}' +
    '.nxo h2{margin:0;font:400 clamp(40px,7vw,76px)/1.1 Inter,system-ui,sans-serif;letter-spacing:-.01em;color:#fff}' +
    '.nxo p{margin:0 0 18px;font-size:16px;color:#cfd8e6;max-width:640px}' +
    '.nxo .nxb{display:flex;gap:16px}.nxo button{border-radius:999px;padding:12px 26px;font:600 16px Inter,system-ui,sans-serif;cursor:pointer}' +
    '.nxo .nxc{background:transparent;color:#8ab4f8;border:2px solid #8ab4f8}.nxo .nxc:hover{background:rgba(138,180,248,.12)}' +
    '.nxo .nxn{background:#0b57d0;color:#fff;border:2px solid #0b57d0}.nxo .nxn:hover{background:#0842a0;border-color:#0842a0}' +
    '@media (prefers-reduced-motion: reduce){.nxo{animation:none}}';
  function nxClose() { if (!nx) return; clearInterval(nx.t); d.removeEventListener('keydown', nx.k, true); if (nx.el.parentNode) nx.el.remove(); nx = null; }
  function nxGo() { var id = nx && nx.id; nxClose(); if (id && typeof w.pick == 'function') w.pick(id); }
  w.nxCancel = nxClose; w.nxGo = nxGo;
  function nextActivity(done) {
    nxClose();
    var pop = w.Swal && w.Swal.isVisible && w.Swal.isVisible() && w.Swal.getPopup && w.Swal.getPopup();
    if (pop && !pop.classList.contains('swal2-toast')) return; // course / module complete pop-up: let it lead (toasts don't count)
    if (done && w.LS != done && typeof w.renderLearn == 'function') { w.LS = done; w.renderLearn(); } // stay on the finished lesson
    var b = Array.prototype.filter.call(d.querySelectorAll('#lw .un button'), function (x) { return /Next lesson/i.test(x.textContent); })[0];
    var id = b && (/pick\('([^']+)'\)/.exec(b.getAttribute('onclick') || '') || [])[1]; if (!id) return;
    try { if (d.fullscreenElement && d.exitFullscreen) d.exitFullscreen(); } catch (e) { /* not fullscreen */ }
    var title = '';
    try { w.mods(w.cf(w.LC)).some(function (m) { return m.ls.some(function (l) { if (l.id == id) { title = l.t; return true; } return false; }); }); } catch (e) { /* no lessons */ }
    var n = 3, el = d.createElement('div');
    el.className = 'nxo'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Next activity');
    el.innerHTML = '<h2 aria-live="polite">Next activity in <span id="nxn">3</span>…</h2>' + (title ? '<p>Up next: ' + esc(title) + '</p>' : '') +
      '<div class="nxb"><button type="button" class="nxc" onclick="nxCancel()">Cancel</button><button type="button" class="nxn" onclick="nxGo()">Next activity</button></div>';
    d.body.appendChild(el);
    nx = { el: el, id: id, k: function (e) { if (e.key == 'Escape') { e.preventDefault(); nxClose(); } else if (e.key == 'Enter') { e.preventDefault(); nxGo(); } } };
    d.addEventListener('keydown', nx.k, true);
    el.querySelector('.nxn').focus();
    nx.t = setInterval(function () { n--; var s = $('nxn'); if (s) s.textContent = n; if (n <= 0) nxGo(); }, 1000);
  }
  function hookVideo() {
    var ve = w.vidEnd;
    if (typeof ve != 'function' || ve.__nx) return;
    var n = function (id) { var r = ve.apply(this, arguments); try { nextActivity(id); } catch (e) { /* lesson page changed */ } return r; };
    n.__nx = 1; w.vidEnd = n;
  }
  // videos of courses added in Admin have no "ended" handler of their own: finishing one completes the lesson too
  d.addEventListener('ended', function (e) {
    var v = e.target;
    if (v && v.tagName == 'VIDEO' && !v.hasAttribute('onended') && v.closest && v.closest('#lw') && w.LS && w.vidEnd) w.vidEnd(w.LS);
  }, true);
  w.addEventListener('hashchange', nxClose);

  /* ================= Admin → Courses: list, remove / restore, editor ================= */
  // The old list was a 1,200 px table: on laptops, tablets and phones Status, Edit and Delete were off-screen. It is now
  // a list that fits any width, with search and status filters. Every course (built-in ones too) can be removed: it is
  // hidden from learners and kept under "Removed", where it can be restored (enrolled learners keep access).
  // Admin-added courses with no learners can then be deleted for good.
  var LV = { q: '', st: 'all' };
  st.textContent +=
    '.cxbar2{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:0 0 14px}.cxbar2 input{flex:1;min-width:200px;max-width:360px;margin:0}' +
    '.cxf{display:flex;flex-wrap:wrap;gap:6px}.cxf button{border:1px solid #dfe6ee;background:#fff;border-radius:999px;padding:6px 12px;font:600 13px Inter,system-ui,sans-serif;color:#3d4a5c;cursor:pointer}.cxf button.on{background:#0f2c66;border-color:#0f2c66;color:#fff}.cxf button span{opacity:.7;margin-left:4px}' +
    '.cxls{display:grid;gap:10px;container-type:inline-size}' +
    '.cxr{display:grid;grid-template-columns:72px minmax(0,1fr) 190px auto;gap:14px;align-items:center;padding:12px 14px;border:1px solid #e6ebf2;border-radius:14px;background:#fff}' +
    '.cxr.off{background:#f8fafc}.cxr.off .cxr-i b{color:#6b7686}' +
    '.cxr-m{width:72px;height:48px;border-radius:8px;overflow:hidden;background:#eef2f7;display:grid;place-items:center;font-size:26px}.cxr-m img{width:100%;height:100%;object-fit:cover;display:block}' +
    '.cxr-i{min-width:0}.cxr-i b{display:block;font-size:15px;color:#0f1f3d;overflow-wrap:anywhere}.cxr-i .meta{font-size:12.5px;margin:2px 0 0}' +
    '.cxr-s select{width:100%;margin:0}.cxr-a{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}.cxr-a .btn{padding:7px 12px!important;font-size:13px!important;white-space:nowrap}' +
    '.cxr-a .btn.dg{color:#a12626!important;border-color:#f1c4c4!important;background:#fff!important}.cxr-a .btn.dg:hover{background:#fdf0f0!important}' +
    '.cxtag{display:inline-block;padding:1px 8px;border-radius:999px;font-size:11.5px;font-weight:700;margin-left:6px;vertical-align:1px}.cxtag.rm{background:#fde3e3;color:#a12626}.cxtag.ad{background:#eef2f7;color:#55606e}' +
    // the list follows the width it actually has (the admin sidebar takes part of the screen)
    '@container (max-width:860px){.cxr{grid-template-columns:60px minmax(0,1fr) 180px}.cxr-m{width:60px;height:42px}.cxr-a{grid-column:2/-1;justify-content:flex-start}}' +
    '@container (max-width:560px){.cxr{grid-template-columns:52px minmax(0,1fr)}.cxr-m{width:52px;height:38px}.cxr-s,.cxr-a{grid-column:1/-1}.cxr-a .btn{flex:1}}' +
    '@media(max-width:560px){.cxbar2 input{max-width:none}}' +
    // editor: Save always in reach, and room for the fields on phones
    '.cxbar{position:sticky;bottom:0;z-index:5;background:#fff;margin:24px -20px -20px!important;padding:14px 20px!important;border-top:1px solid #e3e8ef!important;box-shadow:0 -10px 20px -14px rgba(15,31,61,.3);border-radius:0 0 16px 16px}' +
    '.cxol{margin:0 0 12px;background:#f3f7fd;border:1px solid #d6e3f7;border-radius:14px;padding:14px 16px}.cxol ol{margin:8px 0 10px;padding-left:20px;font-size:14px}' +
    '@media(max-width:700px){#cx_top{padding:14px!important}.cxbar{margin:18px -14px -14px!important;padding:12px 14px!important}.cxbar .btn{flex:1}' +
    '.cxm{padding:10px!important}.cxm-b{padding:0!important}.cxl{padding:10px!important}' +
    '.cxlr{grid-template-columns:minmax(0,1fr) 92px!important}.cxlr>div:nth-child(2){grid-column:1/-1;order:-1}.cxlr>div:last-child{grid-column:1/-1}' +
    '.cxlr input,.cxlr select,.cxrow input{min-width:0;width:100%}.cxrow{flex-wrap:wrap}#cx_top .two{grid-template-columns:1fr!important}}';

  function cStore() { return (w.cxStore && w.cxStore()) || { list: [] }; }
  function flags(i, patch) {
    var s = cStore(), k = s.list.findIndex(function (y) { return y.i == i; });
    if (k > -1) Object.assign(s.list[k], patch); else s.list.push(Object.assign({ i: i }, patch));
    save('sf_cx', s);
    var c = course(i); if (c) Object.assign(c, patch);
    try { if (w.rebuildD) w.rebuildD(); if (w.render) w.render(); if (w.track) w.track(0); } catch (e) { /* page parts not ready */ }
    // learners everywhere get the change: course-cloud.js writes it to MongoDB at once (course-sync is the fallback)
    if (w.courseCloudSave) w.courseCloudSave(i, patch.rm ? 'Course removed for every learner' : 'Saved online – every learner now sees this');
    else if (w.courseSyncPush) setTimeout(function () { w.courseSyncPush(false); }, 50);
    w.adRender();
  }
  function enrolledN(i) { try { return w.cxEnrolled ? w.cxEnrolled(i) : 0; } catch (e) { return 0; } }
  function stOf(c) { return c.rm ? 'rm' : c.hid ? 'hid' : c.soon ? 'soon' : 'live'; }

  w.cxRemove = function (i) {
    var c = course(i); if (!c || !w.sw) return;
    var n = enrolledN(i);
    w.sw({ icon: 'warning', title: 'Remove “' + c.t + '”?', showCancelButton: true, confirmButtonText: 'Remove course', cancelButtonText: 'Keep it',
      html: 'Learners will no longer see or buy this course.' + (n ? '<br><b>' + n + ' enrolled learner' + (n > 1 ? 's keep' : ' keeps') + ' access</b> to it.' : '') +
        '<br>You can restore it any time from <b>Removed</b>.' }).then(function (r) {
      if (!r || !r.isConfirmed) return;
      flags(i, { rm: 1, rmHid: c.hid ? 1 : 0, hid: 1 });
      toast('success', 'Course removed – find it under Removed');
    });
  };
  w.cxRestore = function (i) { var c = course(i); if (!c) return; LV.st = 'all'; flags(i, { rm: 0, hid: c.rmHid ? 1 : 0, rmHid: 0 }); toast('success', 'Course restored'); };
  w.cxDelForever = function (i) { if (w.cxDel) w.cxDel(i); }; // its own "cannot be undone" confirmation

  // the status menu (Live / Coming soon / Hidden) also brings a removed course back
  function hookStatus() {
    var cs = w.cxStatus; if (typeof cs != 'function' || cs.__flow) return;
    var n = function (i, v) { var c = course(i); if (c && c.rm) { var s = cStore(), k = s.list.findIndex(function (y) { return y.i == i; }); if (k > -1) { s.list[k].rm = 0; save('sf_cx', s); } c.rm = 0; } return cs.apply(this, arguments); };
    n.__flow = 1; w.cxStatus = n;
  }

  function curSummary(c) {
    if (c.i == 1 && !(c.cur && c.cur.length)) return (w.MD ? w.MD.length : 0) + ' modules (course files)';
    if (c.cur && c.cur.length) return c.cur.length + ' modules · ' + c.cur.reduce(function (a, m) { return a + (m.ls || []).length; }, 0) + ' lessons · ' + c.cur.reduce(function (a, m) { return a + (m.qs || []).length; }, 0) + ' MCQs';
    return (c.l || []).length + ' modules from the outline';
  }
  function listHtml() {
    var C = w.C || [], q = LV.q.trim().toLowerCase();
    var cnt = { all: 0, live: 0, soon: 0, hid: 0, rm: 0 };
    C.forEach(function (c) { var s = stOf(c); cnt[s]++; if (s != 'rm') cnt.all++; });
    var L = C.filter(function (c) {
      var s = stOf(c);
      if (LV.st == 'all' ? s == 'rm' : s != LV.st) return false;
      return !q || (c.t + ' ' + c.d + ' ' + (w.catOf ? w.catOf(c) : '')).toLowerCase().indexOf(q) > -1;
    });
    var chip = function (k, l) { return '<button type="button" class="' + (LV.st == k ? 'on' : '') + '" aria-pressed="' + (LV.st == k) + '" onclick="cxLv(\'st\',\'' + k + '\')">' + l + '<span>' + cnt[k] + '</span></button>'; };
    var rows = L.map(function (c) {
      var s = stOf(c), n = enrolledN(c.i);
      var stSel = '<select aria-label="Status of ' + esc(c.t) + '" onchange="cxStatus(' + c.i + ',this.value)">' +
        [['live', '✅ Live'], ['soon', '🔜 Coming soon'], ['hid', '🚫 Hidden']].map(function (o) { return '<option value="' + o[0] + '"' + ((s == o[0] || (s == 'rm' && o[0] == 'hid')) ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>';
      var acts = s == 'rm'
        ? '<button type="button" class="btn" onclick="cxRestore(' + c.i + ')">↩ Restore</button><button type="button" class="btn o" onclick="cxEdit(' + c.i + ')">Edit</button>' + (c.cx && !n ? '<button type="button" class="btn o dg" onclick="cxDelForever(' + c.i + ')">Delete forever</button>' : '')
        : '<button type="button" class="btn" onclick="cxEdit(' + c.i + ')">✏️ Edit</button><button type="button" class="btn o" onclick="show(' + c.i + ')">View</button><button type="button" class="btn o dg" onclick="cxRemove(' + c.i + ')">Remove</button>';
      return '<div class="cxr' + (s == 'hid' || s == 'rm' ? ' off' : '') + '"><div class="cxr-m">' + (c.img ? '<img src="' + esc(c.img) + '" alt="" loading="lazy">' : esc(c.e || '📘')) + '</div>' +
        '<div class="cxr-i"><b>' + esc(c.t) + (s == 'rm' ? '<span class="cxtag rm">Removed</span>' : '') + (c.cx ? '<span class="cxtag ad">Added by admin</span>' : '') + '</b>' +
        '<div class="meta">' + esc(c.d) + ' · ' + c.h + ' hrs · ' + (w.fee ? w.fee(c.f) : '₹' + c.f) + '</div><div class="meta">' + curSummary(c) + ' · ' + n + ' enrolled</div></div>' +
        (s == 'rm' ? '<div class="cxr-s meta" style="font-size:13px">Hidden from learners</div>' : '<div class="cxr-s">' + stSel + '</div>') + '<div class="cxr-a">' + acts + '</div></div>';
    });
    return '<div class="card"><div class="jb" style="margin-bottom:12px"><b style="font-size:17px">Courses (' + cnt.all + ')</b><button class="btn" type="button" onclick="cxNew()">➕ Add new course</button></div>' +
      '<div class="cxbar2"><input id="cxq" type="search" placeholder="Search by course or category…" value="' + esc(LV.q) + '" oninput="cxLv(\'q\',this.value)" aria-label="Search courses">' +
      '<div class="cxf" role="group" aria-label="Filter by status">' + chip('all', 'All') + chip('live', 'Live') + chip('soon', 'Coming soon') + chip('hid', 'Hidden') + chip('rm', 'Removed') + '</div></div>' +
      '<div class="cxls">' + (rows.length ? rows.join('') : '<div class="ovemp">' + (q ? 'No course matches “' + esc(LV.q) + '”.' : LV.st == 'rm' ? 'No removed courses.' : 'No courses here.') + '</div>') + '</div></div>';
  }
  var lvT = 0;
  w.cxLv = function (k, v) {
    LV[k] = v;
    var redraw = function () { w.adRender(); if (k == 'q') { var e = $('cxq'); if (e) { e.focus(); e.setSelectionRange(e.value.length, e.value.length); } } };
    clearTimeout(lvT); if (k == 'q') lvT = setTimeout(redraw, 200); else redraw();
  };
  function hookList() {
    var cl = w.cxList; if (typeof cl != 'function' || cl.__flow) return;
    var n = function () {
      var old = cl.apply(this, arguments), note = (/^\s*<div class="cx-sync[^>]*>[\s\S]*?<\/div>/.exec(old) || [''])[0]; // keep "Saved online / in this browser"
      return note + listHtml();
    };
    n.__flow = 1; w.cxList = n;
  }

  /* ---------- editor: existing outline lessons, unsaved changes, safer remove ---------- */
  var SNAP = null; // the course as it was when the editor opened
  function hookEditor() {
    ['cxEdit', 'cxNew'].forEach(function (k) {
      var f = w[k]; if (typeof f != 'function' || f.__flow) return;
      var n = function () { var r = f.apply(this, arguments); try { SNAP = JSON.stringify(w.CED); } catch (e) { SNAP = null; } return r; };
      n.__flow = 1; w[k] = n;
    });
    var a2 = w.cxAct2; if (typeof a2 == 'function' && !a2.__flow) {
      var n2 = function (a, mi, x, y) {
        var args = arguments, self = this, m = w.CED && w.CED.cur && w.CED.cur[mi], what = '';
        if (a == 'dell' && m && m.ls[x]) what = 'lesson “' + (m.ls[x].t || 'Untitled') + '”';
        if (a == 'delq' && m && m.qs[x]) what = 'question ' + (x + 1);
        if (a == 'delm' && m) what = 'module “' + (m.t || 'Untitled') + '” with its ' + m.ls.length + ' lessons and ' + m.qs.length + ' MCQs';
        if (!what || !w.sw) return a2.apply(self, args);
        w.sw({ icon: 'warning', title: 'Remove this?', html: 'Remove ' + esc(what) + ' from the course?<br><span class="meta">Nothing changes for learners until you save the course.</span>', showCancelButton: true, confirmButtonText: 'Remove', cancelButtonText: 'Cancel' }).then(function (r) {
          if (!r || !r.isConfirmed) return;
          var cd = w.confirmDel; w.confirmDel = function () { return true; }; // already confirmed above
          try { a2.apply(self, args); } finally { w.confirmDel = cd; }
        });
      };
      n2.__flow = 1; w.cxAct2 = n2;
    }
  }
  function dirty() { try { return SNAP != null && w.CED && JSON.stringify(w.CED) !== SNAP; } catch (e) { return false; } }
  // Close / Cancel with unsaved changes asks first (the buttons run "CE=null;CED=null;adRender()")
  d.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('#cx_top button');
    if (!b || !/CE=null;CED=null/.test(b.getAttribute('onclick') || '') || !dirty() || !w.sw) return;
    e.preventDefault(); e.stopImmediatePropagation();
    w.sw({ icon: 'question', title: 'Discard your changes?', text: 'You changed this course but did not save it.', showCancelButton: true, confirmButtonText: 'Discard changes', cancelButtonText: 'Keep editing' }).then(function (r) {
      if (!r || !r.isConfirmed) return;
      SNAP = null; w.CE = null; w.CED = null; w.adRender();
    });
  }, true);

  // built-in courses whose lessons come from the outline: load those lessons into the editor to change them
  var GEN = [['Concept walkthrough', '20 min', ['Watch the walkthrough', 'Note the key terms', 'Take the quick knowledge check']],
    ['Guided lab', '45 min', ['Open the guided lab workspace', 'Follow each step and capture your output', 'Save results for your capstone']],
    ['Practice task', '30 min', ['Complete the task on your own', 'Submit it for mentor review', 'Apply the feedback']]];
  w.cxLoadOutline = function () {
    var c = w.CED; if (!c) return;
    c.cur = (c.l || []).map(function (x, n) {
      return { u: w.cxUid(), t: String(x).replace(/\.$/, ''), qs: [], ls: GEN.map(function (g, j) { return { u: w.cxUid(), id: 'm' + n + j, ty: 'read', t: g[0], du: g[1], url: '', tx: g[2].join('\n\n') }; }) };
    });
    if (!c.cur.length) c.cur = [{ u: w.cxUid(), t: '', ls: [{ u: w.cxUid(), ty: 'video', t: '', du: '', url: '', tx: '' }], qs: [] }];
    w.adRender();
    var e = $('cx_cur'); if (e) e.scrollIntoView({ block: 'start' });
    toast('success', 'Lessons loaded – edit them, then save');
  };
  function editorExtras() {
    var top = $('cx_top'); if (!top || !w.CED) return;
    // Save always in reach
    var sv0 = top.querySelector('button[onclick="cxSave(0)"]'); if (sv0 && sv0.parentNode && !sv0.parentNode.classList.contains('cxbar')) sv0.parentNode.classList.add('cxbar');
    var c = w.CED, orig = course(c.i), cur = $('cx_cur');
    if (cur && !$('cxol') && w.CE != 'new' && c.i != 1 && orig && !(orig.cur && orig.cur.length) && !(c.cur && c.cur.length)) {
      cur.insertAdjacentHTML('afterend', '<div class="cxol" id="cxol"><b>This course’s lessons come from its outline</b>' +
        '<p class="meta" style="margin:4px 0 0">Learners now see these modules (each with a walkthrough, a guided lab and a practice task):</p><ol>' +
        (c.l || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>' +
        '<button type="button" class="btn" onclick="cxLoadOutline()">✏️ Edit these lessons</button> <span class="meta" style="font-size:13px">Loads them below so you can change, reorder, remove or add videos, slides and MCQs. Learners keep their progress.</span></div>');
    }
    resetOpen(); pageSections();
  }

  /* ---------- "2. Course page": one card per section, View ↔ Edit, real add / remove for every list ---------- */
  // The panels were long forms where every list was a text box ("one per line", "a | b | c") and every capstone
  // project was always open. Each section now opens as a read-only view of what learners see, with an Edit button;
  // lists get one row per item (+ Add, ↑ ↓, ✕), comma fields become tags, and projects fold to a one-line row.
  // The original fields stay in the page (hidden) and are updated with the same "input" event, so saving and the
  // checks work exactly as before.
  var OPEN = {}, OPENP = {}, SECN = null;
  var NOUN = { cx_l: 'learning point', cx_pre: 'prerequisite', cx_apps: 'application', cx_ind: 'industry', cx_o: 'outcome', cx_jr: 'job role', cx_sal: 'salary range', cx_pst: 'highlight number', cx_ppt: 'support point' };
  st.textContent +=
    '#cx_top section.cxp{padding:0!important;overflow:hidden;background:#fff}' +
    '.fxh{display:flex;align-items:center;gap:10px;padding:14px 16px;cursor:pointer}.fxh:hover{background:#f8fafc}.fxh h4{margin:0!important;flex:1;min-width:0;font-size:16px}' +
    '.fxh .fxs{font-size:12.5px;color:#6b7686;white-space:nowrap}.fxh .fxs.em{color:#b45309}.fxh .btn{padding:7px 14px!important;font-size:13px!important;white-space:nowrap}' +
    '.fxv,.fxf{padding:0 16px 16px}.cxp.view .fxf{display:none}.cxp:not(.view) .fxv{display:none}.cxp:not(.view) .fxh{border-bottom:1px solid #eef1f5;margin-bottom:6px;background:#f8fbff}' +
    '.fxv .fi{padding:8px 0;border-top:1px dashed #eef1f5}.fxv .fi:first-child{border-top:0}.fxv small{display:block;font:700 11.5px Inter,sans-serif;letter-spacing:.04em;text-transform:uppercase;color:#6b7686;margin:0 0 4px}' +
    '.fxv p{margin:0;font-size:14px;color:#0f1f3d;white-space:pre-line}.fxv p.no{color:#9aa4b2;font-style:italic}.fxv ul{margin:0;padding-left:18px;font-size:14px;color:#0f1f3d}.fxv li{margin:2px 0}' +
    '.fxchips{display:flex;flex-wrap:wrap;gap:6px}.fxchips span{background:#eef3fb;color:#1a3d7c;border-radius:999px;padding:3px 10px;font-size:13px;font-weight:600}' +
    '.fxl{display:grid;gap:6px;margin:4px 0 0}.fxr{display:flex;gap:6px;align-items:center}.fxr .fxn{width:22px;flex:none;text-align:right;font:600 12px Inter,sans-serif;color:#9aa4b2}' +
    '.fxr .fxc{flex:1;display:flex;gap:6px;min-width:0}.fxr .fxc input{margin:0!important;min-width:0;flex:1}.fxr .fxc input.sm{flex:0 0 84px!important;width:84px!important}' +
    '.fxr button,.fxt button{flex:none;width:34px;height:34px;border-radius:9px;border:1px solid #dfe6ee;background:#fff;cursor:pointer;color:#3d4a5c;font-size:14px;line-height:1;padding:0}.fxr button:hover{background:#f4f6f9}.fxr button.x{color:#a12626;border-color:#f1c4c4}.fxr button.x:hover{background:#fdf0f0}' +
    '.fxr button:disabled{opacity:.35;cursor:default}.fxadd{justify-self:start;margin-top:2px;border:1px dashed #9db4d8!important;background:#f6f9fe!important;color:#15428f!important;border-radius:10px;padding:7px 14px;font:600 13px Inter,sans-serif;cursor:pointer}' +
    '.fxcolh{display:flex;gap:6px;margin:2px 0 0 28px;font:600 11.5px Inter,sans-serif;color:#6b7686}.fxcolh span{flex:1}.fxcolh span.sm{flex:0 0 84px}.fxcolh i{width:110px;flex:none}' +
    '.fxt{display:flex;flex-wrap:wrap;gap:6px;align-items:center;border:1px solid #dfe6ee;border-radius:12px;padding:6px 8px;background:#fff}.fxt span{display:inline-flex;align-items:center;gap:4px;background:#eef3fb;color:#1a3d7c;border-radius:999px;padding:3px 4px 3px 10px;font-size:13px;font-weight:600}' +
    '.fxt span button{width:20px;height:20px;border:0;background:none;border-radius:50%;font-size:12px;color:#55606e}.fxt span button:hover{background:#dbe5f5}.fxt input{border:0!important;box-shadow:none!important;margin:0!important;flex:1;min-width:140px;padding:6px 4px!important}' +
    // capstone projects: one row each, the form opens with Edit
    '.cxp .cxl.fxp{padding:12px 14px!important}.fxp .fxph{margin:0!important}.fxp .fxph{display:flex;align-items:center;gap:12px}.fxp .fxpi{width:40px;height:40px;border-radius:10px;background:#f1f5fb;display:grid;place-items:center;font-size:20px;flex:none}' +
    '.fxp .fxpt{flex:1;min-width:0}.fxp .fxpt b{display:block;font-size:14.5px}.fxp .fxpt span{display:block;font-size:13px;color:#55606e;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.fxp .fxpb{display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end}.fxp .fxpb .btn{padding:6px 10px!important;font-size:13px!important}.fxp.fold>.fxpf{display:none}.fxp:not(.fold)>.fxpf{margin-top:10px;padding-top:6px;border-top:1px solid #eef1f5}' +
    '@media(max-width:600px){.fxh{flex-wrap:wrap}.fxh .fxs{order:3;width:100%;white-space:normal}.fxr{gap:4px}.fxr button{width:30px;height:30px}.fxr:not(.mc) .fxn{display:none}.fxr.mc{flex-wrap:wrap}.fxr.mc .fxc{flex-direction:column;flex-basis:calc(100% - 20px)}.fxr.mc .fxc+button{margin-left:auto}.fxr .fxc input.sm{flex:1 1 auto!important;width:auto!important}.fxcolh{display:none}.fxr.mc .fxn{align-self:flex-start;margin-top:10px}' +
    '.fxp .fxph{flex-wrap:wrap}.fxp .fxpb{width:100%;justify-content:flex-start}}';

  function clean(t) { return String(t || '').replace(/\(.*$/, '').replace(/\*/g, '').trim(); }
  function plain(lab) { if (lab && !lab.dataset.o) { lab.dataset.o = lab.textContent; var req = lab.textContent.indexOf('*') >= 0; lab.textContent = clean(lab.textContent) + (req ? ' *' : ''); } }
  function ltx(lab) { return lab ? (lab.dataset.o || lab.textContent) : ''; }
  function labelOf(el) { var l = el.id && el.closest('section').querySelector('label[for="' + el.id + '"]'); return l || (el.parentNode && el.parentNode.querySelector('label')); }
  function fire(el) { el.dispatchEvent(new w.Event('input', { bubbles: true })); }
  function colsOf(lbl) { var m = /one per line:\s*([^)]*)\)/i.exec(lbl || ''); return m ? m[1].split('|').map(function (s) { return s.trim(); }) : null; }

  // a "one per line" box → rows with + Add / ↑ ↓ / ✕
  function listEd(ta) {
    if (ta.__fx) return; ta.__fx = 1;
    var lab = labelOf(ta), cols = colsOf(ltx(lab)), noun = NOUN[ta.id] || (/_o$/.test(ta.id) ? 'result' : /_s$/.test(ta.id) ? 'step' : 'item');
    var rows = String(ta.value || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean).map(function (l) { return cols ? l.split('|').map(function (x) { return x.trim(); }) : [l]; });
    if (!rows.length) rows.push(cols ? cols.map(function () { return ''; }) : ['']); // an empty list starts with one blank row to type in
    plain(lab); var box = d.createElement('div'); box.className = 'fxl'; ta.style.display = 'none'; ta.insertAdjacentElement('afterend', box);
    var sm = function (k) { return cols && /lpa|^min|^max/i.test(cols[k]) || (cols && k == 0 && /icon|number/i.test(cols[0])); };
    var sync = function () { ta.value = rows.map(function (r) { return r.map(function (x) { return String(x || '').trim(); }).join(cols ? ' | ' : ''); }).filter(function (l) { return l.replace(/[|\s]/g, ''); }).join('\n'); fire(ta); };
    var draw = function (focus) {
      var ph = (ta.getAttribute('placeholder') || '').split('|').map(function (x) { return x.trim(); });
      box.innerHTML = (cols && rows.length ? '<div class="fxcolh">' + cols.map(function (c, k) { return '<span' + (sm(k) ? ' class="sm"' : '') + '>' + esc(c) + '</span>'; }).join('') + '<i></i></div>' : '') +
        rows.map(function (r, i) {
          return '<div class="fxr' + (cols ? ' mc' : '') + '"><span class="fxn">' + (i + 1) + '</span><div class="fxc">' + (cols || ['']).map(function (c, k) {
            return '<input data-r="' + i + '" data-k="' + k + '"' + (sm(k) ? ' class="sm"' : '') + ' value="' + esc(r[k] || '') + '" placeholder="' + esc(cols ? (ph[k] && i == 0 ? ph[k] : c) : (ph[0] || 'Type here')) + '" aria-label="' + esc((clean(lab && lab.textContent) || 'Item') + ' ' + (i + 1) + (cols ? ' – ' + c : '')) + '">';
          }).join('') + '</div><button type="button" data-a="up" data-r="' + i + '" title="Move up" aria-label="Move up"' + (i ? '' : ' disabled') + '>↑</button><button type="button" data-a="dn" data-r="' + i + '" title="Move down" aria-label="Move down"' + (i < rows.length - 1 ? '' : ' disabled') + '>↓</button>' +
            '<button type="button" class="x" data-a="del" data-r="' + i + '" title="Remove" aria-label="Remove ' + noun + ' ' + (i + 1) + '">✕</button></div>';
        }).join('') + '<button type="button" class="fxadd" data-a="add">+ Add ' + noun + '</button>';
      if (focus != null) { var f = box.querySelector('input[data-r="' + focus + '"]'); if (f) f.focus(); }
    };
    box.addEventListener('input', function (e) { var t = e.target; if (t.dataset.r == null) return; rows[+t.dataset.r][+t.dataset.k] = t.value; sync(); });
    box.addEventListener('keydown', function (e) { var t = e.target; if (e.key == 'Enter' && t.tagName == 'INPUT') { e.preventDefault(); var i = +t.dataset.r + 1; rows.splice(i, 0, cols ? cols.map(function () { return ''; }) : ['']); draw(i); } });
    box.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('button[data-a]'); if (!b) return;
      var a = b.dataset.a, i = +b.dataset.r;
      if (a == 'add') { rows.push(cols ? cols.map(function () { return ''; }) : ['']); draw(rows.length - 1); return; }
      if (a == 'up' && i > 0) rows.splice(i - 1, 0, rows.splice(i, 1)[0]);
      if (a == 'dn' && i < rows.length - 1) rows.splice(i + 1, 0, rows.splice(i, 1)[0]);
      if (a == 'del') rows.splice(i, 1);
      sync(); draw();
    });
    draw();
  }
  // a "comma separated" field → tags (type, then Enter or comma)
  function tagEd(inp) {
    if (inp.__fx) return; inp.__fx = 1;
    var tags = String(inp.value || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
    plain(labelOf(inp)); var box = d.createElement('div'); box.className = 'fxt'; inp.style.display = 'none'; inp.insertAdjacentElement('afterend', box);
    var sync = function () { inp.value = tags.join(', '); fire(inp); };
    var draw = function () {
      box.innerHTML = tags.map(function (t, i) { return '<span>' + esc(t) + '<button type="button" data-i="' + i + '" aria-label="Remove ' + esc(t) + '">✕</button></span>'; }).join('') +
        '<input placeholder="' + (tags.length ? 'Add another…' : esc(inp.getAttribute('placeholder') || 'Type and press Enter')) + '" aria-label="Add to ' + esc(clean((labelOf(inp) || {}).textContent)) + '">';
    };
    var add = function (el) { var v = el.value.replace(/,/g, ' ').trim(); if (v && tags.indexOf(v) < 0) { tags.push(v); sync(); } draw(); box.querySelector('input').focus(); };
    box.addEventListener('keydown', function (e) {
      var t = e.target; if (t.tagName != 'INPUT') return;
      if (e.key == 'Enter' || e.key == ',') { e.preventDefault(); add(t); }
      else if (e.key == 'Backspace' && !t.value && tags.length) { tags.pop(); sync(); draw(); box.querySelector('input').focus(); }
    });
    box.addEventListener('focusout', function (e) { var t = e.target; if (t.tagName == 'INPUT' && t.value.trim()) { var v = t.value.trim(); if (tags.indexOf(v) < 0) { tags.push(v); sync(); } setTimeout(draw, 0); } });
    box.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('button[data-i]'); if (b) { tags.splice(+b.dataset.i, 1); sync(); draw(); } else if (e.target == box) box.querySelector('input').focus(); });
    draw();
  }

  // read-only view of a section, from its own fields
  function fieldsOf(form) {
    return Array.prototype.filter.call(form.querySelectorAll('textarea[id],input[id]'), function (el) { return !el.closest('.cxl') && el.type != 'file'; });
  }
  function viewOf(sec, form) {
    var id = sec.id.replace('cxp_', '');
    if (id == 'caps') {
      var L = (w.CED && w.CED.caps) || [];
      return L.length ? '<div class="fi"><small>' + L.length + ' project' + (L.length > 1 ? 's' : '') + '</small><ul>' + L.map(function (x) { return '<li><b>' + esc(x.e || '🛠️') + ' ' + esc(x.t || 'Untitled project') + '</b>' + (x.brief ? ' – ' + esc(x.brief) : '') + '</li>'; }).join('') + '</ul></div>'
        : '<div class="fi"><p class="no">No capstone projects. The course page leaves this tab out.</p></div>';
    }
    var F = fieldsOf(form), filled = 0, h = F.map(function (el) {
      var lab = labelOf(el), name = clean(lab && lab.textContent), v = String(el.value || '').trim(), body;
      if (v) filled++;
      if (!v) body = '<p class="no">Not added yet</p>';
      else if (el.tagName == 'TEXTAREA' && /one per line/i.test(ltx(lab))) body = '<ul>' + v.split('\n').filter(Boolean).map(function (l) { return '<li>' + esc(l.split('|').map(function (x) { return x.trim(); }).join(' – ')) + '</li>'; }).join('') + '</ul>';
      else if (/comma separated/i.test(ltx(lab))) body = '<div class="fxchips">' + v.split(',').map(function (x) { return x.trim(); }).filter(Boolean).map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</div>';
      else body = '<p>' + esc(v) + '</p>';
      return '<div class="fi"><small>' + esc(name) + '</small>' + body + '</div>';
    }).join('');
    SECN = { filled: filled, total: F.length };
    return h;
  }
  function summary(sec) {
    var id = sec.id.replace('cxp_', '');
    if (id == 'caps') { var n = ((w.CED && w.CED.caps) || []).length; return [n ? n + ' project' + (n > 1 ? 's' : '') : 'No projects', !n]; }
    if (!SECN || !SECN.total) return ['', false];
    return [SECN.filled == SECN.total ? 'All ' + SECN.total + ' filled' : SECN.filled + ' of ' + SECN.total + ' filled', !SECN.filled];
  }
  w.fxSec = function (id, open) {
    var sec = $('cxp_' + id); if (!sec) return;
    OPEN[id] = open == null ? !OPEN[id] : !!open;
    if (!OPEN[id]) refreshView(sec);
    sec.classList.toggle('view', !OPEN[id]);
    var b = sec.querySelector('.fxh .btn'); if (b) { b.textContent = OPEN[id] ? '✓ Done' : '✏️ Edit'; b.className = 'btn' + (OPEN[id] ? '' : ' o'); b.setAttribute('aria-expanded', String(OPEN[id])); }
    if (OPEN[id]) { var f = sec.querySelector('.fxf input:not([type=hidden]):not([style*="none"]),.fxf textarea:not([style*="none"])'); if (f) f.focus({ preventScroll: true }); }
  };
  function refreshView(sec) {
    var form = sec.querySelector('.fxf'), v = sec.querySelector('.fxv'); if (!form || !v) return;
    v.innerHTML = viewOf(sec, form);
    var s = summary(sec), el = sec.querySelector('.fxh .fxs'); if (el) { el.textContent = s[0]; el.classList.toggle('em', s[1]); }
  }
  // capstone project: a one-line row; Edit opens its form
  function projects(sec) {
    var L = (w.CED && w.CED.caps) || [];
    Array.prototype.forEach.call(sec.querySelectorAll('.fxf > .cxl, .fxf .cxl'), function (card, k) {
      if (card.__fx || !L[k]) return; card.__fx = 1; card.classList.add('fxp');
      var x = L[k], pid = x.id || 'k' + k, hd = card.querySelector(':scope > .jb'); if (!hd) return;
      var btns = hd.querySelector('span'), form = d.createElement('div'); form.className = 'fxpf';
      Array.prototype.slice.call(card.children).forEach(function (n) { if (n !== hd) form.appendChild(n); });
      var row = d.createElement('div'); row.className = 'fxph';
      row.innerHTML = '<span class="fxpi" aria-hidden="true">' + esc(x.e || '🛠️') + '</span><div class="fxpt"><b>Project ' + (k + 1) + ': ' + esc(x.t || 'Untitled project') + '</b><span>' + esc(x.brief || 'No description yet') + '</span></div>';
      var bb = d.createElement('div'); bb.className = 'fxpb';
      bb.innerHTML = '<button type="button" class="btn ' + (OPENP[pid] ? '' : 'o') + '" data-p="' + esc(pid) + '">' + (OPENP[pid] ? '✓ Done' : '✏️ Edit') + '</button>';
      if (btns) Array.prototype.slice.call(btns.children).forEach(function (b) { bb.appendChild(b); });
      row.appendChild(bb); hd.replaceWith(row); card.appendChild(form);
      card.classList.toggle('fold', !OPENP[pid]);
      bb.querySelector('button[data-p]').addEventListener('click', function () {
        OPENP[pid] = !OPENP[pid]; card.classList.toggle('fold', !OPENP[pid]); this.textContent = OPENP[pid] ? '✓ Done' : '✏️ Edit'; this.className = 'btn' + (OPENP[pid] ? '' : ' o');
        if (!OPENP[pid]) { var t = row.querySelector('.fxpt'); t.innerHTML = '<b>Project ' + (k + 1) + ': ' + esc(x.t || 'Untitled project') + '</b><span>' + esc(x.brief || 'No description yet') + '</span>'; row.querySelector('.fxpi').textContent = x.e || '🛠️'; }
      });
      form.querySelectorAll('textarea').forEach(function (t) { var l = labelOf(t); if (l && /one per line/i.test(ltx(l))) listEd(t); });
      form.querySelectorAll('input[id]').forEach(function (i) { var l = labelOf(i); if (l && /comma separated/i.test(ltx(l))) tagEd(i); });
    });
  }
  function pageSections() {
    Array.prototype.forEach.call(d.querySelectorAll('#cx_top section.cxp'), function (sec) {
      var id = sec.id.replace('cxp_', '');
      if (!sec.__fx) {
        sec.__fx = 1;
        var h4 = sec.querySelector(':scope > h4'); if (!h4) return;
        var form = d.createElement('div'); form.className = 'fxf';
        Array.prototype.slice.call(sec.children).forEach(function (n) { if (n !== h4) form.appendChild(n); });
        var hd = d.createElement('div'); hd.className = 'fxh'; hd.setAttribute('role', 'button');
        hd.appendChild(h4); hd.insertAdjacentHTML('beforeend', '<span class="fxs"></span><button type="button" class="btn o" aria-expanded="false">✏️ Edit</button>');
        hd.addEventListener('click', function () { w.fxSec(id); });
        var view = d.createElement('div'); view.className = 'fxv';
        sec.appendChild(hd); sec.appendChild(view); sec.appendChild(form);
        form.querySelectorAll('textarea[id]').forEach(function (t) { if (t.closest('.cxl')) return; var l = labelOf(t); if (l && /one per line/i.test(ltx(l))) listEd(t); });
        form.querySelectorAll('input[id]').forEach(function (i) { if (i.closest('.cxl')) return; var l = labelOf(i); if (l && /comma separated/i.test(ltx(l))) tagEd(i); });
        refreshView(sec);
        sec.classList.toggle('view', !OPEN[id]);
        var b = hd.querySelector('.btn'); b.textContent = OPEN[id] ? '✓ Done' : '✏️ Edit'; b.className = 'btn' + (OPEN[id] ? '' : ' o'); b.setAttribute('aria-expanded', String(!!OPEN[id]));
      }
      if (id == 'caps') projects(sec);
    });
  }
  // the tab buttons above the sections open the section they jump to
  d.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#cx_top .cxtabs button'); if (!b) return;
    var m = /cxTabGo\('(\w+)'\)/.exec(b.getAttribute('onclick') || ''); if (!m) return;
    if (!OPEN[m[1]]) w.fxSec(m[1], true);
    // land the section title just under the sticky tab row (it wraps to two rows on phones)
    e.stopPropagation(); e.preventDefault();
    var sec = $('cxp_' + m[1]), tabs = b.closest('.cxtabs'); if (!sec) return;
    var ts = tabs && w.getComputedStyle(tabs), off = ts ? (parseFloat(ts.top) || 0) + (ts.position == 'sticky' ? tabs.offsetHeight : 0) : 0; // phones: the tab row is not sticky, only the top bar
    var y = sec.getBoundingClientRect().top - off - 10;
    for (var p = sec.parentElement; p && p != d.body; p = p.parentElement) { var o = w.getComputedStyle(p).overflowY; if (/(auto|scroll)/.test(o) && p.scrollHeight > p.clientHeight + 1) { p.scrollBy({ top: y, behavior: 'smooth' }); return; } }
    w.scrollBy({ top: y, behavior: 'smooth' });
  }, true);
  function hookCaps() {
    var ca = w.cxCapAct; if (typeof ca != 'function' || ca.__flow) return;
    var n = function (a, k) {
      var L = (w.CED && w.CED.caps) || [], self = this, args = arguments;
      if (a == 'add') { OPEN.caps = true; var r = ca.apply(self, args), x = (w.CED.caps || [])[w.CED.caps.length - 1]; if (x) OPENP[x.id] = true; w.adRender(); var cs = $('cxp_caps'); if (cs) { var last = cs.querySelectorAll('.cxl'); last = last[last.length - 1]; if (last) { last.scrollIntoView({ block: 'center' }); var t = last.querySelector('input[id$="_t"]'); if (t) t.focus({ preventScroll: true }); } } return r; }
      if (a == 'del' && L[k] && w.sw) {
        return w.sw({ icon: 'warning', title: 'Remove this project?', html: 'Remove <b>' + esc(L[k].t || 'Project ' + (k + 1)) + '</b> from the course page?<br><span class="meta">Nothing changes for learners until you save the course.</span>', showCancelButton: true, confirmButtonText: 'Remove', cancelButtonText: 'Cancel' }).then(function (r) {
          if (!r || !r.isConfirmed) return; var cd = w.confirmDel; w.confirmDel = function () { return true; };
          try { ca.apply(self, args); } finally { w.confirmDel = cd; }
        });
      }
      return ca.apply(self, args);
    };
    n.__flow = 1; w.cxCapAct = n;
  }
  // a save blocked by a missing field opens the section / project that holds it
  function hookSave() {
    var sv1 = w.cxSave; if (typeof sv1 != 'function' || sv1.__fx) return;
    var n = function () {
      var r = sv1.apply(this, arguments), e = $('cx_err');
      if (e && e.style.display != 'none' && w.CED) {
        var er = null; try { er = w.cxCheck(w.CED); } catch (x) { /* no check */ }
        var el = er && er[0] && $(er[0]);
        if (el) {
          var sec = el.closest('section.cxp'); if (sec) w.fxSec(sec.id.replace('cxp_', ''), true);
          var card = el.closest('.cxl.fxp'); if (card && card.classList.contains('fold')) { var b = card.querySelector('button[data-p]'); if (b) b.click(); }
          var target = el.style.display == 'none' ? (el.nextElementSibling && el.nextElementSibling.querySelector('input')) : el;
          if (target) { target.focus({ preventScroll: true }); target.scrollIntoView({ block: 'center' }); }
          if (!target && el.nextElementSibling) el.nextElementSibling.scrollIntoView({ block: 'center' });
        }
      }
      return r;
    };
    n.__fx = 1; w.cxSave = n;
  }
  // a different course opened: sections start in view mode again
  var lastCE = null;
  function resetOpen() { if (w.CE !== lastCE) { lastCE = w.CE; OPEN = {}; OPENP = {}; } }

  /* ---------- #admin / /admin without an admin session ----------
     The portal sends it to the landing page and opens the learner "Log in" form (switched to admin mode, so a learner's
     own email and password were refused there). Show the Admin login form instead. A signed-in learner never comes
     here: they get their own dashboard. */
  function adminGate() {
    var lo = d.getElementById('lo'), s1 = d.getElementById('s1');
    if (!lo || !lo.classList.contains('on') || w.R !== 'a' || !s1 || s1.style.display === 'none' || typeof w.step !== 'function') return;
    w.step(5);
    var n = d.getElementById('lnote');
    if (n) n.innerHTML = '';
  }

  /* ---------- start (the portal's own scripts may finish after this file) ---------- */
  function boot() { hookCheckout(); hookAdmin(); hookVideo(); hookList(); hookStatus(); hookEditor(); hookCaps(); hookSave(); watchDashboard(); inject(); applyPhoto(); adminGate(); }
  boot();
  d.addEventListener('DOMContentLoaded', boot);
  w.addEventListener('load', boot);
  w.addEventListener('hashchange', function () { setTimeout(function () { inject(); applyPhoto(); adminGate(); }, 0); });
})(window);
