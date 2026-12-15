/* ingage EduTech – Skill assessment → skill report → yearly packages (student dashboard, signed-in learners).
 *   Skill Assessment  one question at a time: about you (3), skill areas (1–3), then for each area a self-rating and
 *                     four questions. The server scores it (the right answers never reach this page) and keeps it in
 *                     MongoDB (skillAssessments); the report shows here and on the dashboard home.
 *   Packages          Bronze … Diamond for one year (subscriptionPackages). Paid by Scan QR (Admin → QR payments
 *                     approves it) or CCAvenue. With an active package the learner opens courses one by one, up to the
 *                     package's course count (learnerSubscriptions; each course becomes an enrolment).
 * Package dates (valid till, payments) and the report date are marked data-keep, so the website shows them.
 * student-dash.js calls w.spAssess(), w.spPlans() and w.spHomeCard() for the panels; w.sdDraw() redraws the dashboard.
 */
(function (w) {
  'use strict';
  var d = w.document, $ = function (i) { return d.getElementById(i); };
  var esc = function (v) { return w.esc ? w.esc(v) : String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var rs = function (n) { return '₹' + Number(n || 0).toLocaleString('en-IN'); };
  var dt = function (v) { try { var x = new Date(v); return v && !isNaN(x) ? x.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : ''; } catch (e) { return ''; } };
  var SP = { q: null, step: 0, prof: {}, areas: [], rate: {}, ans: {}, report: undefined, mine: undefined, busy: false, err: '', taking: false };
  var redraw = function () { collect(); if (SP.gate) paint(); else if (w.sdDraw) w.sdDraw(); };
  // another learner signed in on this page: start fresh
  function who() { var e = (w.US && w.US.email) || ''; if (SP.who !== e) { w.spReset(); SP.who = e; } }
  var client = function (cb) { if (w.sbGet) w.sbGet(cb); };
  var LEVEL = { Beginner: ['#fff4d6', '#8a5a00'], Intermediate: ['#e3eefc', '#174f9c'], Advanced: ['#e6f4d7', '#3f6d10'] };
  var badge = function (lv) { var c = LEVEL[lv] || LEVEL.Beginner; return '<span class="spb" style="background:' + c[0] + ';color:' + c[1] + '">' + esc(lv) + '</span>'; };

  /* ---------- styles ---------- */
  var css = '.spw{max-width:760px;margin:0 auto}.sptop{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:0 0 10px}' +
    '.spbar{height:8px;background:#e7edf5;border-radius:99px;overflow:hidden;margin:0 0 22px}.spbar i{display:block;height:100%;background:linear-gradient(90deg,#8cc63f,#0b3272);border-radius:99px;transition:width .3s}' +
    '.spq{background:#fff;border:1px solid #e2e8f0;border-radius:18px;padding:26px;box-shadow:0 6px 24px rgba(15,31,61,.06)}' +
    '.spq small{color:#64748b;font-weight:600;letter-spacing:.02em;text-transform:uppercase;font-size:12px}.spq h2{margin:6px 0 18px;font-size:22px;line-height:1.35}' +
    '.spo{display:grid;gap:10px}.spo.g2{grid-template-columns:repeat(auto-fill,minmax(210px,1fr))}' +
    '.spo button{all:unset;box-sizing:border-box;cursor:pointer;display:flex;gap:12px;align-items:center;padding:14px 16px;border:1.5px solid #dfe6ee;border-radius:14px;background:#fff;font-size:15px;line-height:1.4;transition:border-color .15s,background .15s}' +
    '.spo button:hover{border-color:#8cc63f}.spo button:focus-visible{outline:2px solid #0b3272;outline-offset:2px}.spo button.on{border-color:#0b3272;background:#f2f6fd}' +
    '.spo button .k{flex:none;width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#eef2f7;font-weight:700;font-size:13px;color:#334155}' +
    '.spo button.on .k{background:#0b3272;color:#fff}.spo button .ic{font-size:24px;flex:none}' +
    '.spnav{display:flex;justify-content:space-between;gap:10px;margin-top:20px}.sperr{color:#b42318;font-size:14px;margin:12px 0 0}' +
    '.sprate{display:flex;gap:10px;flex-wrap:wrap}.sprate button{all:unset;box-sizing:border-box;cursor:pointer;flex:1;min-width:84px;text-align:center;padding:14px 8px;border:1.5px solid #dfe6ee;border-radius:14px;font-size:14px}' +
    '.sprate button b{display:block;font-size:22px}.sprate button.on{border-color:#0b3272;background:#f2f6fd}' +
    '.spb{display:inline-block;padding:3px 11px;border-radius:99px;font-size:12.5px;font-weight:700}' +
    '.sprep{display:grid;grid-template-columns:220px 1fr;gap:18px}@media(max-width:760px){.sprep{grid-template-columns:1fr}}' +
    '.spring{width:150px;height:150px;border-radius:50%;margin:6px auto 12px;display:flex;align-items:center;justify-content:center}' +
    '.spring>div{width:118px;height:118px;border-radius:50%;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center}.spring b{font-size:32px;color:#0f1f3d}' +
    '.sparea{display:flex;gap:12px;align-items:center;padding:12px 0;border-bottom:1px solid #eef2f7}.sparea:last-child{border:0}.sparea .ic{font-size:26px}.sparea .x{flex:1;min-width:0}' +
    '.sparea .bar{height:8px;background:#e7edf5;border-radius:99px;overflow:hidden;margin:6px 0 2px}.sparea .bar i{display:block;height:100%;background:#0b3272;border-radius:99px}' +
    '.sprc{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}.sprc .card{cursor:pointer;margin:0}.sprc .card:hover{border-color:#8cc63f}' +
    '.sppk{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:14px}' +
    '.sppk .pk{position:relative;background:#fff;border:1.5px solid #e2e8f0;border-radius:18px;padding:20px 18px;display:flex;flex-direction:column;gap:8px}' +
    '.sppk .pk.rec{border-color:#0b3272;box-shadow:0 8px 26px rgba(11,50,114,.12)}.sppk .pk .sptag{position:absolute;top:-11px;left:16px;background:#0b3272;color:#fff;font-size:11.5px;font-weight:700;padding:3px 10px;border-radius:99px}' +
    '.sppk .pk .dot{width:34px;height:34px;border-radius:50%}.sppk .pk h3{margin:2px 0 0;font-size:19px}.sppk .pk .pr{font-size:26px;font-weight:800;color:#0f1f3d}.sppk .pk .pr small{font-size:13px;font-weight:500;color:#64748b}' +
    '.sppk .pk ul{margin:2px 0 8px;padding-left:18px;font-size:13.5px;line-height:1.6;color:#334155}.sppk .pk .btn{margin-top:auto;text-align:center}' +
    '.spact{background:linear-gradient(135deg,#0b3272,#1f5fbf);color:#fff;border-radius:18px;padding:22px;margin:0 0 18px}.spact h2{margin:0 0 4px;color:#fff!important}.spact .meta{color:#dbe6f7}' +
    '.spcl{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid #eef2f7}.spcl:last-child{border:0}' +
    '.sphome{display:flex;gap:14px;align-items:center;background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:16px 18px;margin:0 0 16px}.sphome .ic{font-size:30px}.sphome .x{flex:1}' +
    '.spqr{display:flex;gap:14px;flex-wrap:wrap;align-items:flex-start;text-align:left}.spqr .qrc{width:200px;height:200px;flex:none;border:1px solid #dfe6ee;border-radius:12px;padding:6px;display:flex;align-items:center;justify-content:center;font-size:13px;color:#55606e;text-align:center}' +
    '.spqr .qrc img,.spqr .qrc canvas{width:186px!important;height:186px!important}' +
    /* the pre-assessment page (full screen after sign-in) */
    'html.spnoscroll,html.spnoscroll body{overflow:hidden}' +
    '#spgate{position:fixed;inset:0;z-index:9000;overflow:auto;background:#f3f6fb;color:#0f1f3d;-webkit-overflow-scrolling:touch}' +
    '.spgbg{position:fixed;inset:0;pointer-events:none;overflow:hidden}' +
    '.spgbg i{position:absolute;border-radius:50%;filter:blur(70px);opacity:.45;animation:spfloat 14s ease-in-out infinite alternate}' +
    '.spgbg i:nth-child(1){width:440px;height:440px;background:#8cc63f;top:-140px;right:-90px}' +
    '.spgbg i:nth-child(2){width:380px;height:380px;background:#3d7be0;bottom:-160px;left:22%;animation-duration:19s}' +
    '.spgbg i:nth-child(3){width:260px;height:260px;background:#bcd3ff;top:38%;right:26%;animation-duration:23s}' +
    '@keyframes spfloat{to{transform:translate(46px,34px) scale(1.14)}}' +
    '.spgw{position:relative;display:grid;grid-template-columns:330px 1fr;min-height:100%}' +
    '.spgs{position:sticky;top:0;height:100vh;box-sizing:border-box;background:linear-gradient(165deg,#0b3272,#134493 60%,#1d5bc0);color:#fff;padding:34px 28px;display:flex;flex-direction:column;gap:16px;overflow:hidden}' +
    '.spgs::after{content:"";position:absolute;width:300px;height:300px;border-radius:50%;border:40px solid rgba(140,198,63,.12);right:-150px;bottom:-110px}' +
    '.spgl{font-weight:800;font-size:21px;color:#8cc63f}.spgl b{color:#fff}' +
    '.spgs h1{font-size:27px;line-height:1.25;margin:14px 0 0;color:#fff}' +
    '.spgs p{color:#c9d6ee;margin:0;font-size:14.5px;line-height:1.6}' +
    '.spgs ol{list-style:none;margin:12px 0 0;padding:0;display:grid;gap:6px}' +
    '.spgs li{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:14px;color:#b4c4e2;font-weight:600;transition:background .35s,color .35s}' +
    '.spgs li span{width:36px;height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.1);flex:none;transition:all .35s}' +
    '.spgs li.on{background:rgba(255,255,255,.13);color:#fff}.spgs li.on span{background:#8cc63f;color:#0b3272;animation:sppulse 1.8s infinite}' +
    '.spgs li.dn{color:#fff}.spgs li.dn span{background:#fff;color:#0b3272;font-weight:800}' +
    '@keyframes sppulse{0%,100%{box-shadow:0 0 0 0 rgba(140,198,63,.5)}50%{box-shadow:0 0 0 9px rgba(140,198,63,0)}}' +
    '.spgf{margin-top:auto;font-size:12.5px;color:#9fb3d9;line-height:1.5;position:relative;z-index:1}' +
    '.spgm{position:relative;padding:34px clamp(16px,4vw,56px) 40px;display:flex;flex-direction:column;align-items:center}' +
    '.spgm>*{width:100%;max-width:780px}' +
    '.spgtop{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:0 0 10px;font-size:14px}' +
    '.spgm .spbar{height:10px;background:rgba(255,255,255,.8);box-shadow:inset 0 0 0 1px #e2e8f0}' +
    '.spgm .spbar i{transition:width .5s cubic-bezier(.2,.8,.2,1)}' +
    '.spgc{background:#fff;border-radius:24px;padding:clamp(20px,3.4vw,34px);box-shadow:0 20px 60px rgba(15,31,61,.10);border:1px solid #e6ecf5;box-sizing:border-box}' +
    '.spgc h2{font-size:clamp(20px,2.6vw,25px)}' +
    '.spin{animation:spslide .45s cubic-bezier(.2,.8,.2,1) both}.spinl{animation:spslidel .45s cubic-bezier(.2,.8,.2,1) both}' +
    '@keyframes spslide{from{opacity:0;transform:translateX(40px)}}@keyframes spslidel{from{opacity:0;transform:translateX(-40px)}}' +
    '.spgc .spo button{transition:border-color .15s,background .15s,transform .15s,box-shadow .15s}' +
    '.spgc .spo button:hover{transform:translateY(-2px);box-shadow:0 8px 18px rgba(15,31,61,.08)}' +
    '.spo button.on,.sprate button.on,.spchip.on{animation:sppop .28s ease-out}' +
    '@keyframes sppop{50%{transform:scale(1.035)}}' +
    '.spoff{text-align:center;padding:clamp(28px,5vw,48px)!important}.spoff .ic{font-size:54px;display:block;margin:0 0 8px}.spoff h2{margin:0 0 8px}.spoff p{max-width:460px;margin:0 auto 6px!important;line-height:1.6}.spetop{margin:0 0 14px!important;padding:10px 14px;background:#fef3f2;border:1px solid #fecdca;border-radius:12px;animation:spup .3s both}.spkey{margin:14px 0 0;font-size:12px;color:#94a3b8;text-align:right}' +
    '.spform{display:grid;grid-template-columns:1fr 1fr;gap:16px 18px}.spform .full{grid-column:1/-1}' +
    '.spform label{display:block;font-weight:600;font-size:13.5px;margin:0 0 6px;color:#1e293b}' +
    '#spgate .spform input,#spgate .spform select{width:100%;box-sizing:border-box;margin:0;padding:12px 14px;border:1.5px solid #d3dce8!important;border-radius:12px;font-size:15px;background:#fff;transition:border-color .15s,box-shadow .15s}' +
    '#spgate .spform input:focus,#spgate .spform select:focus{outline:none;border-color:#0b3272!important;box-shadow:0 0 0 4px rgba(11,50,114,.12)}' +
    '#spgate .spform .bad,#spgate .spform .bad:focus{border-color:#d92d20!important;box-shadow:0 0 0 4px rgba(217,45,32,.12)!important;animation:spshake .36s}#spgate .spchips.bad .spchip{border-color:#d92d20}' +
    '@keyframes spshake{25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}' +
    '.spph{display:flex}.spph span{display:flex;align-items:center;padding:0 12px;border:1.5px solid #d3dce8;border-right:0;border-radius:12px 0 0 12px;background:#f5f8fc;font-weight:600;color:#475569}.spph input{border-radius:0 12px 12px 0}' +
    '.spchips{display:flex;flex-wrap:wrap;gap:8px}' +
    '.spchip{all:unset;box-sizing:border-box;cursor:pointer;padding:9px 15px;border:1.5px solid #dfe6ee;border-radius:99px;font-size:14px;background:#fff;transition:all .15s}' +
    '.spchip:hover{border-color:#8cc63f}.spchip.on{background:#0b3272;border-color:#0b3272;color:#fff}.spchip:focus-visible{outline:2px solid #0b3272;outline-offset:2px}' +
    '.spwel{text-align:center;padding:clamp(26px,5vw,48px)}' +
    '.spwave{font-size:68px;display:inline-block;transform-origin:70% 70%;animation:spwave 1.8s ease-in-out .3s 2}' +
    '@keyframes spwave{15%{transform:rotate(16deg)}30%{transform:rotate(-8deg)}45%{transform:rotate(14deg)}60%{transform:rotate(-4deg)}75%{transform:rotate(10deg)}}' +
    '.spwel h1{font-size:clamp(24px,3.4vw,32px);margin:10px 0 10px}' +
    '.spsteps4{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:26px 0}' +
    '.spsteps4 div{background:#f5f8fc;border:1px solid #e8eef6;border-radius:16px;padding:16px 8px;font-size:13px;font-weight:600;animation:spup .5s both}' +
    '.spsteps4 div b{display:block;font-size:26px;margin-bottom:6px}' +
    '.spsteps4 div:nth-child(2){animation-delay:.12s}.spsteps4 div:nth-child(3){animation-delay:.24s}.spsteps4 div:nth-child(4){animation-delay:.36s}' +
    '@keyframes spup{from{opacity:0;transform:translateY(16px)}}' +
    '.spbig{padding:14px 30px!important;font-size:16px!important;border-radius:14px!important}' +
    '.spana{text-align:center;padding:46px 20px}' +
    '.spspin{width:88px;height:88px;margin:0 auto 20px;border-radius:50%;border:7px solid #e7edf5;border-top-color:#0b3272;border-right-color:#8cc63f;animation:sprot .9s linear infinite}' +
    '@keyframes sprot{to{transform:rotate(360deg)}}' +
    '.spana ul{list-style:none;padding:0;margin:20px auto 0;max-width:340px;text-align:left;display:grid;gap:12px}' +
    '.spana li{font-weight:600;animation:spup .45s both}.spana li:nth-child(1){animation-delay:.3s}.spana li:nth-child(2){animation-delay:1s}.spana li:nth-child(3){animation-delay:1.7s}' +
    '.spana li::before{content:"✓";display:inline-flex;width:24px;height:24px;border-radius:50%;background:#8cc63f;color:#fff;align-items:center;justify-content:center;margin-right:10px;font-size:13px}' +
    '.spgdone{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;margin:0 0 18px;animation:spup .5s both}.spgdone h1{margin:0;font-size:clamp(21px,3vw,28px)}' +
    '.spanim .sprep>*,.spanim .sprc,.spanim .sphome{animation:spup .55s both}.spanim .sprep>*:nth-child(2){animation-delay:.15s}.spanim .sprc{animation-delay:.35s}.spanim .sphome{animation-delay:.5s}' +
    '.spanim .sparea .bar i{animation:spgrow 1.3s cubic-bezier(.2,.8,.2,1) .3s both}' +
    '@keyframes spgrow{from{width:0}}' +
    '.spconf{position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:2}' +
    '.spconf i{position:absolute;top:-40px;font-style:normal;animation:spfall 3s ease-in forwards}' +
    '@keyframes spfall{to{transform:translateY(112vh) rotate(560deg);opacity:0}}' +
    '.spgmj{display:none}' +
    '@media(max-width:880px){.spgw{grid-template-columns:1fr}.spgs{display:none}.spgmj{display:flex;gap:6px;margin:0 0 14px}.spgmj i{flex:1;height:6px;border-radius:9px;background:#dfe6ee;transition:background .3s}.spgmj i.on{background:#0b3272}.spgmj i.dn{background:#8cc63f}}' +
    '@media(max-width:560px){.spform{grid-template-columns:1fr}.spsteps4{grid-template-columns:1fr 1fr}.spgm{padding-top:18px}}' +
    '@media(prefers-reduced-motion:reduce){#spgate *,#spgate *::before{animation:none!important;transition:none!important}}';
  try { var st = d.createElement('style'); st.textContent = css; d.head.appendChild(st); } catch (e) { /* no head */ }

  /* ---------- loading from the server ---------- */
  // why the assessment cannot open, in plain words
  function offWhy(status) {
    if (status == 404) return 'The skill assessment is not available yet. Why: the InGage server has not been updated with it. Please try again later.';
    if (status == 401) return 'The skill assessment could not open. Why: you are signed out. Please log in again.';
    if (!status) return 'The skill assessment could not open. Why: we could not reach the InGage server (no internet, or the server is restarting). Please try again in a minute.';
    return 'The skill assessment could not open. Why: the server answered with error ' + status + '. Please try again in a minute.';
  }
  function loadReport() {
    if (SP.report !== undefined || SP.loadingR) return;
    SP.loadingR = true;
    client(function (c) {
      if (!c.skills) { SP.report = null; SP.loadingR = false; return; }
      c.skills.latest().then(function (r) { SP.loadingR = false; SP.reportOk = !r.error; SP.offStatus = r.error ? r.status || 0 : null; SP.report = (r.data && r.data.report) || null; redraw(); }, function () { SP.loadingR = false; SP.reportOk = false; SP.offStatus = 0; SP.report = null; redraw(); });
    });
  }
  function loadMine(force) {
    if ((SP.mine !== undefined && !force) || SP.loadingM) return;
    SP.loadingM = true;
    client(function (c) {
      if (!c.packages) { SP.mine = null; SP.loadingM = false; return; }
      c.packages.mine().then(function (r) { SP.loadingM = false; SP.mineStatus = r.error ? r.status || 0 : null; SP.mine = r.data || null; redraw(); }, function () { SP.loadingM = false; SP.mineStatus = 0; SP.mine = null; redraw(); });
    });
  }
  function loadQuestions() {
    if (SP.q || SP.loadingQ) return;
    SP.loadingQ = true;
    client(function (c) {
      if (!c.skills) { SP.loadingQ = false; SP.err = 'The skill assessment is not available right now.'; return redraw(); }
      c.skills.questions().then(function (r) {
        SP.loadingQ = false;
        if (r.error) SP.err = offWhy(r.status); else SP.q = r.data;
        redraw();
      }, function () { SP.loadingQ = false; SP.err = 'The questions could not load. Please try again.'; redraw(); });
    });
  }
  // a new sign-in starts fresh
  w.spReset = function () { SP.report = undefined; SP.reportOk = false; SP.mine = undefined; SP.q = null; SP.taking = false; SP.step = 0; SP.prof = {}; SP.per = null; SP.areas = []; SP.rate = {}; SP.ans = {}; SP.gate = false; SP.gateSeen = false; SP.phase = ''; };

  /* ---------- step 1: personal details ---------- */
  function prefill() {
    if (SP.per) return;
    var em = (w.US && w.US.email) || '', u = (w.ld ? w.ld('sf_users', {}) : {})[em] || {}, last = (SP.report && SP.report.personal) || {};
    SP.per = { fullName: last.fullName || (w.US && w.US.name) || '', phone: last.phone || String(u.ph || '').replace(/\D/g, '').slice(-10), gender: last.gender || '',
      state: last.city ? last.state || '' : u.state && u.city ? u.state : '', city: last.city || (u.state && u.city ? u.city : ''), qualification: last.qualification || '', institution: last.institution || u.org || (w.US && w.US.org) || '', passingYear: last.passingYear || '' };
  }
  // what is typed in the form → SP.per (before every repaint, so nothing typed is lost)
  function collect() {
    if (!SP.per || !$('pa1_n')) return;
    var v = function (i) { var e = $(i); return e ? String(e.value || '').trim() : ''; };
    SP.per.fullName = v('pa1_n'); SP.per.phone = v('pa1_p'); SP.per.institution = v('pa1_o'); SP.per.passingYear = v('pa1_y');
    if ($('pa1_s')) { SP.per.state = v('pa1_s'); SP.per.city = w.placeValue ? w.placeValue('pa1_c') : v('pa1_c'); }
  }
  var digits = function (p) { return String(p || '').replace(/\D/g, '').replace(/^91(?=\d{10}$)/, ''); };
  function detailsErr() {
    var p = SP.per, y = String(p.passingYear || '');
    if (String(p.fullName).length < 2) return ['pa1_n', 'Please enter your full name.'];
    if (!/^[6-9]\d{9}$/.test(digits(p.phone))) return ['pa1_p', 'Please enter a valid 10-digit mobile number.'];
    if (!p.city) return [$('pa1_s') && !p.state ? 'pa1_s' : 'pa1_c', 'Please choose your state and city.'];
    if (!p.qualification) return ['pa1_q', 'Please choose your highest qualification.'];
    if (y && !(+y >= 1970 && +y <= new Date().getFullYear() + 6)) return ['pa1_y', 'Please enter a valid year of passing.'];
    return null;
  }
  function detailsHtml() {
    var p = SP.per, Q = SP.q;
    var chip = function (kind, list, cur) { return (list || []).map(function (o, i) { return '<button type="button" class="spchip' + (cur == o ? ' on' : '') + '" aria-pressed="' + (cur == o) + '" onclick="spPick(\'' + kind + '\',' + i + ')">' + esc(o) + '</button>'; }).join(''); };
    var place = w.placeBoxes ? w.placeBoxes('pa1_s', 'pa1_c', p.state, p.city)
      : '<div><label for="pa1_s">State</label><input id="pa1_s" maxlength="60" value="' + esc(p.state) + '"></div><div><label for="pa1_c">City</label><input id="pa1_c" maxlength="60" value="' + esc(p.city) + '"></div>';
    return '<small>Your details</small><h2>Let’s get to know you</h2><p class="meta" style="margin:-8px 0 18px">This helps us suggest the right courses, internships and jobs for you.</p>' +
      '<div class="spform"><div class="full"><label for="pa1_n">Full name</label><input id="pa1_n" autocomplete="name" maxlength="80" value="' + esc(p.fullName) + '" placeholder="As it should appear on your certificate"></div>' +
      '<div><label for="pa1_p">Mobile number</label><div class="spph"><span>+91</span><input id="pa1_p" type="tel" inputmode="numeric" autocomplete="tel-national" maxlength="10" value="' + esc(p.phone) + '" placeholder="10-digit mobile"></div></div>' +
      '<div><label>Gender <span class="meta">(optional)</span></label><div class="spchips">' + chip('g', Q.genders, p.gender) + '</div></div>' + place +
      '<div class="full"><label>Highest qualification</label><div class="spchips" id="pa1_q" tabindex="-1">' + chip('ql', Q.qualifications, p.qualification) + '</div></div>' +
      '<div><label for="pa1_o">College / organisation <span class="meta">(optional)</span></label><input id="pa1_o" maxlength="120" value="' + esc(p.institution) + '" placeholder="e.g. Anna University"></div>' +
      '<div><label for="pa1_y">Year of passing <span class="meta">(optional)</span></label><input id="pa1_y" inputmode="numeric" maxlength="4" value="' + esc(p.passingYear) + '" placeholder="e.g. 2026"></div></div>';
  }

  /* ---------- the steps ---------- */
  function steps() {
    var Q = SP.q, out = [{ t: 'details' }];
    Q.profile.forEach(function (p) { out.push({ t: 'profile', p: p }); });
    out.push({ t: 'areas' });
    SP.areas.forEach(function (code) {
      var a = Q.areas.filter(function (x) { return x.area == code; })[0]; if (!a) return;
      out.push({ t: 'rate', a: a });
      a.questions.forEach(function (q, i) { out.push({ t: 'q', a: a, q: q, i: i }); });
    });
    return out;
  }
  function answered(s) {
    if (s.t == 'details') return !detailsErr();
    if (s.t == 'profile') return !!SP.prof[s.p.code];
    if (s.t == 'areas') return SP.areas.length > 0;
    if (s.t == 'rate') return !!SP.rate[s.a.area];
    return SP.ans[s.q.code] !== undefined;
  }
  var letter = function (i) { return String.fromCharCode(65 + i); };
  function stepHtml(s) {
    if (s.t == 'details') return detailsHtml();
    if (s.t == 'profile') {
      return '<small>About you</small><h2>' + esc(s.p.text) + '</h2><div class="spo">' + s.p.options.map(function (o, i) {
        return '<button type="button" class="' + (SP.prof[s.p.code] == o ? 'on' : '') + '" onclick="spPick(\'p\',' + i + ')"><span class="k">' + letter(i) + '</span>' + esc(o) + '</button>';
      }).join('') + '</div>';
    }
    if (s.t == 'areas') {
      return '<small>Your interests</small><h2>Which skills do you want to build? <span class="meta" style="font-size:15px;font-weight:500">Choose up to ' + SP.q.maxAreas + '</span></h2><div class="spo g2">' + SP.q.areas.map(function (a, i) {
        return '<button type="button" class="' + (SP.areas.indexOf(a.area) > -1 ? 'on' : '') + '" onclick="spPick(\'a\',' + i + ')" aria-pressed="' + (SP.areas.indexOf(a.area) > -1) + '"><span class="ic">' + a.icon + '</span>' + esc(a.title) + '</button>';
      }).join('') + '</div>';
    }
    if (s.t == 'rate') {
      var L = ['New to it', 'Basics', 'Some practice', 'Confident', 'Expert'];
      return '<small>' + s.a.icon + ' ' + esc(s.a.title) + '</small><h2>How would you rate your skills in ' + esc(s.a.title) + ' today?</h2><div class="sprate">' + L.map(function (l, i) {
        return '<button type="button" class="' + (SP.rate[s.a.area] == i + 1 ? 'on' : '') + '" onclick="spPick(\'r\',' + (i + 1) + ')"><b>' + (i + 1) + '</b>' + l + '</button>';
      }).join('') + '</div>';
    }
    return '<small>' + s.a.icon + ' ' + esc(s.a.title) + ' · question ' + (s.i + 1) + ' of ' + s.a.questions.length + '</small><h2>' + esc(s.q.text) + '</h2><div class="spo">' + s.q.options.map(function (o, i) {
      return '<button type="button" class="' + (SP.ans[s.q.code] === i ? 'on' : '') + '" onclick="spPick(\'q\',' + i + ')"><span class="k">' + letter(i) + '</span>' + esc(o) + '</button>';
    }).join('') + '<button type="button" class="' + (SP.ans[s.q.code] === null ? 'on' : '') + '" onclick="spPick(\'q\',-1)"><span class="k">?</span>I don’t know yet</button></div>';
  }
  w.spPick = function (kind, v) {
    collect();
    var S = steps(), s = S[SP.step]; SP.err = ''; SP.errAt = '';
    if (kind == 'g') { var g = SP.q.genders[v]; SP.per.gender = SP.per.gender == g ? '' : g; return redraw(); }
    if (kind == 'ql') { SP.per.qualification = SP.q.qualifications[v]; return redraw(); }
    if (kind == 'p') SP.prof[s.p.code] = s.p.options[v];
    else if (kind == 'r') SP.rate[s.a.area] = v;
    else if (kind == 'q') SP.ans[s.q.code] = v < 0 ? null : v;
    else if (kind == 'a') {
      var code = SP.q.areas[v].area, at = SP.areas.indexOf(code);
      if (at > -1) SP.areas.splice(at, 1);
      else if (SP.areas.length >= SP.q.maxAreas) SP.err = 'You can choose up to ' + SP.q.maxAreas + ' skill areas. Tap one again to remove it.';
      else SP.areas.push(code);
      return redraw();
    }
    // a single choice moves on by itself, after a short moment to see it picked
    redraw();
    if (SP.step < S.length - 1) { var at2 = SP.step; setTimeout(function () { if (SP.step == at2) { SP.step++; SP.dir = 1; redraw(); } }, 260); }
  };
  w.spGo = function (n) {
    collect();
    var S = steps(), s = S[SP.step]; SP.err = ''; SP.errAt = '';
    if (n > 0 && !answered(s)) {
      if (s.t == 'details') { var e = detailsErr(); SP.err = e[1]; SP.errAt = e[0]; }
      else SP.err = s.t == 'areas' ? 'Choose at least one skill area.' : 'Choose an answer to continue.';
      return redraw();
    }
    if (n > 0 && SP.step == S.length - 1) return submit();
    SP.dir = n < 0 ? -1 : 1;
    SP.step = Math.max(0, Math.min(S.length - 1, SP.step + n));
    redraw();
  };
  w.spStart = function () {
    if (SP.report || !SP.reportOk) { if (w.sdTab) w.sdTab('skills'); return; } // taken once (the report stays), or the server cannot run it (the tab says why)
    SP.gate = true; SP.gateSeen = true; SP.canLater = true; SP.phase = ''; SP.step = 0; SP.dir = 1; SP.err = '';
    SP.prof = {}; SP.areas = []; SP.rate = {}; SP.ans = {}; SP.per = null; prefill(); loadQuestions(); paint();
  };
  w.spCancel = function () { SP.taking = false; SP.err = ''; redraw(); };
  function submit() {
    if (SP.busy) return;
    SP.busy = true; redraw();
    var per = Object.assign({}, SP.per, { phone: digits(SP.per.phone) });
    client(function (c) {
      c.skills.submit({ personal: per, profile: SP.prof, areas: SP.areas, selfRatings: SP.rate, answers: SP.ans }).then(function (r) {
        SP.busy = false;
        if (r.status == 409) { SP.report = undefined; SP.loadingR = false; w.spGateClose(); loadReport(); if (w.sdTab) w.sdTab('skills'); return; }
        if (r.error) { SP.err = r.error.message || 'Your answers could not be saved. Please try again.'; return redraw(); }
        SP.report = r.data; SP.reportOk = true; SP.taking = false; SP.step = 0;
        // the profile page shows the same details (only fields still empty there)
        try {
          var em = w.US.email, us = w.ld('sf_users', {}), u = us[em] = us[em] || {};
          if (!u.ph) u.ph = per.phone; if (!u.org && per.institution) u.org = per.institution; if (!u.city || !u.state) { u.city = per.city; u.state = per.state || ''; }
          w.sv('sf_users', us);
        } catch (e) { /* profile copy is optional */ }
        if (SP.gate) {
          SP.phase = 'analyse'; paint();
          setTimeout(function () { if (SP.gate) { SP.phase = 'report'; paint(); } }, 2600);
          return;
        }
        redraw(); w.scrollTo(0, 0);
      }, function () { SP.busy = false; SP.err = 'No connection. Please try again.'; redraw(); });
    });
  }

  function wizard() {
    if (!SP.q) { loadQuestions(); return '<div class="spw"><p class="meta">' + (SP.err ? esc(SP.err) : 'Loading the questions…') + '</p></div>'; }
    prefill();
    var S = steps(), s = S[SP.step], last = SP.step == S.length - 1 && s.t != 'areas';
    var pc = Math.round((SP.step / Math.max(1, S.length)) * 100);
    return '<div class="spw"><div class="sptop"><b>Skill assessment</b><span class="meta">Step ' + (SP.step + 1) + ' of ' + S.length + ' · <button type="button" class="lk" onclick="spCancel()">Exit</button></span></div>' +
      '<div class="spbar"><i style="width:' + pc + '%"></i></div><div class="spq spgc">' + stepHtml(s) + (SP.err ? '<p class="sperr" role="alert">' + esc(SP.err) + '</p>' : '') +
      '<div class="spnav"><button type="button" class="btn o" onclick="spGo(-1)"' + (SP.step ? '' : ' disabled') + '>← Back</button>' +
      '<button type="button" class="btn" onclick="spGo(1)"' + (SP.busy ? ' disabled' : '') + '>' + (SP.busy ? 'Working out your report…' : last ? 'See my skill report →' : 'Next →') + '</button></div></div></div>';
  }

  /* ---------- the pre-assessment page: full screen after sign-in, before the dashboard ----------
   * Opens for a learner with no skill report yet: welcome → details → about you → skills → "analysing" → the report.
   * The dashboard opens after it, with the report on its home page. A learner who already has courses may skip it. */
  var JOURNEY = [['👤', 'Your details'], ['🧭', 'About you'], ['🧠', 'Skill questions'], ['📊', 'Skill report']];
  function section() {
    if (SP.phase == 'analyse' || SP.phase == 'report') return 3;
    if (SP.phase == 'welcome' || !SP.q) return 0;
    var t = steps()[SP.step].t;
    return t == 'details' ? 0 : t == 'profile' ? 1 : 2;
  }
  function gateHtml() {
    var sec = section(), nm = String((SP.per && SP.per.fullName) || (w.US && w.US.name) || '').split(' ')[0];
    var side = '<aside class="spgs"><div class="spgl">ingage <b>EduTech</b></div><h1>Your skill journey starts here</h1>' +
      '<p>Answer a few quick questions. We build your skill report and match you with the right courses, internships and jobs.</p><ol>' +
      JOURNEY.map(function (j, i) { return '<li class="' + (i < sec ? 'dn' : i == sec ? 'on' : '') + '"><span>' + (i < sec ? '✓' : j[0]) + '</span>' + j[1] + '</li>'; }).join('') +
      '</ol><div class="spgf">⏱ About 5 minutes &nbsp;·&nbsp; 🔒 Only you and the InGage team see your answers</div></aside>';
    var mob = '<div class="spgmj" aria-hidden="true">' + JOURNEY.map(function (j, i) { return '<i class="' + (i < sec ? 'dn' : i == sec ? 'on' : '') + '"></i>'; }).join('') + '</div>';
    var later = SP.canLater && SP.phase != 'analyse' && SP.phase != 'report' ? '<button type="button" class="lk" onclick="spLater()">Do it later</button>' : '';
    var body;
    if (SP.phase == 'welcome') {
      body = '<div class="spgc spwel"><span class="spwave">👋</span><h1>Hi' + (nm ? ' ' + esc(nm) : '') + ', welcome to InGage!</h1>' +
        '<p class="meta" style="max-width:520px;margin:0 auto">Before your dashboard opens, let’s find your current skill level. It takes about 5 minutes and you take it once. There are no wrong answers — choose “I don’t know yet” whenever you are not sure.</p>' +
        '<div class="spsteps4">' + JOURNEY.map(function (j, i) { return '<div><b>' + j[0] + '</b>' + (i + 1) + '. ' + j[1] + '</div>'; }).join('') + '</div>' +
        '<button type="button" class="btn spbig" onclick="spBegin()">Let’s begin →</button></div>';
    } else if (SP.phase == 'analyse') {
      body = '<div class="spgc spana" role="status"><div class="spspin"></div><h2>Building your skill report…</h2><ul><li>Checking your answers</li><li>Measuring each skill area</li><li>Matching InGage courses to you</li></ul></div>';
    } else if (SP.phase == 'report') {
      body = '<div class="spanim"><div class="spgdone"><h1>🎉 Your skill report is ready' + (nm ? ', ' + esc(nm) : '') + '!</h1><button type="button" class="btn spbig" onclick="spFinish()">Go to my dashboard →</button></div>' +
        report(SP.report) + '<div style="text-align:center;margin:26px 0 10px"><button type="button" class="btn spbig" onclick="spFinish()">Go to my dashboard →</button></div></div>' +
        '<div class="spconf" aria-hidden="true">' + confetti() + '</div>';
    } else if (!SP.q) {
      loadQuestions();
      body = SP.err ? '<div class="spgc spoff" role="alert"><span class="ic">🛠️</span><h2>Skill assessment unavailable</h2><p class="meta">' + esc(SP.err) + '</p>' +
        '<div class="spnav" style="justify-content:center"><button type="button" class="btn" onclick="spLater()">Go to my dashboard →</button></div></div>'
        : '<div class="spgc spana" role="status"><div class="spspin"></div><h2>Loading the questions…</h2></div>';
    } else {
      prefill();
      var S = steps(), s = S[SP.step], last = SP.step == S.length - 1 && s.t != 'areas', pc = Math.round(((SP.step + 1) / S.length) * 100);
      body = '<div class="spgtop"><span class="meta">Step ' + (SP.step + 1) + ' of ' + S.length + '</span>' + later + '</div><div class="spbar"><i style="width:' + pc + '%"></i></div>' +
        '<div class="spgc">' + (SP.err && s.t == 'details' ? '<p class="sperr spetop" role="alert">⚠️ ' + esc(SP.err) + '</p>' : '') + stepHtml(s) + (SP.err && s.t != 'details' ? '<p class="sperr" role="alert">' + esc(SP.err) + '</p>' : '') +
        '<div class="spnav"><button type="button" class="btn o" onclick="spGo(-1)"' + (SP.step ? '' : ' disabled') + '>← Back</button>' +
        '<button type="button" class="btn" onclick="spGo(1)"' + (SP.busy ? ' disabled' : '') + '>' + (SP.busy ? 'Saving…' : last ? 'See my skill report →' : 'Next →') + '</button></div>' +
        (s.t == 'q' || s.t == 'profile' ? '<p class="spkey">Tip: press A–' + letter((s.t == 'q' ? s.q : s.p).options.length - 1) + ' on your keyboard to answer</p>' : s.t == 'rate' ? '<p class="spkey">Tip: press 1–5 on your keyboard</p>' : '') + '</div>';
    }
    if (SP.phase == 'welcome' && later) body = '<div class="spgtop"><span></span>' + later + '</div>' + body;
    return '<div class="spgbg"><i></i><i></i><i></i></div><div class="spgw">' + side + '<main class="spgm">' + mob + body + '</main></div>';
  }
  function confetti() {
    var E = ['🎉', '✨', '🎊', '⭐', '💙', '💚'], out = '';
    for (var i = 0; i < 28; i++) out += '<i style="left:' + Math.round(Math.random() * 100) + '%;animation-delay:' + (Math.random() * 0.9).toFixed(2) + 's;font-size:' + (16 + Math.round(Math.random() * 14)) + 'px">' + E[i % E.length] + '</i>';
    return out;
  }
  function countUp(g) {
    var b = g.querySelector('.spring b'), ring = g.querySelector('.spring'); if (!b || !ring || b.getAttribute('data-n')) return;
    b.setAttribute('data-n', '1');
    var to = +SP.report.overallPercent || 0, t0 = Date.now();
    if (w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    (function f() {
      var k = Math.min(1, (Date.now() - t0) / 1400), v = Math.round(to * (1 - Math.pow(1 - k, 3)));
      b.textContent = v + '%'; ring.style.background = 'conic-gradient(#0b3272 ' + (v * 3.6) + 'deg,#e7edf5 0)';
      if (k < 1) (w.requestAnimationFrame || setTimeout)(f, 16);
    })();
  }
  function paint() {
    var g = $('spgate');
    if (!SP.gate) { if (g) g.remove(); d.documentElement.classList.remove('spnoscroll'); return; }
    if (!g) {
      g = d.createElement('div'); g.id = 'spgate'; g.setAttribute('role', 'dialog'); g.setAttribute('aria-modal', 'true'); g.setAttribute('aria-label', 'Skill assessment'); g.setAttribute('data-keep', '');
      d.body.appendChild(g); d.documentElement.classList.add('spnoscroll');
    }
    var key = SP.phase + '|' + SP.step + '|' + !!SP.q;
    g.innerHTML = gateHtml();
    var card = g.querySelector('.spgm .spgc');
    if (key !== SP.lastKey) { if (card) card.classList.add(SP.dir < 0 ? 'spinl' : 'spin'); g.scrollTop = 0; }
    if (SP.errAt && $(SP.errAt)) { var bad = $(SP.errAt); bad.classList.add('bad'); try { bad.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { /* old browser */ } bad.focus({ preventScroll: true }); }
    else if (key !== SP.lastKey && $('pa1_n') && !SP.per.fullName) $('pa1_n').focus();
    SP.lastKey = key;
    if (SP.phase == 'report') countUp(g);
  }
  // student-dash.js asks on every dashboard draw: a learner with no skill report gets the pre-assessment first
  w.spGate = function (isStudent, courses) {
    who();
    // courses that arrive after it opened (a paying learner) still get "Do it later"
    if (SP.gate && courses > 0 && !SP.canLater) { SP.canLater = true; redraw(); }
    if (!isStudent || SP.gate || SP.gateSeen) return;
    loadReport();
    if (SP.report !== null || !SP.reportOk) return; // still loading (it asks again), already done, or the server could not say
    SP.gate = true; SP.gateSeen = true; SP.canLater = courses > 0; SP.phase = 'welcome'; SP.step = 0; SP.dir = 1; SP.err = '';
    SP.prof = {}; SP.areas = []; SP.rate = {}; SP.ans = {}; SP.per = null; prefill(); loadQuestions(); paint();
  };
  w.spGateClose = function () { if (!SP.gate) return; SP.gate = false; SP.phase = ''; SP.errAt = ''; paint(); };
  w.spBegin = function () { SP.phase = ''; SP.dir = 1; paint(); };
  w.spLater = function () { w.spGateClose(); if (w.sdTab) w.sdTab('home'); };
  w.spFinish = function () { w.spGateClose(); if (w.sdTab) w.sdTab('home'); };
  // keyboard: Enter = Next (in the form), A–E = answer
  d.addEventListener('keydown', function (e) {
    if (!SP.gate || SP.phase || !SP.q || e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target, typing = t && /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName);
    if (e.key == 'Enter' && typing) { e.preventDefault(); w.spGo(1); return; }
    if (typing) return;
    var s = steps()[SP.step], k = String(e.key || '').toLowerCase(), i = 'abcde'.indexOf(k);
    if (s.t == 'rate' && /^[1-5]$/.test(k)) return w.spPick('r', +k);
    if (i < 0 || k.length != 1) return;
    if (s.t == 'q' && i < s.q.options.length) w.spPick('q', i);
    else if (s.t == 'profile' && i < s.p.options.length) w.spPick('p', i);
  });

  /* ---------- the skill report ---------- */
  function pkName(code) { var P = (SP.mine && SP.mine.packages) || [], p = P.filter(function (x) { return x.packageCode == code; })[0]; return p ? p.name : String(code || '').replace(/^./, function (c) { return c.toUpperCase(); }); }
  function report(R) {
    var ring = 'background:conic-gradient(#0b3272 ' + (R.overallPercent * 3.6) + 'deg,#e7edf5 0)';
    var areas = R.scores.map(function (s) {
      return '<div class="sparea"><span class="ic">' + (s.icon || '🎯') + '</span><div class="x"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><b>' + esc(s.title) + '</b>' + badge(s.level) + '</div>' +
        '<div class="bar"><i style="width:' + s.percent + '%"></i></div><span class="meta" style="font-size:12.5px">' + s.percent + '% · ' + s.correct + ' of ' + s.total + ' right · self-rating ' + s.selfRating + '/5</span></div></div>';
    }).join('');
    var weak = R.scores.slice().sort(function (a, b) { return a.percent - b.percent; })[0];
    var courses = (R.recommendedCourses || []).map(function (c) {
      var cc = w.cf ? w.cf(c.courseNumber) : null;
      return '<div class="card" role="button" tabindex="0" onclick="spGateClose();show(' + c.courseNumber + ')"><div style="font-size:26px">' + (cc && cc.e ? cc.e : '📘') + '</div><b>' + esc(c.title) + '</b>' +
        (c.fee ? '<div class="meta" style="margin-top:4px">' + rs(c.fee) + ' alone</div>' : '') + '</div>';
    }).join('');
    var p = R.profile || {};
    return '<div class="sdsh"><div><h3 style="margin:0">Your skill report</h3><p class="meta" style="margin:4px 0 0" data-keep>Taken on ' + (dt(R.createdAt) || dt(Date.now())) + (p.goal ? ' · Goal: ' + esc(p.goal) : '') + '</p></div>' + '</div>' +
      '<div class="sprep"><div class="card" style="text-align:center;margin:0"><div class="spring" style="' + ring + '"><div><b>' + R.overallPercent + '%</b><span class="meta" style="font-size:12px">overall</span></div></div>' + badge(R.overallLevel) +
      '<p class="meta" style="margin:12px 0 0;font-size:13.5px">' + (weak ? 'Focus first on <b>' + esc(weak.title) + '</b>.' : '') + (p.hours ? '<br>With ' + esc(p.hours) + ' a week, take one course at a time.' : '') + '</p></div>' +
      '<div class="card" style="margin:0"><h4 style="margin:0 0 4px">Skills by area</h4>' + areas + '</div></div>' +
      (courses ? '<h3 class="sds" style="margin-top:26px">Recommended courses for you</h3><div class="sprc">' + courses + '</div>' : '') +
      '<div class="sphome" style="margin-top:22px"><span class="ic">📦</span><div class="x"><b>Suggested package: ' + esc(pkName(R.recommendedPackage)) + '</b><div class="meta">Covers the ' + (R.recommendedCourses || []).length + ' courses above for one year.</div></div>' +
      '<button type="button" class="btn" onclick="spGateClose();sdTab(\'plans\')">See packages →</button></div>';
  }
  w.spAssess = function () {
    who();
    if (SP.taking) return wizard();
    loadReport(); loadMine();
    if (SP.report === undefined) return '<p class="meta">Loading your skill report…</p>';
    if (!SP.report && !SP.reportOk) return '<div class="spw"><div class="spq spoff"><span class="ic">🛠️</span><h2>Skill assessment unavailable</h2><p class="meta">' + esc(offWhy(SP.offStatus)) + '</p></div></div>';
    if (SP.report) return report(SP.report);
    return '<div class="spw"><div class="spq" style="text-align:center"><div style="font-size:48px">🎯</div><h2 style="margin:8px 0">Find your skill level in 5 minutes</h2>' +
      '<p class="meta" style="max-width:520px;margin:0 auto 18px">Answer a few questions about you and the skills you want. You get a skill report with your level in each area, the InGage courses that fit you, and the package that suits you best.</p>' +
      '<div class="xs" style="justify-content:center;margin:0 0 18px"><span>1. Your details</span><span>2. About you</span><span>3. Skill questions</span><span>4. Skill report</span></div>' +
      '<button type="button" class="btn" onclick="spStart()">Start the assessment →</button><p class="meta" style="margin:12px 0 0">You can take it once, so take your time.</p></div></div>';
  };
  // the card on the dashboard home
  w.spHomeCard = function () {
    who();
    loadReport();
    var R = SP.report;
    if (R === undefined || (!R && !SP.reportOk)) return ''; // the server cannot say (e.g. not updated yet): no start card
    if (!R) return '<div class="sphome"><span class="ic">🎯</span><div class="x"><b>Take your free skill assessment</b><div class="meta">5 minutes · get your skill report and the courses that fit you.</div></div><button type="button" class="btn" onclick="spStart()">Start →</button></div>';
    return '<div class="sphome"><span class="ic">📊</span><div class="x"><b>Your skill level: ' + R.overallPercent + '%</b> ' + badge(R.overallLevel) + '<div class="meta">' + R.scores.map(function (s) { return esc(s.title) + ' ' + s.percent + '%'; }).join(' · ') + '</div></div>' +
      '<button type="button" class="btn o" onclick="sdTab(\'skills\')">View report</button></div>';
  };

  /* ---------- Packages ---------- */
  function owned() { var e = w.myE ? w.myE() : {}; return Object.keys(e).map(Number); }
  function activeView(A) {
    var used = (A.coursesUnlocked || []).length, all = A.courseLimit == null, left = all ? null : Math.max(0, A.courseLimit - used), mine = owned();
    var V = (w.cxVis ? w.cxVis() : w.C || []).filter(function (c) { return !c.hid && !c.soon && +c.f > 0; });
    var list = V.filter(function (c) { return mine.indexOf(+c.i) < 0; }).map(function (c) {
      return '<div class="spcl"><div><b>' + esc(c.t) + '</b><div class="meta">' + esc(w.catOf ? w.catOf(c) : c.d) + ' · ' + rs(c.f) + ' alone</div></div>' +
        (all || left > 0 ? '<button type="button" class="btn hbsm" onclick="spUnlock(' + c.i + ')">Open course</button>' : '') + '</div>';
    }).join('');
    return '<div class="spact"><small style="opacity:.85">Your package</small><h2>' + esc(A.packageName) + ' · ' + (all ? 'all courses' : A.courseLimit + ' course' + (A.courseLimit == 1 ? '' : 's')) + '</h2>' +
      '<p class="meta" style="margin:0" data-keep>Valid till <b style="color:#fff">' + dt(A.endsOn) + '</b> · ' + (all ? used + ' opened' : used + ' of ' + A.courseLimit + ' opened · ' + left + ' left') + (A.invoiceNumber ? ' · Invoice ' + esc(A.invoiceNumber) : '') + '</p></div>' +
      (all || left > 0 ? '<h3 class="sds">Choose a course to open</h3><div class="card" style="margin:0 0 18px">' + (list || '<p class="meta" style="margin:0">You already have every course. 🎉</p>') + '</div>'
        : '<div class="card" style="margin:0 0 18px"><b>All ' + A.courseLimit + ' courses of your package are open.</b><p class="meta" style="margin:6px 0 0">Choose a bigger package below to open more courses.</p></div>');
  }
  w.spPlans = function () {
    who();
    loadMine(); loadReport();
    var M = SP.mine;
    if (M === undefined) return '<p class="meta">Loading packages…</p>';
    if (!M || !M.packages) return '<div class="spw"><div class="spq spoff"><span class="ic">🛠️</span><h2>Packages unavailable</h2><p class="meta">' + esc(SP.mineStatus == 404 ? 'Packages are not available yet. Why: the InGage server has not been updated with them. Please try again later.' : offWhy(SP.mineStatus).replace('The skill assessment', 'Packages').replace('could not open', 'could not load')) + '</p></div></div>';
    var rec = SP.report && SP.report.recommendedPackage, A = M.active, pend = (M.subscriptions || []).filter(function (s) { return s.status == 'pending'; })[0];
    var cards = M.packages.map(function (p) {
      var isRec = p.packageCode == rec, n = p.courseLimit == null ? 'All courses (unlimited)' : p.courseLimit + ' course' + (p.courseLimit == 1 ? '' : 's');
      return '<div class="pk' + (isRec ? ' rec' : '') + '">' + (isRec ? '<span class="sptag">Best for you</span>' : '') + '<span class="dot" style="background:' + esc(p.color || '#0b3272') + '"></span><h3>' + esc(p.name) + '</h3>' +
        '<div class="pr">' + rs(p.price) + ' <small>/ year</small></div><ul><li>' + n + '</li><li>1 year access</li><li>Certificates &amp; projects</li><li>Internship &amp; placement support</li></ul>' +
        '<button type="button" class="btn' + (isRec ? '' : ' o') + '" onclick="spBuy(\'' + esc(p.packageCode) + '\')"' + (pend ? ' disabled' : '') + '>Choose ' + esc(p.name) + '</button></div>';
    }).join('');
    var hist = (M.subscriptions || []).map(function (s) {
      var st = { active: '<span class="qst ok">Active</span>', pending: '<span class="qst pend">Under verification</span>', rejected: '<span class="qst rej">Rejected</span>', expired: '<span class="qst">Expired</span>' }[s.status] || esc(s.status);
      return '<div class="spcl"><div><b>' + esc(s.packageName) + '</b> · ' + rs(s.amountPaid || s.price) + '<div class="meta">' + dt(s.createdAt) + ' · ' + esc(s.paymentMethod || '') + (s.paymentReference ? ' · ' + esc(s.paymentReference) : '') + '</div></div>' + st + '</div>';
    }).join('');
    return (A ? activeView(A) : '<div class="sdsh"><div><h3 style="margin:0">Yearly packages</h3><p class="meta" style="margin:4px 0 0">One payment, many courses: open the courses you choose, any time during the year.</p></div>' +
        (SP.report || !SP.reportOk ? '' : '<button type="button" class="lk" onclick="spStart()">Not sure? Take the skill assessment →</button>') + '</div>') +
      (pend ? '<div class="card" style="margin:0 0 16px;border-color:#f3d48b;background:#fffaf0"><b>⏳ ' + esc(pend.packageName) + ' package: payment under verification</b><p class="meta" style="margin:6px 0 0">UTR ' + esc(pend.paymentReference || '') + '. Your package starts as soon as our team confirms the payment, usually within a few working hours.</p></div>' : '') +
      (A ? '<h3 class="sds">Upgrade or renew</h3>' : '') + '<div class="sppk">' + cards + '</div>' +
      (hist ? '<h3 class="sds" style="margin-top:26px">My package payments</h3><div class="card" style="margin:0" data-keep>' + hist + '</div>' : '');
  };

  // pay for a package: Scan QR (when set up), otherwise CCAvenue
  w.spBuy = function (code) {
    var P = (SP.mine && SP.mine.packages) || [], p = P.filter(function (x) { return x.packageCode == code; })[0];
    if (!p || !w.Swal) return;
    var useQr = w.qrOn && w.qrOn();
    // online: CCAvenue (UPI, cards, net banking); when it cannot start, the learner is told why
    var online = function () {
      if (!w.payCheckout) return w.Swal.fire({ icon: 'error', title: 'Online payment unavailable', text: 'Online payment could not start. Why: the payment page did not load. Please refresh the page and try again.' });
      w.payCheckout({ amount: p.price, title: p.name + ' package · 1 year', packageCode: p.packageCode, email: w.US && w.US.email }, function (err) {
        if (err && err != 'cancelled') w.Swal.fire({ icon: 'error', title: /not available|could not start/.test(String(err)) ? 'Online payment unavailable' : 'Payment could not start', text: String(err), confirmButtonText: 'OK' });
      });
    };
    if (!useQr) {
      return w.Swal.fire({ title: p.name + ' package', html: 'Pay <b>' + rs(p.price) + '</b> for one year (' + (p.courseLimit == null ? 'all courses' : p.courseLimit + ' course' + (p.courseLimit == 1 ? '' : 's')) + ').', showCancelButton: true, confirmButtonText: 'Pay online →' }).then(function (r) {
        if (r.isConfirmed) online();
      });
    }
    var u = (w.CFG && w.CFG.upi) || {}, pic = w.qrPic ? w.qrPic() : '', id = String(u.id || '').trim();
    var link = id ? 'upi://pay?pa=' + id + '&pn=' + encodeURIComponent(u.name || 'ingage EduTech') + '&am=' + Number(p.price).toFixed(2) + '&cu=INR&tn=' + encodeURIComponent(('ingage ' + p.name + ' package').slice(0, 50)) : '';
    w.Swal.fire({
      title: p.name + ' package · ' + rs(p.price),
      html: '<div class="spqr"><div class="qrc" id="spqrbox">' + (pic ? '<img src="' + esc(pic) + '" alt="UPI QR code">' : 'Loading QR…') + '</div><div style="flex:1;min-width:200px;font-size:14px">' +
        '<ol style="margin:0 0 10px;padding-left:18px;line-height:1.6"><li>Open GPay, PhonePe, Paytm or any UPI app.</li><li>Scan the QR' + (pic ? ' and enter <b>' + rs(p.price) + '</b>' : '') + '.</li><li>Copy the 12-digit UTR and paste it below.</li></ol>' +
        (id ? '<div class="meta">UPI ID: <b>' + esc(id) + '</b></div>' : '') + '</div></div>' +
        '<label for="sputr" style="display:block;text-align:left;margin:14px 0 4px;font-weight:600">UPI transaction ID (UTR)</label><input id="sputr" class="swal2-input" style="margin:0;width:100%" inputmode="numeric" maxlength="14" autocomplete="off" placeholder="12-digit UTR">' +
        '<p class="meta" style="font-size:12.5px;text-align:left;margin:8px 0 0">Your package starts after our team confirms the payment.</p>',
      width: 'min(620px,96vw)', showCancelButton: true, confirmButtonText: 'Submit for verification', focusConfirm: false,
      showDenyButton: true, denyButtonText: '💳 Pay online instead', denyButtonColor: '#0b3272', // UPI / card / net banking on CCAvenue
      didOpen: function () {
        if (pic || !link) return;
        var draw = function () { var b = $('spqrbox'); if (!b || !w.QRCode) return; b.innerHTML = ''; try { new w.QRCode(b, { text: link, width: 186, height: 186, correctLevel: w.QRCode.CorrectLevel.M }); } catch (e) { b.textContent = 'Pay to the UPI ID shown here.'; } };
        if (w.QRCode) draw(); else if (w.lsd) w.lsd('https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js', draw, function () { var b = $('spqrbox'); if (b) b.textContent = 'Pay to the UPI ID shown here.'; });
      },
      preConfirm: function () {
        var utr = String(($('sputr') || {}).value || '').replace(/\s/g, '');
        if (!/^\d{12}$/.test(utr)) { w.Swal.showValidationMessage('Enter the 12-digit UPI transaction ID (UTR) from your payment app.'); return false; }
        return new Promise(function (ok) {
          client(function (c) {
            c.packages.qr({ packageCode: p.packageCode, upiReference: utr, billing: { name: (w.US && w.US.name) || '' } }).then(function (r) {
              if (r.error) { w.Swal.showValidationMessage(r.error.message || 'Could not submit. Please try again.'); return ok(false); }
              ok(r.data);
            }, function () { w.Swal.showValidationMessage('No connection. Please try again.'); ok(false); });
          });
        });
      }
    }).then(function (r) {
      if (r.isDenied) return online();
      if (!r.isConfirmed) return;
      loadMine(true);
      w.Swal.fire({ icon: 'info', title: 'Payment under verification ⏳', html: 'We received your UTR for the <b>' + esc(p.name) + '</b> package.<br>It starts as soon as our team confirms the payment.' });
    });
  };

  // open a course with the active package
  w.spUnlock = function (n) {
    var c = w.cf ? w.cf(n) : null, A = SP.mine && SP.mine.active; if (!c || !A || !w.Swal) return;
    var left = A.courseLimit == null ? '' : ' You will have ' + (A.courseLimit - (A.coursesUnlocked || []).length - 1) + ' left.';
    w.Swal.fire({ title: 'Open this course?', html: '<b>' + esc(c.t) + '</b> opens with your ' + esc(A.packageName) + ' package.' + left, showCancelButton: true, confirmButtonText: 'Open course' }).then(function (q) {
      if (!q.isConfirmed) return;
      client(function (cl) {
        cl.packages.unlock(n).then(function (r) {
          if (r.error) return w.Swal.fire({ icon: 'error', title: 'Could not open the course', text: r.error.message || 'Please try again.' });
          // the enrolment is on the server already; show it here at once (as a verified payment does)
          var em = w.US.email, all = w.enr ? w.enr() : {}, me = all[em] = all[em] || {};
          me[n] = { txn: A.paymentReference || A.id, inv: A.invoiceNumber || '', date: new Date().toLocaleDateString('en-IN'), amt: 0, list: c.f, cp: '', pm: 'Package · ' + A.packageName, done: [] };
          if (w.sv) w.sv('sf_enr', all);
          SP.mine.active = r.data.subscription;
          w.Swal.fire({ icon: 'success', title: 'Course opened 🎉', text: c.t + ' is now in My Courses.', confirmButtonText: 'Start learning' }).then(function () { if (w.sdOpen) w.sdOpen(n); });
          redraw();
        }, function () { w.Swal.fire({ icon: 'error', title: 'No connection', text: 'Please try again.' }); });
      });
    });
  };
})(window);
