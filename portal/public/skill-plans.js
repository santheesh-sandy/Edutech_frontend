/* ingage EduTech – Skill assessment → skill report → yearly packages (student dashboard, signed-in learners).
 *   Skill Assessment  one question at a time: personal details, about you (3), career role, interests (1–3), work style
 *                     (3), a self-rating for each skill area of the role, then an adaptive technical round: the server
 *                     sends one question at a time, harder after a right answer and easier after a wrong one (the right
 *                     answers never reach this page). It keeps everything in MongoDB (skillAssessments …); the skill-gap
 *                     report, courses and suggested package show here and on the dashboard home.
 *   Packages          Bronze, Silver, Gold, Platinum for one year, each with a skill credit (subscriptionPackages). Paid by Scan QR (Admin → QR payments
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
  var SP = { q: null, step: 0, prof: {}, role: '', interests: [], ws: {}, rate: {}, att: null, report: undefined, mine: undefined, busy: false, err: '', taking: false };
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
    '.sprecb{display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin:0 0 18px;padding:14px 18px;border-radius:16px;border:1px solid #cfe3b5;background:linear-gradient(135deg,#f4faec,#eef5ff)}.sprecb .ic{font-size:30px}.sprecb .x{flex:1;min-width:220px}.sprecb small{color:#64748b;font-size:12px;display:block}.sprecb b{display:block;color:#0b3272;margin:1px 0 6px}.sprecb .ch{display:flex;flex-wrap:wrap;gap:6px}.sprecb .ch button{border:1px solid #c7d6ee;background:#fff;color:#0f1f3d;border-radius:99px;padding:5px 12px;font:inherit;font-size:13px;font-weight:600;cursor:pointer}.sprecb .ch button:hover{border-color:#8cc63f}.sprecb .pk1{text-align:right}.sprecb .pk1 b{font-size:18px}' +
    '.sprc{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}.sprc .card{cursor:pointer;margin:0}.sprc .card:hover{border-color:#8cc63f}' +
    '.sppk{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:14px}' +
    '.sppk .pk{position:relative;background:#fff;border:1.5px solid #e2e8f0;border-radius:18px;padding:20px 18px;display:flex;flex-direction:column;gap:8px}' +
    '.sppk .pk.rec{border-color:#0b3272;box-shadow:0 8px 26px rgba(11,50,114,.12)}.sppk .pk .sptag{position:absolute;top:-11px;left:16px;background:#0b3272;color:#fff;font-size:11.5px;font-weight:700;padding:3px 10px;border-radius:99px}' +
    '.sppk .pk .dot{width:34px;height:34px;border-radius:50%}.sppk .pk h3{margin:2px 0 0;font-size:19px}.sppk .pk .pr{font-size:26px;font-weight:800;color:#0f1f3d}.sppk .pk .pr small{font-size:13px;font-weight:500;color:#64748b}' +
    '.spcr{display:grid;gap:4px;padding:9px 11px;border-radius:12px;background:#f3f8ec;font-size:13px;color:#3f6d10}.spcr span{display:flex;justify-content:space-between;gap:8px}.spcr b{color:#0f1f3d}' +
    '.pk .sprc{margin:10px 0 0;padding:9px 11px;border-radius:12px;border:1px solid #dbe4f3;background:#f6f9ff;font-size:13px;color:#15428f}.pk .sprc b{display:block;margin:0 0 4px;font-size:12px;letter-spacing:.02em}.pk .sprc{display:block!important;grid-template-columns:none!important}.pk .sprc ul{width:auto!important;margin:0!important;padding:0 0 0 16px!important;color:#0f1f3d;list-style:disc}.pk .sprc li{margin:2px 0!important;padding:0!important;overflow-wrap:anywhere}.pk .sprc li::before{content:none!important;display:none!important}.pk .sprc small{display:block;margin-top:4px;color:#64748b}' +
    '.pk .pr s{margin-left:6px;font-size:.55em;font-weight:600;color:#94a3b8}.spcr .eff{margin-top:3px;padding-top:6px;border-top:1px dashed #c9dcae;font-weight:700}.spnote{margin:12px 0 0;padding:10px 14px;border-radius:12px;background:#f5f3ff;border:1px solid #e4defc;color:#334155;font-size:13.5px}' +
    '.sppickl{max-height:min(52vh,440px);overflow:auto;text-align:left;border:1px solid #e2e8f0;border-radius:14px;padding:4px 12px}.sppickl h4{margin:12px 0 6px;font-size:13px;text-transform:uppercase;letter-spacing:.03em;color:#64748b}' +
    '.swal2-html-container .sppick,.sppick{display:flex;gap:12px;align-items:flex-start;padding:10px 4px;margin:0;text-transform:none;letter-spacing:normal;font-weight:400;color:#0f1f3d;border-bottom:1px solid #eef2f7;cursor:pointer}.sppick:last-child{border:0}.sppick input{margin-top:4px;width:18px;height:18px;flex:none}' +
    '.sppick .x{display:flex;flex-direction:column;align-items:flex-start;gap:3px;font-size:14.5px;text-transform:none}.sppick .x b{font-weight:650}.sppick .meta{font-size:12.5px;text-transform:none;letter-spacing:normal;font-weight:400}.sppick input:disabled+.x{opacity:.5}' +
    '.sptag2{display:inline-block;width:auto;align-self:flex-start;text-transform:none;letter-spacing:normal;background:#e6f4d7;color:#3f6d10;font-size:11px;font-weight:700;padding:1px 8px;border-radius:99px}.sppickn{margin:0 0 8px;font-weight:700;font-size:13px;color:#0b3272;text-align:left}' +
    '.sppgg{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:20px;align-items:start}.sppgl{max-height:none;background:#fff}.sppgs{position:sticky;top:90px;margin:0}.sppe{color:#b42318;font-size:13px;margin:0 0 8px;min-height:0}.sppe:empty{display:none}@media(max-width:860px){.sppgg{grid-template-columns:1fr}.sppgs{position:static}}' +
    '.sppbarw{position:sticky;top:64px;z-index:2;background:#f4f7fc;padding:0 0 10px}.spptop{display:flex;align-items:center;gap:12px;margin:0 0 10px}.spptop .sppickn{margin:0;white-space:nowrap}.sppprog{flex:1;height:8px;border-radius:99px;background:#e2e8f0;overflow:hidden}.sppprog i{display:block;height:100%;background:linear-gradient(90deg,#8cc63f,#2e7d32);border-radius:99px;transition:width .25s}' +
    '.sppfil{display:flex;gap:8px;flex-wrap:wrap}.sppfil input,.sppfil select{flex:1 1 220px;min-width:0;padding:10px 12px;border:1px solid #cbd5e1;border-radius:10px;font:inherit;font-size:14px;background:#fff}.sppfil select{flex:0 1 240px}' +
    '.sppgl{border:0;padding:0;background:transparent}.sppsec{margin:0 0 14px}.sppsec h4{margin:6px 0 8px}.sppsec h4 small{font-weight:500;text-transform:none;letter-spacing:normal;color:#94a3b8;margin-left:4px}.sppgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px}' +
    '.sppgrid .sppick{position:relative;border:1.5px solid #e2e8f0;border-radius:12px;background:#fff;padding:12px 36px 12px 12px;margin:0;transition:border-color .15s,box-shadow .15s}.sppgrid .sppick:last-child{border:1.5px solid #e2e8f0}.sppgrid .sppick:hover{border-color:#94a3b8;box-shadow:0 2px 8px rgba(15,31,61,.06)}' +
    '.sppgrid .sppick.rec{border-left:4px solid #8cc63f}.sppgrid .sppick.on{border-color:#0b3272;background:#f1f6ff;box-shadow:0 0 0 1px #0b3272 inset}.sppgrid .sppick input{position:absolute;opacity:0;pointer-events:none}.sppgrid .sppick input:focus-visible~.sppok{outline:2px solid #0b3272;outline-offset:2px}' +
    '.sppok{position:absolute;top:10px;right:10px;width:20px;height:20px;border-radius:50%;border:1.5px solid #cbd5e1;display:grid;place-items:center;font-size:12px;font-weight:800;color:transparent;background:#fff}.sppick.on .sppok{background:#0b3272;border-color:#0b3272;color:#fff}.sppickl.full .sppick:not(.on){opacity:.72}.sppickl.full .sppick:not(.on):hover{opacity:1}' +
    '.spph{margin:12px 0 6px;font-size:13px;text-transform:uppercase;letter-spacing:.03em;color:#64748b}.sppsel{margin:0 0 6px;padding:0;list-style:none;counter-reset:pp}.sppsel li{display:flex;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid #eef2f7;font-size:13.5px;counter-increment:pp}.sppsel li:before{content:counter(pp);flex:none;width:20px;height:20px;border-radius:50%;background:#e6f4d7;color:#3f6d10;font-size:11px;font-weight:800;display:grid;place-items:center}.sppsel li span{flex:1;min-width:0}' +
    '.sppx{flex:none;border:0;background:#f1f5f9;color:#475569;width:24px;height:24px;border-radius:50%;cursor:pointer;font-size:15px;line-height:1}.sppx:hover{background:#fee2e2;color:#b42318}.sppleft,.sppempty{font-size:12.5px;margin:4px 0 8px}.sppnone{text-align:center;padding:20px}@media(max-width:860px){.sppbarw{top:56px}}' +
    '.spmirp{display:block;font-size:14px;font-weight:500;color:#475569;margin-top:8px;line-height:1.45}.admi{display:inline-block;margin-top:4px;font-size:11.5px;font-weight:700;padding:1px 8px;border-radius:99px}.admi.y{background:#e6f4d7;color:#3f6d10}.admi.n{background:#f1f5f9;color:#64748b}' +
    '.sppk .pk ul{margin:2px 0 8px;padding-left:18px;font-size:13.5px;line-height:1.6;color:#334155}.sppk .pk .btn{margin-top:auto;text-align:center}' +
    '.spact{background:linear-gradient(135deg,#0b3272,#1f5fbf);color:#fff;border-radius:18px;padding:22px;margin:0 0 18px}.spact h2{margin:0 0 4px;color:#fff!important}.spact .meta{color:#dbe6f7}' +
    '.spcl{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid #eef2f7}.spcl:last-child{border:0}' +
    '.sphome{display:flex;gap:14px;align-items:center;background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:16px 18px;margin:0 0 16px}.sphome .ic{font-size:30px}.sphome .x{flex:1}' +
    '.spqr{display:flex;gap:14px;flex-wrap:wrap;align-items:flex-start;text-align:left}.spqr .qrc{width:200px;height:200px;flex:none;border:1px solid #dfe6ee;border-radius:12px;padding:6px;display:flex;align-items:center;justify-content:center;font-size:13px;color:#55606e;text-align:center}' +
    '.spqr .qrc img,.spqr .qrc canvas{width:186px!important;height:186px!important}' +
    /* the pre-assessment page (full screen after sign-in): one friendly question per screen, 3D motion */
    'html.spnoscroll,html.spnoscroll body{overflow:hidden}' +
    '#spgate{position:fixed;inset:0;z-index:9000;overflow:auto;background:radial-gradient(1100px 650px at 85% -10%,#e2f1cf 0,transparent 60%),radial-gradient(900px 650px at -10% 110%,#d6e4ff 0,transparent 60%),#f4f7fc;color:#0f1f3d;-webkit-overflow-scrolling:touch}' +
    '.spgbg{position:fixed;inset:0;pointer-events:none;overflow:hidden;perspective:900px}' +
    '.spgbg .o{position:absolute;border-radius:50%;filter:blur(60px);opacity:.42;animation:spfloat 16s ease-in-out infinite alternate}' +
    '.spgbg .o1{width:420px;height:420px;background:#8cc63f;top:-150px;right:-100px}.spgbg .o2{width:380px;height:380px;background:#3d7be0;bottom:-170px;left:18%;animation-duration:21s}' +
    '@keyframes spfloat{to{transform:translate(40px,30px) scale(1.15)}}' +
    '.spcube{--h:35px;position:absolute;width:70px;height:70px;transform-style:preserve-3d;animation:spspin3 18s linear infinite}' +
    '.spcube b{position:absolute;inset:0;border:1.5px solid rgba(11,50,114,.25);background:rgba(255,255,255,.35);border-radius:12px}' +
    '.spcube b:nth-child(1),.sphero3 b:nth-child(1){transform:translateZ(var(--h))}.spcube b:nth-child(2),.sphero3 b:nth-child(2){transform:rotateY(180deg) translateZ(var(--h))}' +
    '.spcube b:nth-child(3),.sphero3 b:nth-child(3){transform:rotateY(90deg) translateZ(var(--h))}.spcube b:nth-child(4),.sphero3 b:nth-child(4){transform:rotateY(-90deg) translateZ(var(--h))}' +
    '.spcube b:nth-child(5),.sphero3 b:nth-child(5){transform:rotateX(90deg) translateZ(var(--h))}.spcube b:nth-child(6),.sphero3 b:nth-child(6){transform:rotateX(-90deg) translateZ(var(--h))}' +
    '.spcube.c1{top:16%;left:5%}.spcube.c2{--h:23px;width:46px;height:46px;bottom:12%;right:6%;animation-duration:13s;animation-direction:reverse}.spcube.c2 b{border-color:rgba(140,198,63,.55)}' +
    '.spgbg .spring3{position:absolute;top:60%;left:7%;width:110px;height:110px;border-radius:50%;border:10px solid rgba(61,123,224,.16);animation:sptorus 11s linear infinite}' +
    '@keyframes spspin3{to{transform:rotateX(360deg) rotateY(720deg)}}@keyframes sptorus{to{transform:rotateX(360deg) rotateY(180deg)}}' +
    '.spgw{position:relative;min-height:100%;display:flex;flex-direction:column;align-items:center;padding:18px clamp(14px,4vw,40px) 36px;box-sizing:border-box}' +
    '.sphead{width:100%;max-width:820px;display:flex;align-items:center;gap:18px;margin:0 0 14px;min-height:40px}' +
    '.spgl{font-weight:800;font-size:19px;color:#6aa52b;white-space:nowrap}.spgl b{color:#0b3272}' +
    '.spprog{flex:1;min-width:0}.spprog .t{display:flex;justify-content:space-between;gap:10px;font-size:12.5px;font-weight:700;color:#475569;margin:0 0 7px}' +
    '.spprog .tr{position:relative;height:10px;background:#fff;border-radius:99px;box-shadow:inset 0 0 0 1px #dfe6ef}' +
    '.spprog .tr i{position:absolute;left:0;top:0;bottom:0;border-radius:99px;background:linear-gradient(90deg,#8cc63f,#3d7be0,#0b3272);transition:width .6s cubic-bezier(.2,.8,.2,1)}' +
    '.spprog .tr em{position:absolute;top:50%;font-style:normal;font-size:20px;transform:translate(-50%,-58%) rotate(45deg);transition:left .6s cubic-bezier(.2,.8,.2,1);filter:drop-shadow(0 3px 4px rgba(0,0,0,.2))}' +
    '.spstage{width:100%;max-width:820px;perspective:1400px;flex:1;display:flex;flex-direction:column;justify-content:center}' +
    '.spgc{position:relative;background:rgba(255,255,255,.93);border-radius:28px;padding:clamp(22px,4vw,44px);box-shadow:0 30px 80px rgba(15,31,61,.12);border:1px solid #e6ecf5;box-sizing:border-box;transform-style:preserve-3d}' +
    '.sp3in{animation:sp3in .65s cubic-bezier(.2,.8,.2,1) both}.sp3back{animation:sp3back .65s cubic-bezier(.2,.8,.2,1) both}' +
    '@keyframes sp3in{from{opacity:0;transform:rotateY(-26deg) rotateX(6deg) translate3d(80px,10px,-180px)}}@keyframes sp3back{from{opacity:0;transform:rotateY(26deg) rotateX(6deg) translate3d(-80px,10px,-180px)}}' +
    '.spkick{display:inline-flex;align-items:center;gap:6px;padding:6px 13px;border-radius:99px;background:#eef4ff;color:#174f9c;font-weight:700;font-size:12.5px}' +
    '#spgate .spgc h2{font-size:clamp(22px,3.2vw,30px);line-height:1.3;margin:14px 0 20px}' +
    '.sphint{color:#64748b;margin:-12px 0 22px;font-size:14.5px;line-height:1.6}.spwel .sphint{margin:0 auto 26px}' +
    '.spfresh .spkick{animation:spup .5s .1s both}.spfresh h2{animation:spup .5s .18s both}.spfresh .sphint{animation:spup .5s .26s both}.spfresh .spans{animation:spup .5s .3s both}' +
    '.spfresh .spst{animation:spdrop .6s cubic-bezier(.2,.8,.2,1) both}' +
    '@keyframes spdrop{from{opacity:0;transform:perspective(700px) rotateX(-50deg) translateY(26px)}}' +
    '@keyframes spup{from{opacity:0;transform:translateY(16px)}}@keyframes sppop{50%{transform:scale(1.08)}}' +
    /* one field per screen */
    '#spgate .spbigin{width:100%;box-sizing:border-box;margin:0;padding:16px 18px;font-size:20px;font-weight:600;border:2px solid #d3dce8!important;border-radius:16px;background:#fff;transition:border-color .2s,box-shadow .2s}' +
    '#spgate .spbigin:focus{outline:none;border-color:#0b3272!important;box-shadow:0 0 0 5px rgba(11,50,114,.12)}' +
    '.spph{display:flex}.spph span{display:flex;align-items:center;padding:0 16px;border:2px solid #d3dce8;border-right:0;border-radius:16px 0 0 16px;background:#f5f8fc;font-weight:700;font-size:18px;color:#475569}#spgate .spph input{border-radius:0 16px 16px 0}' +
    '.spplace{display:grid;grid-template-columns:1fr 1fr;gap:14px}.spplace label{display:block;font-weight:700;font-size:13px;margin:0 0 6px;color:#334155}' +
    '#spgate .spplace select,#spgate .spplace input{width:100%;box-sizing:border-box;margin:0;padding:14px 16px;font-size:16px;border:2px solid #d3dce8!important;border-radius:14px;background:#fff}' +
    '#spgate .bad,#spgate .bad:focus{border-color:#d92d20!important;box-shadow:0 0 0 5px rgba(217,45,32,.12)!important;animation:spshake .36s}' +
    '@keyframes spshake{25%{transform:translateX(-7px)}75%{transform:translateX(7px)}}' +
    /* answers: 3D buttons that tilt with the mouse */
    '.sp3d{all:unset;box-sizing:border-box;cursor:pointer;position:relative;transform-style:preserve-3d;transform:perspective(700px) rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg));transition:transform .18s ease-out,box-shadow .2s,border-color .2s,background .2s,opacity .2s}' +
    '.sp3d:focus-visible{outline:3px solid #0b3272;outline-offset:3px}' +
    '.sptiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:14px}' +
    '.sptile{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:10px;min-height:130px;padding:18px 12px;border:2px solid #e2e8f0;border-radius:20px;background:linear-gradient(180deg,#fff,#f6f9ff);font-weight:650;font-size:14.5px;line-height:1.35;box-shadow:0 6px 0 #e3e9f2,0 10px 24px rgba(15,31,61,.06)}' +
    '.sptile .e{font-size:40px;line-height:1;transform:translateZ(30px);transition:transform .3s cubic-bezier(.3,1.6,.5,1)}' +
    '.sptile:hover{border-color:#8cc63f}.sptile:hover .e{transform:translateZ(44px) scale(1.15)}' +
    '.sptile .ck{position:absolute;top:10px;right:10px;width:24px;height:24px;border-radius:50%;background:#0b3272;color:#fff;font-size:13px;display:none;align-items:center;justify-content:center}' +
    '.spstack{display:grid;gap:12px}' +
    '.sprow{display:flex;align-items:center;gap:16px;padding:16px 20px;border:2px solid #e2e8f0;border-radius:18px;background:#fff;font-weight:650;font-size:15.5px;box-shadow:0 5px 0 #e3e9f2}' +
    '.sprow .e{font-size:30px;flex:none;transform:translateZ(24px)}.sprow .x{flex:1}.sprow .ar{opacity:0;transform:translateX(-8px);transition:all .2s;color:#0b3272;font-weight:800}' +
    '.sprow:hover{border-color:#8cc63f}.sprow:hover .ar{opacity:1;transform:none}' +
    '.spbars{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;height:230px}' +
    '.spbars .sp3d{display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:10px;height:100%;text-align:center;font-weight:700;font-size:13.5px}' +
    '.spbars .col{width:100%;border-radius:16px 16px 8px 8px;background:linear-gradient(180deg,#d7e5fb,#9dbcf0);box-shadow:inset 0 -7px 0 rgba(0,0,0,.08);transition:background .3s,box-shadow .3s;position:relative}' +
    '.spfresh .spbars .col{animation:spgrowh .9s cubic-bezier(.2,.8,.2,1) both}@keyframes spgrowh{from{height:0}}' +
    '.spbars .col span{position:absolute;top:10px;left:0;right:0;font-size:24px}' +
    '.spbars .sp3d:hover .col{background:linear-gradient(180deg,#dcefc6,#8cc63f)}' +
    '.spemo{display:grid;grid-template-columns:repeat(5,1fr);gap:10px}' +
    '.spemo .sp3d{display:flex;flex-direction:column;align-items:center;gap:8px;padding:16px 6px;border:2px solid #e2e8f0;border-radius:18px;background:#fff;font-weight:650;font-size:13px;text-align:center;box-shadow:0 5px 0 #e3e9f2}' +
    '.spemo .e{font-size:38px;line-height:1;transition:transform .3s cubic-bezier(.3,1.6,.5,1),filter .3s;filter:grayscale(.5)}' +
    '.spemo .sp3d:hover .e{transform:scale(1.2) translateY(-4px);filter:none}' +
    '.spmeter{height:12px;border-radius:99px;background:#eef2f7;margin:20px 0 0;overflow:hidden}.spmeter i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#f4b740,#8cc63f,#0b3272);transition:width .5s cubic-bezier(.2,.8,.2,1)}' +
    '.spgrid{display:grid;grid-template-columns:1fr 1fr;gap:14px}' +
    '.spgrid .sp3d{min-height:100px;padding:18px;border-radius:20px;color:#fff;font-weight:650;font-size:15px;line-height:1.45;display:flex;gap:12px;align-items:flex-start;box-shadow:0 7px 0 rgba(0,0,0,.18)}' +
    '.spgrid .sp3d:nth-child(1){background:linear-gradient(135deg,#3d7be0,#2556b0)}.spgrid .sp3d:nth-child(2){background:linear-gradient(135deg,#8b5cf6,#6438c9)}' +
    '.spgrid .sp3d:nth-child(3){background:linear-gradient(135deg,#0ea5a4,#0b7f7e)}.spgrid .sp3d:nth-child(4){background:linear-gradient(135deg,#f08c2e,#cf6a10)}' +
    '.spgrid .k{flex:none;width:30px;height:30px;border-radius:50%;background:rgba(255,255,255,.25);display:flex;align-items:center;justify-content:center;font-weight:800}' +
    '.spgrid.has .sp3d:not(.on){opacity:.5}.spgrid .sp3d:hover{box-shadow:0 10px 0 rgba(0,0,0,.18)}' +
    '.spbub{display:flex;flex-wrap:wrap;gap:14px;justify-content:center;padding:6px 0}' +
    '.spbub .sp3d{padding:15px 24px;border-radius:99px;border:2px solid #dfe6ee;background:#fff;font-weight:650;font-size:15px;box-shadow:0 5px 0 #e3e9f2;animation:spbob 3.2s ease-in-out infinite}' +
    '.spbub .k{display:none}.spbub .sp3d:hover{border-color:#8cc63f}@keyframes spbob{50%{translate:0 -6px}}' +
    '.spyears{display:flex;flex-wrap:wrap;gap:10px}' +
    '.spyr{padding:12px 18px;border:2px solid #dfe6ee;border-radius:14px;background:#fff;font-weight:700;font-size:16px;box-shadow:0 4px 0 #e3e9f2}.spyr:hover{border-color:#8cc63f}' +
    '.spidk{all:unset;cursor:pointer;display:inline-flex;gap:8px;align-items:center;margin:18px auto 0;padding:10px 18px;border-radius:99px;color:#475569;font-weight:650;font-size:14px;border:1.5px dashed #cbd5e1;transition:all .2s}.spidk:hover{border-color:#94a3b8;color:#0f1f3d}' +
    '.spidk.on{background:#fff7e6;border-color:#f4b740;color:#8a5a00}' +
    /* picked (after the entrance rules, so the flip wins) */
    '.sptile.on{border-color:#0b3272;background:linear-gradient(180deg,#f2f7ff,#e3edff);box-shadow:0 6px 0 #0b3272,0 14px 30px rgba(11,50,114,.18);animation:spflip .6s cubic-bezier(.2,.8,.2,1)}.sptile.on .ck{display:flex}' +
    '.sprow.on{border-color:#0b3272;background:#f2f7ff;box-shadow:0 5px 0 #0b3272;animation:sppop .35s}.sprow.on .ar{opacity:1;transform:none}' +
    '.spbars .on .col{background:linear-gradient(180deg,#3d7be0,#0b3272);box-shadow:0 12px 26px rgba(11,50,114,.3)}.spbars .on{color:#0b3272}' +
    '.spemo .on{border-color:#0b3272;background:#f2f7ff;box-shadow:0 5px 0 #0b3272}.spemo .on .e{filter:none;animation:spbounce .7s}' +
    '@keyframes spbounce{30%{transform:scale(1.7) translateY(-14px) rotate(-8deg)}60%{transform:scale(1.1)}100%{transform:scale(1.3) translateY(-6px)}}.spemo .on .e{transform:scale(1.3) translateY(-6px)}' +
    '.spgrid .on{animation:spflip .6s cubic-bezier(.2,.8,.2,1);box-shadow:0 0 0 4px #fff,0 0 0 7px #0b3272}' +
    '.spbub .on,.spyr.on{background:#0b3272;color:#fff;border-color:#0b3272;box-shadow:0 5px 0 #061d45}' +
    '.spo .sp3d.on{animation:sppop .35s}' +
    '@keyframes spflip{0%{transform:perspective(700px) rotateY(0)}50%{transform:perspective(700px) rotateY(180deg) scale(1.05)}100%{transform:perspective(700px) rotateY(360deg)}}' +
    '.splock{position:absolute;top:18px;right:18px;background:#e6f4d7;color:#3f6d10;font-weight:800;font-size:13px;padding:6px 13px;border-radius:99px;animation:sppop .35s;z-index:2}' +
    '.spnav{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:26px}.spnav .r{display:flex;gap:14px;align-items:center}' +
    '.spoff{text-align:center;padding:clamp(28px,5vw,48px)!important}.spoff .ic{font-size:54px;display:block;margin:0 0 8px}.spoff h2{margin:0 0 8px}.spoff p{max-width:460px;margin:0 auto 6px!important;line-height:1.6}' +
    '.spetop{margin:0 0 14px!important;padding:10px 14px;background:#fef3f2;border:1px solid #fecdca;border-radius:12px;animation:spup .3s both}.spkey{margin:14px 0 0;font-size:12px;color:#94a3b8;text-align:right;min-height:1em}' +
    /* welcome and "building your report": a spinning 3D cube */
    '.spwel{text-align:center}.spwel h1{font-size:clamp(26px,3.8vw,36px);margin:8px 0 10px}' +
    '.sphero3{--h:62px;width:124px;height:124px;margin:10px auto 26px;perspective:700px}' +
    '.sphero3 .cb{position:relative;width:100%;height:100%;transform-style:preserve-3d;animation:spspin3 16s linear infinite}.sphero3 .cb.fast{animation-duration:3.5s}' +
    '.sphero3 b{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:52px;border-radius:24px;background:linear-gradient(135deg,rgba(255,255,255,.95),rgba(226,237,255,.9));border:2px solid #c9d9f5;box-shadow:inset 0 0 30px rgba(61,123,224,.15)}' +
    '.spwave{font-size:1em;display:inline-block;transform-origin:70% 70%;animation:spwave 1.8s ease-in-out .4s 3}' +
    '@keyframes spwave{15%{transform:rotate(16deg)}30%{transform:rotate(-8deg)}45%{transform:rotate(14deg)}60%{transform:rotate(-4deg)}75%{transform:rotate(10deg)}}' +
    '.spbig{padding:15px 32px!important;font-size:16.5px!important;border-radius:16px!important}' +
    '.sppulse{animation:spbtn 2.2s ease-in-out 1.2s infinite}@keyframes spbtn{50%{transform:scale(1.05);box-shadow:0 12px 28px rgba(140,198,63,.45)}}' +
    '.spana{text-align:center;padding:40px 20px}' +
    '.spspin{width:88px;height:88px;margin:0 auto 20px;border-radius:50%;border:7px solid #e7edf5;border-top-color:#0b3272;border-right-color:#8cc63f;animation:sprot .9s linear infinite}' +
    '@keyframes sprot{to{transform:rotate(360deg)}}' +
    '.spana ul{list-style:none;padding:0;margin:20px auto 0;max-width:340px;text-align:left;display:grid;gap:12px}' +
    '.spana li{font-weight:600;animation:spup .45s both}.spana li:nth-child(1){animation-delay:.3s}.spana li:nth-child(2){animation-delay:1s}.spana li:nth-child(3){animation-delay:1.7s}' +
    '.spana li::before{content:"✓";display:inline-flex;width:24px;height:24px;border-radius:50%;background:#8cc63f;color:#fff;align-items:center;justify-content:center;margin-right:10px;font-size:13px}' +
    /* the report, fully animated */
    '.spgdone{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;margin:0 0 20px;animation:spup .5s both}.spgdone>div{display:flex;align-items:center;gap:14px}.spgdone h1{margin:0;font-size:clamp(21px,3vw,28px)}' +
    '.sptrophy{font-size:58px;display:inline-block;animation:sptro 1.3s cubic-bezier(.2,.8,.2,1) both,spbob 3s 1.4s ease-in-out infinite}' +
    '@keyframes sptro{0%{transform:perspective(500px) rotateY(-720deg) scale(.1);opacity:0}100%{transform:none;opacity:1}}' +
    '.spanim .sprep>*{animation:sp3in .8s cubic-bezier(.2,.8,.2,1) both}.spanim .sprep>*:nth-child(2){animation-delay:.2s}' +
    '.spanim .spring{position:relative;animation:spring3 1.1s cubic-bezier(.3,1.5,.5,1) .4s both}@keyframes spring3{from{transform:perspective(600px) rotateX(75deg) scale(.3);opacity:0}}' +
    '.spanim .spring::after{content:"";position:absolute;inset:-12px;border-radius:50%;border:2px dashed rgba(140,198,63,.7);animation:sprot 9s linear infinite}' +
    '.spanim .sprep .spb{animation:spstamp .55s cubic-bezier(.3,1.6,.5,1) 1.5s both}@keyframes spstamp{from{transform:scale(3) rotate(-14deg);opacity:0}}' +
    '.spanim .sparea{animation:spside .6s cubic-bezier(.2,.8,.2,1) both}@keyframes spside{from{opacity:0;transform:perspective(600px) translateX(50px) rotateY(-25deg)}}' +
    '.spanim .sparea:nth-child(2){animation-delay:.55s}.spanim .sparea:nth-child(3){animation-delay:.75s}.spanim .sparea:nth-child(4){animation-delay:.95s}' +
    '.spanim .sparea .bar i{animation:spgrow 1.4s cubic-bezier(.2,.8,.2,1) .9s both}@keyframes spgrow{from{width:0}}' +
    '.spanim .sds{animation:spup .5s 1.1s both}.spanim .sprc .card{animation:spdrop .7s cubic-bezier(.2,.8,.2,1) both;transition:transform .2s}.spanim .sprc .card:hover{transform:translateY(-4px) rotateX(4deg)}' +
    '.spanim .sprc .card:nth-child(1){animation-delay:1.2s}.spanim .sprc .card:nth-child(2){animation-delay:1.35s}.spanim .sprc .card:nth-child(3){animation-delay:1.5s}.spanim .sprc .card:nth-child(4){animation-delay:1.65s}.spanim .sprc .card:nth-child(n+5){animation-delay:1.8s}' +
    '.spanim .sphome{animation:spup .6s 1.9s both,spglow 2.6s 2.6s ease-in-out infinite}@keyframes spglow{50%{box-shadow:0 0 0 7px rgba(140,198,63,.25)}}' +
    '.spconf{position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:2}' +
    '.spconf i{position:absolute;top:-40px;font-style:normal;animation:spfall 3.2s ease-in forwards}' +
    '@keyframes spfall{to{transform:translateY(112vh) rotate(560deg);opacity:0}}' +
    /* adaptive technical round, skill-gap report and the suggested package */
    '.spdiff{display:inline-block;margin-left:8px;padding:3px 10px;border-radius:99px;font-size:11.5px;font-weight:800;letter-spacing:.03em;text-transform:uppercase;vertical-align:middle}' +
    '.spdiff.easy{background:#e6f4d7;color:#3f6d10}.spdiff.medium{background:#e3eefc;color:#174f9c}.spdiff.hard{background:#fde8e8;color:#9b1c1c}' +
    '.splocked{margin:16px 0 0;font-size:13px;color:#64748b;text-align:center}.spo .sp3d.wait{opacity:.55;pointer-events:none}' +
    '.sptiles.roles{grid-template-columns:repeat(auto-fill,minmax(170px,1fr))}.sptiles.roles .sptile{min-height:118px;font-size:13.5px}' +
    '.sparea .bar{position:relative;overflow:visible}.sparea .bar u{position:absolute;top:-4px;bottom:-4px;width:3px;margin-left:-1px;background:#f08c2e;border-radius:2px}' +
    '.sprole{display:flex;gap:14px;align-items:center;margin:0 0 18px;padding:16px 18px;border-radius:18px;background:linear-gradient(135deg,#0b3272,#1f5fbf);color:#fff}' +
    '.sprole .ic{font-size:34px}.sprole .x{flex:1;min-width:0}.sprole small{opacity:.85}.sprole b{display:block;font-size:17px}.sprole .rb{height:8px;border-radius:99px;background:rgba(255,255,255,.25);margin:8px 0 2px;overflow:hidden}.sprole .rb i{display:block;height:100%;background:#8cc63f;border-radius:99px}' +
    '.sprole .pc{font-size:28px;font-weight:800;white-space:nowrap}.spmirpr small{display:block}.spmans{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-top:1px solid #eef2f7}.spmans:first-of-type{border-top:0}.spmans b{text-align:right}' +
    '.spgaps{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}.spgap{background:#fff;border:1px solid #f3d6bf;border-left:5px solid #f08c2e;border-radius:14px;padding:14px 16px}' +
    '.spgap.ok{border-color:#cfe6b5;border-left-color:#8cc63f}.spgap h4{margin:0 0 4px;font-size:15px}.spgap .meta{font-size:12.5px}' +
    '.spchip{display:inline-block;margin:6px 6px 0 0;padding:3px 10px;border-radius:99px;background:#f1f5f9;color:#334155;font-size:12px;font-weight:600}' +
    '.sprc .why{margin-top:6px;font-size:12px;color:#3f6d10;font-weight:600}' +
    '.sppkg{margin-top:22px;border:2px solid #0b3272;border-radius:20px;background:#fff;overflow:hidden}.sppkg .hd{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:16px 18px;background:#f2f6fd}' +
    '.sppkg .hd h3{margin:0}.sppkg .bd{display:grid;grid-template-columns:1fr 1fr;gap:16px;padding:16px 18px}@media(max-width:700px){.sppkg .bd{grid-template-columns:1fr}}' +
    '.sppkg ul{margin:0;padding-left:18px;font-size:13.5px;line-height:1.6}.spfeat{list-style:none;padding:0!important}.spfeat li{display:flex;gap:6px}.spfeat li::before{content:"✓";color:#16a34a;font-weight:800}' +
    '.spfeat li small{color:#64748b;text-transform:uppercase;font-size:10.5px;letter-spacing:.03em;display:block}.spfeat li.no{opacity:.5}.spfeat li.no::before{content:"–";color:#94a3b8}' +
    '.sptips{margin-top:18px}.sptips li{margin:4px 0}' +
    '.sppk .pk{transition:transform .2s,box-shadow .2s,border-color .2s}.sppk .pk:hover,.sppk .pk:focus-within{transform:translateY(-4px);box-shadow:0 14px 34px rgba(15,31,61,.12);border-color:#8cc63f}' +
    '.sppk .pk .pkh{display:flex;gap:10px;align-items:center}.sppk .pk .pkh h3{margin:0}.sppk .pk .pkcr{font-size:12.5px;color:#3f6d10;font-weight:650;cursor:help}.sppk .pk .pkcr.on{display:grid;gap:2px;padding:8px 10px;border-radius:10px;background:#eef8e4;border:1px solid #cfe6b5}.sppk .pk .pkcr small{font-size:11px;font-weight:700;letter-spacing:.02em;color:#5b7f2e}.spcred{display:flex;gap:10px;align-items:center;margin:0 0 16px;padding:12px 14px;border-radius:14px;background:#eef8e4;border:1px solid #cfe6b5;color:#2f5a0b}.sppk .pk .pkn{font-size:13.5px;padding:8px 10px;border-radius:10px;background:#f2f6fd}' +
    '.pkmore{font-size:12.5px;margin:0 0 10px}.pkmore summary{cursor:pointer;color:#0b3272;font-weight:700;padding:4px 0;list-style:none}.pkmore summary::-webkit-details-marker{display:none}.pkmore summary::after{content:" ▾"}.pkmore[open] summary::after{content:" ▴"}' +
    '.sppk .pk .stg{display:inline-block;align-self:flex-start;padding:2px 10px;border-radius:99px;background:#f1f5f9;font-size:11.5px;font-weight:700;color:#334155}.sppk .pk .spfeat{font-size:12.5px;margin:2px 0 8px}' +
    '@media(max-width:640px){.sptiles{grid-template-columns:1fr 1fr;gap:10px}.sptile{min-height:112px;font-size:13.5px}.sptile .e{font-size:32px}.spemo{gap:6px}.spemo .sp3d{padding:12px 2px;font-size:11px}.spemo .e{font-size:28px}' +
    '.spgrid{grid-template-columns:1fr}.spplace{grid-template-columns:1fr}.spbars{height:190px;gap:8px}.spbars .sp3d{font-size:12px}.sphead .spgl{display:none}.spcube,.spgbg .spring3{display:none}.spgc{border-radius:22px}.spnav .btn{padding:10px 16px}.spkey{display:none}}' +
    '@media(prefers-reduced-motion:reduce){#spgate *,#spgate *::before,#spgate *::after{animation:none!important;transition:none!important}}';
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
  // the answers of one run of the assessment
  function freshRun() { SP.mirp = {}; SP.role = ''; SP.interests = []; SP.ws = {}; SP.rate = {}; SP.att = null; SP.tpick = null; SP.tbusy = false; SP.starting = false; }
  // a new sign-in starts fresh
  w.spReset = function () { SP.report = undefined; SP.reportOk = false; SP.mine = undefined; SP.q = null; SP.taking = false; SP.step = 0; SP.prof = {}; SP.per = null; freshRun(); SP.gate = false; SP.gateSeen = false; SP.phase = ''; };

  /* ---------- the pre-assessment: one friendly question per screen ----------
   * welcome → name → mobile → city → studies → college → batch year → gender → about you (3) → skills → for each skill
   * a self-rating and four questions (three different looks) → "building your report" → the animated report → dashboard */
  var THIS_YEAR = new Date().getFullYear();
  var FIELDS = ['name', 'phone', 'place', 'qual', 'org', 'year', 'gender'];
  var EMO = { mirpInterest: ['👍', '🙅'], qual: ['📘', '🔧', '🎓', '🏅', '🔬'], gender: ['👩', '👨', '🌈', '🤐'], stage: ['🎒', '🏫', '🎓', '💼', '🔄'], goal: ['💼', '🧑‍💻', '📈', '🏅', '🚀'], hours: ['🌱', '🌿', '🌳', '🔥'] };
  var LOOK = { stage: 'tiles', goal: 'stack', hours: 'bars', mirpInterest: 'tiles' };
  var ASK = { stage: ['🧭 About you', 'Which one sounds most like you right now?'], goal: ['🎯 Your goal', 'What’s the big thing you want from InGage?'], hours: ['⏳ Your time', 'How much time can you give each week?'],
    mirpInterest: ['🏭 MIRP', 'Are you interested in doing the Manufacturing Industry Readiness Program (MIRP)?<small class="spmirp">10 days · 7 modules + 3 practical days at a partner manufacturing facility · placement support with hiring partners</small>'] };
  // MIRP interested: these 4 questions instead of the rest, then the assessment is complete (Silver with the MIRP course)
  var MIRP_EMO = { mirpExperience: ['🏭', '🔍', '🌱'], mirpRole: ['🔩', '📏', '🛠️', '🤔'], mirpPractical: ['✅', '🚌', '🤔'], mirpStart: ['🚀', '📅', '🎓'] };
  var MIRP_ASK = { mirpExperience: '🏭 MIRP · Experience', mirpRole: '🏭 MIRP · Your job', mirpPractical: '🏭 MIRP · Practical days', mirpStart: '🏭 MIRP · Start' };
  var mirpOn = function () { return SP.prof.mirpInterest == 'Interested' && !!(SP.q && (SP.q.mirp || []).length); };
  var RATE = [['🌱', 'New to it'], ['🙂', 'Know the basics'], ['😊', 'Some practice'], ['😎', 'Confident'], ['🚀', 'Expert']];
  var KICK = ['⚡ Quick one', '🧩 Brain teaser', '🏁 Think fast', '💪 Last one'];
  function first() { return String((SP.per && SP.per.fullName) || (w.US && w.US.name) || '').trim().split(' ')[0]; }
  function prefill() {
    if (SP.per) return;
    var em = (w.US && w.US.email) || '', u = (w.ld ? w.ld('sf_users', {}) : {})[em] || {}, last = (SP.report && SP.report.personal) || {};
    SP.per = { fullName: last.fullName || (w.US && w.US.name) || '', phone: last.phone || String(u.ph || '').replace(/\D/g, '').slice(-10), gender: last.gender || '',
      state: last.city ? last.state || '' : u.state && u.city ? u.state : '', city: last.city || (u.state && u.city ? u.city : ''), qualification: last.qualification || '', institution: last.institution || u.org || (w.US && w.US.org) || '', passingYear: last.passingYear || '' };
  }
  // what is typed on the screen → SP.per (before every repaint, so nothing typed is lost); one field shows at a time
  function collect() {
    if (!SP.per) return;
    var v = function (i) { var e = $(i); return e ? String(e.value || '').trim() : null; }, x;
    if ((x = v('pa1_n')) !== null) SP.per.fullName = x;
    if ((x = v('pa1_p')) !== null) SP.per.phone = x;
    if ((x = v('pa1_o')) !== null) SP.per.institution = x;
    if ((x = v('pa1_y')) !== null) SP.per.passingYear = x;
    if ($('pa1_s')) { SP.per.state = v('pa1_s'); SP.per.city = (w.placeValue ? w.placeValue('pa1_c') : v('pa1_c')) || ''; }
  }
  var digits = function (p) { return String(p || '').replace(/\D/g, '').replace(/^91(?=\d{10}$)/, ''); };
  function fieldErr(k) {
    var p = SP.per, y = String(p.passingYear || '');
    if (k == 'name' && String(p.fullName).length < 2) return ['pa1_n', 'Please type your full name.'];
    if (k == 'phone' && !/^[6-9]\d{9}$/.test(digits(p.phone))) return ['pa1_p', 'Please enter a valid 10-digit mobile number.'];
    if (k == 'place' && !p.city) return [$('pa1_s') && !p.state ? 'pa1_s' : 'pa1_c', 'Please choose your state and city.'];
    if (k == 'qual' && !p.qualification) return ['pa1_q', 'Tap the one that fits you.'];
    if (k == 'org' && String(p.institution || '').length < 2) return ['pa1_o', 'Please type your college, school or company.'];
    if (k == 'year' && !(/^\d{4}$/.test(y) && +y >= 1970 && +y <= THIS_YEAR + 6)) return ['pa1_y', 'Please tap or type your year, like ' + THIS_YEAR + '.'];
    if (k == 'gender' && !p.gender) return ['', 'Tap the one that fits you.'];
    return null;
  }
  function head(kick, q, hint) { return '<span class="spkick">' + kick + '</span><h2>' + q + '</h2>' + (hint ? '<p class="sphint">' + hint + '</p>' : ''); }
  // one answer button; spst + the delay make them drop in one after another on a new screen
  function opt(cls, on, act, inner, i) {
    return '<button type="button" class="sp3d spst' + (cls ? ' ' + cls : '') + (on ? ' on' : '') + '" aria-pressed="' + !!on + '" onclick="' + act + '" style="animation-delay:' + (0.3 + i * 0.07).toFixed(2) + 's">' + inner + '</button>';
  }
  function fieldHtml(k) {
    var p = SP.per, Q = SP.q, nm = first(), tile = function (list, em, cur, kind) {
      return (list || []).map(function (o, i) { return opt('sptile', cur == o, 'spPick(\'' + kind + '\',' + i + ')', '<span class="ck">✓</span><span class="e">' + (em[i] || '⭐') + '</span>' + esc(o), i); }).join('');
    };
    if (k == 'name') return head('👋 Let’s start', 'First things first — what should we call you?', 'This name goes on your certificates.') +
      '<div class="spans"><input id="pa1_n" class="spbigin" autocomplete="name" maxlength="80" value="' + esc(p.fullName) + '" placeholder="Your full name"></div>';
    if (k == 'phone') return head('📱 Stay in touch', 'Nice to meet you' + (nm ? ', ' + esc(nm) : '') + '! What’s your mobile number?', 'Only for course updates — no spam, promise.') +
      '<div class="spans spph"><span>+91</span><input id="pa1_p" class="spbigin" type="tel" inputmode="numeric" autocomplete="tel-national" maxlength="10" value="' + esc(p.phone) + '" placeholder="10-digit number"></div>';
    if (k == 'place') return head('📍 Your city', 'Where are you joining us from?', 'We use it to show internships and jobs near you.') +
      '<div class="spans spplace">' + (w.placeBoxes ? w.placeBoxes('pa1_s', 'pa1_c', p.state, p.city)
        : '<div><label for="pa1_s">State</label><input id="pa1_s" maxlength="60" value="' + esc(p.state) + '"></div><div><label for="pa1_c">City</label><input id="pa1_c" maxlength="60" value="' + esc(p.city) + '"></div>') + '</div>';
    if (k == 'qual') return head('🎓 Studies', 'What’s the highest you’ve studied so far?', 'Tap one — we move on by ourselves.') +
      '<div class="spans sptiles" id="pa1_q" tabindex="-1">' + tile(Q.qualifications, EMO.qual, p.qualification, 'ql') + '</div>';
    if (k == 'org') return head('🏫 Campus or company', 'Which college or company are you with?', 'Your college, school or workplace.') +
      '<div class="spans"><input id="pa1_o" class="spbigin" maxlength="120" value="' + esc(p.institution) + '" placeholder="e.g. Anna University"></div>';
    if (k == 'year') {
      var ys = []; for (var y = THIS_YEAR - 4; y <= THIS_YEAR + 4; y++) ys.push(y);
      return head('🗓️ Your batch', 'When did you (or will you) finish your studies?', 'Tap a year or type another one.') +
        '<div class="spans"><div class="spyears">' + ys.map(function (yr, i) { return opt('spyr', String(p.passingYear) == String(yr), 'spPick(\'yr\',' + yr + ')', String(yr), i); }).join('') + '</div>' +
        '<input id="pa1_y" class="spbigin" inputmode="numeric" maxlength="4" value="' + esc(p.passingYear) + '" placeholder="Another year" style="margin-top:14px;max-width:220px"></div>';
    }
    return head('🙂 One last thing about you', 'How do you identify?', 'Tap one — “Prefer not to say” is fine too.') +
      '<div class="spans sptiles">' + tile(Q.genders, EMO.gender, p.gender, 'g') + '</div>';
  }

  /* ---------- the steps ----------
   * details → about you → career role → interests → work style → a self-rating for each skill area of the role →
   * the technical round: the server sends one question at a time, harder after a right answer, easier after a wrong one */
  var WS_EMO = { learningStyle: ['🎬', '🛠️', '📖', '🧑‍🏫'], teamStyle: ['🧍', '👥', '🧭', '🔀'], motivation: ['🧩', '📱', '🎨', '🤝'] };
  var WS_ASK = { learningStyle: '🧠 Learning style', teamStyle: '🤝 Work style', motivation: '🔥 What drives you' };
  function roleObj() { return ((SP.q && SP.q.roles) || []).filter(function (r) { return r.role == SP.role; })[0] || null; }
  function areaObj(code) { return SP.q.areas.filter(function (x) { return x.area == code; })[0]; }
  // the areas tested: the career role's (most important first) or, when not sure yet, the learner's interests
  function techAreas() { var r = roleObj(); return (r && r.areas.length ? r.areas : SP.interests).slice(0, SP.q.maxAreas); }
  var perArea = function (n) { return n <= 1 ? 8 : n == 2 ? 6 : 5; };
  function steps() {
    var Q = SP.q, out = FIELDS.map(function (k) { return { t: 'f', k: k }; });
    Q.profile.forEach(function (p) { out.push({ t: 'profile', p: p }); });
    if (mirpOn()) { Q.mirp.forEach(function (p) { out.push({ t: 'mirp', p: p }); }); return out; }
    out.push({ t: 'role' }); out.push({ t: 'interests' });
    (Q.workStyle || []).forEach(function (p) { out.push({ t: 'ws', p: p }); });
    techAreas().forEach(function (code) { var a = areaObj(code); if (a) out.push({ t: 'rate', a: a }); });
    out.push({ t: 'tech' });
    return out;
  }
  function answered(s) {
    if (s.t == 'f') return !fieldErr(s.k);
    if (s.t == 'profile') return !!SP.prof[s.p.code];
    if (s.t == 'mirp') return !!SP.mirp[s.p.code];
    if (s.t == 'role') return !!roleObj();
    if (s.t == 'interests') return SP.interests.length > 0;
    if (s.t == 'ws') return !!SP.ws[s.p.code];
    if (s.t == 'rate') return !!SP.rate[s.a.area];
    return !!(SP.att && SP.att.done);
  }
  function sectionOf(s) {
    if (s.t == 'tech') { var q = SP.att && SP.att.question; return q ? q.areaIcon + ' ' + esc(q.areaTitle) : '🧪 Technical round'; }
    return s.t == 'mirp' ? '🏭 MIRP' : s.t == 'f' ? '👤 About you' : s.t == 'profile' ? '🧭 Your goals' : s.t == 'role' ? '🎯 Career goal' : s.t == 'interests' ? '💡 Interests' : s.t == 'ws' ? '🤝 Work style' : s.a.icon + ' ' + esc(s.a.title);
  }
  var letter = function (i) { return String.fromCharCode(65 + i); };
  var DIFF = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
  function stepHtml(s) {
    if (s.t == 'f') return fieldHtml(s.k);
    if (s.t == 'profile' || s.t == 'ws' || s.t == 'mirp') {
      var code = s.p.code, ws = s.t == 'ws', mi = s.t == 'mirp', look = ws || mi ? 'stack' : LOOK[code] || 'tiles', em = (ws ? WS_EMO : mi ? MIRP_EMO : EMO)[code] || [], cur = (ws ? SP.ws : mi ? SP.mirp : SP.prof)[code];
      var ask = ws ? [WS_ASK[code] || '🤝 Work style', esc(s.p.text)] : mi ? [MIRP_ASK[code] || '🏭 MIRP', esc(s.p.text)] : ASK[code] || ['🧭 About you', esc(s.p.text)], n = s.p.options.length, kind = ws ? 'w' : mi ? 'm' : 'p';
      var pick = function (i) { return 'spPick(\'' + kind + '\',' + i + ')'; }, body;
      if (look == 'stack') body = '<div class="spans spstack">' + s.p.options.map(function (o, i) { return opt('sprow', cur == o, pick(i), '<span class="e">' + (em[i] || '⭐') + '</span><span class="x">' + esc(o) + '</span><span class="ar">→</span>', i); }).join('') + '</div>';
      else if (look == 'bars') body = '<div class="spans spbars">' + s.p.options.map(function (o, i) { return opt('', cur == o, pick(i), '<div class="col" style="height:' + Math.round(22 + ((i + 1) / n) * 56) + '%"><span>' + (em[i] || '⏳') + '</span></div>' + esc(o), i); }).join('') + '</div>';
      else body = '<div class="spans sptiles">' + s.p.options.map(function (o, i) { return opt('sptile', cur == o, pick(i), '<span class="ck">✓</span><span class="e">' + (em[i] || '⭐') + '</span>' + esc(o), i); }).join('') + '</div>';
      return head(ask[0], ask[1], mi ? 'A few questions about the program — then your assessment is complete.' : ws ? 'No right or wrong answer — it shapes your study plan.' : look == 'bars' ? 'Be realistic — we plan your courses around it.' : 'Tap one to continue.') + body;
    }
    if (s.t == 'role') {
      return head('🎯 Career goal', 'Which career role are you aiming for?', 'Your technical questions come from the skills this role needs.') +
        '<div class="spans sptiles roles">' + SP.q.roles.map(function (r, i) { return opt('sptile', SP.role == r.role, 'spPick(\'role\',' + i + ')', '<span class="ck">✓</span><span class="e">' + r.icon + '</span>' + esc(r.title), i); }).join('') + '</div>';
    }
    if (s.t == 'interests') {
      var r0 = roleObj(), hint = r0 && r0.areas.length ? 'Pick 1–' + SP.q.maxAreas + '. They add course ideas to your report.' : 'Pick 1–' + SP.q.maxAreas + '. Your technical questions come from these.';
      return head('💡 Interests', 'Which topics excite you most?', hint + ' · <b>' + SP.interests.length + ' / ' + SP.q.maxAreas + ' picked</b>') +
        '<div class="spans sptiles">' + SP.q.areas.map(function (a, i) { return opt('sptile', SP.interests.indexOf(a.area) > -1, 'spPick(\'a\',' + i + ')', '<span class="ck">✓</span><span class="e">' + a.icon + '</span>' + esc(a.title), i); }).join('') + '</div>';
    }
    if (s.t == 'rate') {
      var r = SP.rate[s.a.area] || 0;
      return head(s.a.icon + ' ' + esc(s.a.title), 'Be honest 😄 How good are you at ' + esc(s.a.title) + ' right now?', 'Your first question’s difficulty starts here; then it adapts to your answers.') +
        '<div class="spans"><div class="spemo">' + RATE.map(function (x, i) { return opt('', r == i + 1, 'spPick(\'r\',' + (i + 1) + ')', '<span class="e">' + x[0] + '</span>' + x[1], i); }).join('') + '</div>' +
        '<div class="spmeter"><i style="width:' + r * 20 + '%"></i></div></div>';
    }
    // the technical round: the question the server is waiting for (no right answer here)
    var A = SP.att;
    if (!A) {
      if (SP.err) return '<div class="spana" role="alert"><span class="ic" style="font-size:44px">🧪</span><h2>The technical round could not start</h2><p class="meta">' + esc(SP.err) + '</p>' +
        '<button type="button" class="btn" onclick="spRetryTech()">Try again</button></div>';
      return '<div class="spana" role="status"><div class="spspin"></div><h2>Preparing your technical questions…</h2><p class="meta">' + esc(roleObj() ? roleObj().title : '') + '</p></div>';
    }
    var q = A.question; if (!q) return '<div class="spana" role="status"><div class="spspin"></div><h2>Building your skill report…</h2></div>';
    var look2 = ['list', 'grid', 'bubbles'][(q.number - 1) % 3];
    if (look2 == 'bubbles' && q.options.some(function (o) { return o.length > 48; })) look2 = 'list';
    var cls = look2 == 'list' ? 'spo' : look2 == 'grid' ? 'spgrid' + (SP.tpick != null ? ' has' : '') : 'spbub';
    var kick = q.areaIcon + ' ' + (q.number == A.total ? KICK[3] : KICK[(q.number - 1) % 3]) + ' · ' + q.number + ' of ' + A.total;
    return '<span class="spkick">' + kick + '</span><span class="spdiff ' + esc(q.difficulty) + '">' + (DIFF[q.difficulty] || '') + '</span><h2>' + esc(q.text) + '</h2>' +
      '<div class="spans ' + cls + '">' + q.options.map(function (o, i) { return opt(SP.tbusy && SP.tpick !== i ? 'wait' : '', SP.tpick === i, 'spPick(\'t\',' + i + ')', '<span class="k">' + letter(i) + '</span><span>' + esc(o) + '</span>', i); }).join('') + '</div>' +
      '<p class="splocked">🔒 Your answer is locked in when you tap it — the next question adapts to you.</p>';
  }
  w.spPick = function (kind, v) {
    collect();
    var S = steps(), s = S[SP.step]; SP.err = ''; SP.errAt = '';
    if (kind == 't') return answerTech(v);
    // an option that is not on the screen (e.g. a key past the last one) changes nothing
    var list = { g: SP.q.genders, ql: SP.q.qualifications, p: s.p && s.p.options, w: s.p && s.p.options, m: s.p && s.p.options, role: SP.q.roles, a: SP.q.areas }[kind];
    if (list && !(v >= 0 && v < list.length)) return;
    if (kind == 'g') SP.per.gender = SP.q.genders[v];
    else if (kind == 'ql') SP.per.qualification = SP.q.qualifications[v];
    else if (kind == 'yr') { SP.per.passingYear = String(v); if ($('pa1_y')) $('pa1_y').value = v; }
    else if (kind == 'p') SP.prof[s.p.code] = s.p.options[v];
    else if (kind == 'w') SP.ws[s.p.code] = s.p.options[v];
    else if (kind == 'm') SP.mirp[s.p.code] = s.p.options[v];
    else if (kind == 'role') { var nr = SP.q.roles[v]; if (!nr) return; if (SP.role != nr.role) { SP.role = nr.role; SP.rate = {}; } }
    else if (kind == 'r') SP.rate[s.a.area] = v;
    else if (kind == 'a') {
      var code = SP.q.areas[v].area, at = SP.interests.indexOf(code);
      if (at > -1) SP.interests.splice(at, 1);
      else if (SP.interests.length >= SP.q.maxAreas) SP.err = 'You can choose up to ' + SP.q.maxAreas + ' topics. Tap one again to remove it.';
      else SP.interests.push(code);
      return redraw();
    }
    // a single choice moves on by itself, after a moment to see it picked
    SP.flash = true; redraw();
    if (SP.step < S.length - 1) { var at2 = SP.step; setTimeout(function () { if (SP.gate && SP.step == at2) { SP.step++; SP.dir = 1; redraw(); } }, 560); }
  };
  w.spGo = function (n) {
    collect();
    var S = steps(), s = S[SP.step]; SP.err = ''; SP.errAt = '';
    if (s.t == 'tech') {
      if (n < 0) { if (SP.att) return; SP.dir = -1; SP.step--; return redraw(); } // answers are locked once the round has started
      if (!SP.att) return startTech();
      if (SP.att.done) return submit();
      SP.err = 'Choose an answer to continue.'; return redraw();
    }
    if (n > 0 && !answered(s)) {
      if (s.t == 'f') { var e = fieldErr(s.k); SP.err = e[1]; SP.errAt = e[0]; }
      else SP.err = s.t == 'interests' ? 'Choose at least one topic.' : s.t == 'role' ? 'Choose a career role.' : 'Choose an answer to continue.';
      return redraw();
    }
    if (n > 0 && s.t == 'mirp' && SP.step == S.length - 1) return submitMirp();
    SP.dir = n < 0 ? -1 : 1;
    SP.step = Math.max(0, Math.min(S.length - 1, SP.step + n));
    redraw();
  };
  w.spStart = function () {
    if (SP.report || !SP.reportOk) { if (w.sdTab) w.sdTab(SP.report ? 'score' : 'skills'); return; } // taken once (the report stays), or the server cannot run it (the tab says why)
    SP.gate = true; SP.gateSeen = true; SP.phase = 'welcome'; SP.step = 0; SP.dir = 1; SP.err = '';
    SP.prof = {}; freshRun(); SP.per = null; prefill(); loadQuestions(); paint();
  };
  // a learner who already finished (in another tab): their report opens instead
  function alreadyDone() { SP.report = undefined; SP.loadingR = false; w.spGateClose(); loadReport(); if (w.sdTab) w.sdTab('score'); }
  // the technical round starts: details, role, interests, work style and self-ratings go to the server, the first question comes back
  function startTech() {
    if (SP.starting || SP.att) return;
    collect();
    // the details are checked again before saving (one may have been cleared after going back)
    for (var i = 0; i < FIELDS.length; i++) { var fe = fieldErr(FIELDS[i]); if (fe) { SP.step = i; SP.dir = -1; SP.err = fe[1]; SP.errAt = fe[0]; return redraw(); } }
    SP.starting = true; SP.err = '';
    var per = Object.assign({}, SP.per, { phone: digits(SP.per.phone) }), rates = {};
    techAreas().forEach(function (a) { rates[a] = SP.rate[a] || 1; });
    client(function (c) {
      if (!c.skills || !c.skills.start) { SP.starting = false; SP.err = 'The skill assessment is not available right now.'; return redraw(); }
      c.skills.start({ personal: per, profile: SP.prof, careerRole: SP.role, interests: SP.interests, workStyle: SP.ws, selfRatings: rates }).then(function (r) {
        SP.starting = false;
        if (r.status == 409) return alreadyDone();
        if (r.error) { SP.err = r.error.message || 'The technical questions could not load. Please try again.'; return redraw(); }
        SP.att = r.data; SP.tpick = null; SP.dir = 1; redraw();
      }, function () { SP.starting = false; SP.err = 'No connection. Please try again.'; redraw(); });
    });
  }
  w.spRetryTech = function () { SP.err = ''; SP.att = null; startTech(); };
  // one answer: shown picked for a moment while the server records it and picks the next question
  function answerTech(i) {
    var A = SP.att, q = A && A.question;
    if (!q || SP.tbusy || !(i >= 0) || i >= q.options.length) return;
    SP.tbusy = true; SP.tpick = i; SP.flash = true; redraw();
    var t0 = Date.now();
    client(function (c) {
      c.skills.answer({ attemptId: A.attemptId, questionCode: q.code, chosen: i }).then(function (r) {
        setTimeout(function () {
          SP.tbusy = false; SP.tpick = null;
          if (!SP.gate) return;
          if (r.status == 404) { SP.att = null; SP.err = (r.error && r.error.message) || 'Your session ended. Please start the technical questions again.'; return redraw(); }
          if (r.error) { SP.err = r.error.message || 'Your answer could not be saved. Please try again.'; return redraw(); }
          SP.att = r.data; SP.dir = 1;
          if (SP.att.done) return submit();
          redraw();
        }, Math.max(0, 450 - (Date.now() - t0)));
      }, function () { SP.tbusy = false; SP.tpick = null; SP.err = 'No connection. Please tap your answer again.'; redraw(); });
    });
  }
  function submit() {
    if (SP.busy || !SP.att) return;
    send({ attemptId: SP.att.attemptId });
  }
  // MIRP interested: details, about-you answers and the MIRP answers complete the assessment (no technical round)
  function submitMirp() {
    if (SP.busy) return;
    collect();
    for (var i = 0; i < FIELDS.length; i++) { var fe = fieldErr(FIELDS[i]); if (fe) { SP.step = i; SP.dir = -1; SP.err = fe[1]; SP.errAt = fe[0]; return redraw(); } }
    send({ personal: Object.assign({}, SP.per, { phone: digits(SP.per.phone) }), profile: SP.prof, mirp: SP.mirp });
  }
  function send(body) {
    SP.busy = true; redraw();
    var per = Object.assign({}, SP.per, { phone: digits(SP.per.phone) });
    client(function (c) {
      c.skills.submit(body).then(function (r) {
        SP.busy = false;
        if (r.status == 409) return alreadyDone();
        if (r.status == 404) { SP.att = null; SP.err = (r.error && r.error.message) || 'Your session ended. Please start the technical questions again.'; return redraw(); }
        if (r.error) { SP.err = r.error.message || 'Your answers could not be saved. Please try again.'; return redraw(); }
        SP.report = r.data; SP.reportOk = true; SP.step = 0;
        // the profile page shows the same details (only fields still empty there)
        try {
          var em = w.US.email, us = w.ld('sf_users', {}), u = us[em] = us[em] || {};
          if (!u.ph) u.ph = per.phone; if (!u.org && per.institution) u.org = per.institution; if (!u.city || !u.state) { u.city = per.city; u.state = per.state || ''; }
          w.sv('sf_users', us);
        } catch (e) { /* profile copy is optional */ }
        loadMine(true);
        if (SP.gate) {
          SP.phase = 'analyse'; paint();
          setTimeout(function () { if (SP.gate) { SP.phase = 'report'; paint(); } }, 2600);
          return;
        }
        redraw(); w.scrollTo(0, 0);
      }, function () { SP.busy = false; SP.err = 'No connection. Please try again.'; redraw(); });
    });
  }

  /* ---------- the pre-assessment page: full screen after sign-in, before the dashboard ---------- */
  function cube(faces, cls) { return '<div class="' + cls + '">' + faces.map(function (f) { return '<b>' + f + '</b>'; }).join('') + '</div>'; }
  function tip(s) {
    if (s.t == 'f') return s.k == 'qual' || s.k == 'gender' ? 'Tip: press A–' + letter((s.k == 'qual' ? SP.q.qualifications : SP.q.genders).length - 1) + ' to pick' : 'Press Enter ↵ to continue';
    if (s.t == 'profile' || s.t == 'ws' || s.t == 'mirp') return 'Tip: press A–' + letter(s.p.options.length - 1) + ' to answer';
    if (s.t == 'tech') return SP.att && SP.att.question ? 'Tip: press A–' + letter(SP.att.question.options.length - 1) + ' to answer' : '';
    return s.t == 'rate' ? 'Tip: press 1–5' : '';
  }
  function gateHtml() {
    var nm = first(), body, prog = '';
    if (SP.phase == 'welcome') {
      body = '<div class="spgc spwel"><div class="sphero3">' + cube(['🧠', '🚀', '🎯', '📊', '💡', '🏆'], 'cb') + '</div>' +
        '<h1>Hi' + (nm ? ' ' + esc(nm) : '') + ' <span class="spwave">👋</span> Welcome to InGage!</h1>' +
        '<p class="sphint" style="max-width:540px;margin:0 auto 26px">Let’s discover your skill level with a few quick, fun questions — about 5 minutes. Answer every question as best you can. You do it once, then your dashboard opens with your skill report.</p>' +
        '<button type="button" class="btn spbig sppulse" onclick="spBegin()">Let’s go 🚀</button></div>';
    } else if (SP.phase == 'analyse') {
      body = '<div class="spgc spana" role="status"><div class="sphero3">' + cube(['🧮', '📊', '🧠', '✨', '🎯', '📚'], 'cb fast') + '</div><h2>Building your skill report…</h2>' +
        '<ul><li>Checking your answers</li><li>Measuring each skill</li><li>Matching InGage courses to you</li></ul></div>';
    } else if (SP.phase == 'report') {
      body = '<div class="spanim"><div class="spgdone"><div><span class="sptrophy">🏆</span><h1>Your ' + (SP.report && SP.report.method == 'mirp' ? '' : 'skill ') + 'report is ready' + (nm ? ', ' + esc(nm) : '') + '! 🎉</h1></div>' +
        '<button type="button" class="btn spbig sppulse" onclick="spFinish()">Go to my dashboard →</button></div>' +
        report(SP.report) + '<div style="text-align:center;margin:26px 0 10px"><button type="button" class="btn spbig" onclick="spFinish()">Go to my dashboard →</button></div></div>' +
        '<div class="spconf" aria-hidden="true">' + confetti() + '</div>';
    } else if (!SP.q) {
      loadQuestions();
      body = SP.err ? '<div class="spgc spoff" role="alert"><span class="ic">🛠️</span><h2>Skill assessment unavailable</h2><p class="meta">' + esc(SP.err) + '</p>' +
        '<div class="spnav" style="justify-content:center"><button type="button" class="btn" onclick="spLater()">Go to my dashboard →</button></div></div>'
        : '<div class="spgc spana" role="status"><div class="spspin"></div><h2>Loading the questions…</h2></div>';
    } else {
      prefill();
      var S = steps(), s = S[SP.step], tech = s.t == 'tech', A = SP.att;
      // the technical round counts as its questions (an estimate until the server says how many)
      var nT = techAreas().length, all = mirpOn() ? S.length : S.length - 1 + (A ? A.total : nT ? nT * perArea(nT) : 15), at = SP.step + (tech && A ? A.answered : 0), pc = Math.round((at / all) * 100);
      if (tech && !A && !SP.starting && !SP.err) setTimeout(startTech, 0);
      prog = '<div class="spprog"><div class="t"><span>' + sectionOf(s) + '</span><span>' + Math.min(all, at + 1) + ' / ' + all + '</span></div>' +
        '<div class="tr"><i style="width:' + pc + '%"></i><em style="left:' + Math.max(2, pc) + '%">🚀</em></div></div>';
      body = '<div class="spgc">' + (SP.flash ? '<span class="splock">✓ Got it!</span>' : '') + (SP.err ? '<p class="sperr spetop" role="alert">⚠️ ' + esc(SP.err) + '</p>' : '') + stepHtml(s) +
        (tech && (A || SP.starting) ? (SP.busy ? '<p class="splocked">Saving your answers…</p>' : '') :
        '<div class="spnav"><button type="button" class="btn o" onclick="spGo(-1)"' + (SP.step ? '' : ' disabled') + '>← Back</button><span class="r">' +
        '<button type="button" class="btn" onclick="spGo(1)"' + (SP.busy ? ' disabled' : '') + '>' + (SP.busy ? 'Saving…' : S[SP.step + 1] && S[SP.step + 1].t == 'tech' ? 'Start the technical round 🧪' : s.t == 'mirp' && !S[SP.step + 1] ? 'Finish my assessment ✅' : 'Next →') + '</button></span></div>') +
        '<p class="spkey">' + tip(s) + '</p></div>';
    }
    return '<div class="spgbg" aria-hidden="true"><i class="o o1"></i><i class="o o2"></i>' + cube(['', '', '', '', '', ''], 'spcube c1') + cube(['', '', '', '', '', ''], 'spcube c2') + '<i class="spring3"></i></div>' +
      '<div class="spgw"><div class="sphead"><div class="spgl">ingage <b>EduTech</b></div>' + prog + '</div><main class="spstage">' + body + '</main></div>';
  }
  function confetti() {
    var E = ['🎉', '✨', '🎊', '⭐', '💙', '💚', '🏆', '🚀'], out = '';
    for (var i = 0; i < 40; i++) out += '<i style="left:' + Math.round(Math.random() * 100) + '%;animation-delay:' + (Math.random() * 1.6).toFixed(2) + 's;font-size:' + (16 + Math.round(Math.random() * 16)) + 'px">' + E[i % E.length] + '</i>';
    return out;
  }
  function countUp(g) {
    var b = g.querySelector('.spring b'), ring = g.querySelector('.spring'); if (!b || !ring || b.getAttribute('data-n')) return;
    b.setAttribute('data-n', '1');
    var to = +SP.report.overallPercent || 0, t0 = Date.now() + 500;
    if (w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    (function f() {
      var k = Math.max(0, Math.min(1, (Date.now() - t0) / 1600)), v = Math.round(to * (1 - Math.pow(1 - k, 3)));
      b.textContent = v + '%'; ring.style.background = 'conic-gradient(#8cc63f 0deg,#0b3272 ' + (v * 3.6) + 'deg,#e7edf5 0)';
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
    var key = SP.phase + '|' + SP.step + '|' + !!SP.q + '|' + (SP.att && SP.att.question ? SP.att.question.code : ''), fresh = key !== SP.lastKey;
    if (fresh) SP.flash = false;
    g.innerHTML = gateHtml();
    var card = g.querySelector('.spstage > .spgc');
    // a new screen turns in, in 3D (backwards when going back); the same screen repaints without moving
    if (fresh) { if (card) card.className += ' spfresh ' + (SP.dir < 0 ? 'sp3back' : 'sp3in'); g.scrollTop = 0; }
    if (SP.errAt && $(SP.errAt)) { var bad = $(SP.errAt); bad.classList.add('bad'); try { bad.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { /* old browser */ } bad.focus({ preventScroll: true }); }
    else if (fresh && card) { var inp = card.querySelector('input.spbigin'); if (inp) inp.focus({ preventScroll: true }); }
    SP.lastKey = key;
    if (SP.phase == 'report') countUp(g);
  }
  // student-dash.js asks on every dashboard draw: a learner with no skill report gets the pre-assessment first
  w.spGate = function (isStudent) {
    who();
    if (!isStudent) { if (SP.gate) w.spGateClose(); return; } // staff (Admin / mentor): never the assessment, even if it opened before the role was known
    if (SP.gate || SP.gateSeen) return;
    loadReport();
    if (SP.report !== null || !SP.reportOk) return; // still loading (it asks again), already done, or the server could not say
    SP.gate = true; SP.gateSeen = true; SP.phase = 'welcome'; SP.step = 0; SP.dir = 1; SP.err = '';
    SP.prof = {}; freshRun(); SP.per = null; prefill(); loadQuestions(); paint();
  };
  w.spGateClose = function () { if (!SP.gate) return; SP.gate = false; SP.phase = ''; SP.errAt = ''; paint(); };
  // Admin is never covered by the assessment
  w.addEventListener('hashchange', function () { if (SP.gate && /^#admin/.test(w.location.hash)) w.spGateClose(); });
  w.spBegin = function () { SP.phase = ''; SP.dir = 1; paint(); };
  // only when the assessment cannot load (the server says why)
  w.spLater = function () { w.spGateClose(); if (w.sdTab) w.sdTab('home'); };
  w.spFinish = function () { w.spGateClose(); if (w.sdTab) w.sdTab('home'); };
  // the answer under the mouse tilts toward it (3D)
  d.addEventListener('mousemove', function (e) {
    if (!SP.gate) return;
    var b = e.target && e.target.closest ? e.target.closest('#spgate .sp3d') : null;
    if (SP.tilt && SP.tilt !== b) { SP.tilt.style.removeProperty('--rx'); SP.tilt.style.removeProperty('--ry'); }
    SP.tilt = b; if (!b) return;
    var r = b.getBoundingClientRect(), x = (e.clientX - r.left) / (r.width || 1) - 0.5, y = (e.clientY - r.top) / (r.height || 1) - 0.5;
    b.style.setProperty('--ry', (x * 16).toFixed(1) + 'deg'); b.style.setProperty('--rx', (-y * 16).toFixed(1) + 'deg');
  });
  // keyboard: Enter = Next, A–E = answer, 1–5 = rating
  d.addEventListener('keydown', function (e) {
    if (!SP.gate || !SP.q || e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target, typing = t && /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName);
    if (SP.phase == 'welcome') { if (e.key == 'Enter' && !(t && t.tagName == 'BUTTON')) { e.preventDefault(); w.spBegin(); } return; }
    if (SP.phase) return;
    if (e.key == 'Enter') { if (!(t && t.tagName == 'BUTTON')) { e.preventDefault(); w.spGo(1); } return; }
    if (typing) return;
    var s = steps()[SP.step], k = String(e.key || '').toLowerCase(), i = 'abcdefghijk'.indexOf(k);
    if (s.t == 'rate' && /^[1-5]$/.test(k)) return w.spPick('r', +k);
    if (i < 0 || k.length != 1) return;
    if (s.t == 'tech' && SP.att && SP.att.question && i < SP.att.question.options.length) w.spPick('t', i);
    else if (s.t == 'profile' && i < s.p.options.length) w.spPick('p', i);
    else if (s.t == 'ws' && i < s.p.options.length) w.spPick('w', i);
    else if (s.t == 'mirp' && i < s.p.options.length) w.spPick('m', i);
    else if (s.t == 'role' && i < SP.q.roles.length) w.spPick('role', i);
    else if (s.t == 'interests' && i < SP.q.areas.length) w.spPick('a', i);
    else if (s.t == 'f' && s.k == 'qual' && i < SP.q.qualifications.length) w.spPick('ql', i);
    else if (s.t == 'f' && s.k == 'gender' && i < SP.q.genders.length) w.spPick('g', i);
  });

  /* ---------- the skill report ---------- */
  function pkName(code) { var P = (SP.mine && SP.mine.packages) || [], p = P.filter(function (x) { return x.packageCode == code; })[0]; return p ? p.name : String(code || '').replace(/^./, function (c) { return c.toUpperCase(); }); }
  function pkgCard(R, P) {
    var feats = (P.features || []).filter(function (f) { return f[1]; }).map(function (f) { return '<li><span><small>' + esc(f[0]) + '</small>' + esc(f[1]) + '</span></li>'; }).join('');
    return '<div class="sppkg"><div class="hd"><div><small class="meta">📦 Suggested package for you</small><h3>' + esc(P.name) + (P.stage ? ' · ' + esc(P.stage) : '') + '</h3></div>' +
      '<div style="text-align:right"><b style="font-size:22px">' + rs(P.price) + '</b>' + (P.skillCredit ? '<div class="meta" style="font-size:12px">Buy it: get ' + rs(P.skillCredit) + ' off your next upgrade</div>' : '') + '</div></div>' +
      '<div class="bd"><div><b>Why this package</b><ul style="margin-top:6px">' + (R.packageReasons || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>' +
      '<div><b>What it includes</b><ul class="spfeat" style="margin-top:6px">' + feats + '</ul></div></div>' +
      '<div style="padding:0 18px 16px;text-align:right"><button type="button" class="btn" onclick="spGateClose();sdTab(\'plans\')">See packages →</button></div></div>';
  }
  function courseCards(R) {
    return (R.recommendedCourses || []).map(function (c) {
      var cc = w.cf ? w.cf(c.courseNumber) : null;
      return '<div class="card" role="button" tabindex="0" onclick="spGateClose();show(' + c.courseNumber + ')"><div style="font-size:26px">' + (cc && cc.e ? cc.e : '📘') + '</div><b>' + esc(c.title) + '</b>' +
        (c.fee ? '<div class="meta" style="margin-top:4px">' + rs(c.fee) + ' alone</div>' : '') + (c.reason ? '<div class="why">' + esc(c.reason) + '</div>' : '') + '</div>';
    }).join('');
  }
  // MIRP interested: no scores; the MIRP answers, the MIRP course and the Silver package
  function mirpReport(R) {
    var p = R.profile || {}, courses = courseCards(R), P = R.suggestedPackage;
    return '<div class="sdsh"><div><h3 style="margin:0">Your assessment report</h3><p class="meta" style="margin:4px 0 0" data-keep>Taken on ' + (dt(R.createdAt) || dt(Date.now())) + (p.goal ? ' · Goal: ' + esc(p.goal) : '') + '</p></div></div>' +
      '<div class="sprole spmirpr"><span class="ic">🏭</span><div class="x"><small>You are interested in</small><b>Manufacturing Industry Readiness Program (MIRP)</b>' +
      '<small>10 days · 7 modules + 3 practical days at a partner manufacturing facility · placement support with hiring partners</small></div></div>' +
      '<div class="card"><h4 style="margin:0 0 8px">Your MIRP answers</h4>' + (R.mirp || []).map(function (x) { return '<div class="spmans"><span class="meta">' + esc(x.text) + '</span><b>' + esc(x.answer || '—') + '</b></div>'; }).join('') + '</div>' +
      (courses ? '<h3 class="sds" style="margin-top:26px">Recommended course for you</h3><div class="sprc">' + courses + '</div>' : '') +
      (P ? pkgCard(R, P) : '<div class="sphome" style="margin-top:22px"><span class="ic">📦</span><div class="x"><b>Suggested package: ' + esc(pkName(R.recommendedPackage || 'silver')) + '</b><div class="meta">Includes the MIRP course.</div></div>' +
        '<button type="button" class="btn" onclick="spGateClose();sdTab(\'plans\')">See packages →</button></div>');
  }
  function report(R) {
    if (R.method == 'mirp') return mirpReport(R);
    var A = R.method == 'adaptive', ring = 'background:conic-gradient(#0b3272 ' + (R.overallPercent * 3.6) + 'deg,#e7edf5 0)';
    var areas = R.scores.map(function (s) {
      var tgt = s.targetPercent != null;
      return '<div class="sparea"><span class="ic">' + (s.icon || '🎯') + '</span><div class="x"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><b>' + esc(s.title) + '</b>' + badge(s.level) + '</div>' +
        '<div class="bar"><i style="width:' + s.percent + '%"></i>' + (tgt ? '<u style="left:' + s.targetPercent + '%" title="Target ' + s.targetPercent + '%"></u>' : '') + '</div><span class="meta" style="font-size:12.5px">' + s.percent + '% · ' + s.correct + ' of ' + s.total + ' right · self-rating ' + s.selfRating + '/5' +
        (s.difficultyReached ? ' · reached ' + esc(DIFF[s.difficultyReached] || s.difficultyReached) : '') + (tgt ? ' · target ' + s.targetPercent + '%' : '') + '</span></div></div>';
    }).join('');
    var weak = R.scores.slice().sort(function (a, b) { return a.percent - b.percent; })[0];
    var courses = courseCards(R);
    var p = R.profile || {}, role = A && R.careerRole;
    var head0 = '<div class="sdsh"><div><h3 style="margin:0">Your skill report</h3><p class="meta" style="margin:4px 0 0" data-keep>Taken on ' + (dt(R.createdAt) || dt(Date.now())) + (p.goal ? ' · Goal: ' + esc(p.goal) : '') + '</p></div>' + '</div>';
    var roleBox = role ? '<div class="sprole"><span class="ic">' + esc(role.icon) + '</span><div class="x"><small>Career role</small><b>' + esc(role.title) + '</b>' +
      (R.roleReadiness != null ? '<div class="rb"><i style="width:' + R.roleReadiness + '%"></i></div><small>Role readiness, from your scores against what the role needs</small>' : '') + '</div>' +
      (R.roleReadiness != null ? '<span class="pc">' + R.roleReadiness + '%</span>' : '') + '</div>' : '';
    var focus = A && weak ? (R.gaps && R.gaps.length ? 'Focus first on <b>' + esc(R.gaps[0].title) + '</b>.' : 'You meet the target in every area. 🎉') : weak ? 'Focus first on <b>' + esc(weak.title) + '</b>.' : '';
    var main = '<div class="sprep"><div class="card" style="text-align:center;margin:0"><div class="spring" style="' + ring + '"><div><b>' + R.overallPercent + '%</b><span class="meta" style="font-size:12px">overall</span></div></div>' + badge(R.overallLevel) +
      '<p class="meta" style="margin:12px 0 0;font-size:13.5px">' + focus + (p.hours ? '<br>With ' + esc(p.hours) + ' a week, take one course at a time.' : '') + '</p></div>' +
      '<div class="card" style="margin:0"><h4 style="margin:0 0 4px">Skills by area' + (A ? ' <span class="meta" style="font-weight:400;font-size:12px">(orange mark = target for your role)</span>' : '') + '</h4>' + areas + '</div></div>';
    // the skill gaps: how far each area is from the role's target, and the topics to learn next
    var gaps = '';
    if (A) {
      var g = (R.gaps || []).map(function (x) {
        return '<div class="spgap"><h4>' + (x.icon || '') + ' ' + esc(x.title) + '</h4><div class="meta">' + x.percent + '% now · ' + x.targetPercent + '% needed · <b>' + x.gapPercent + ' points to go</b></div>' +
          ((x.missedTopics || []).length ? '<div>' + x.missedTopics.map(function (t) { return '<span class="spchip">' + esc(t) + '</span>'; }).join('') + '</div>' : '') + '</div>';
      }).join('') + (R.strengths || []).map(function (x) {
        return '<div class="spgap ok"><h4>' + (x.icon || '') + ' ' + esc(x.title) + ' ✓</h4><div class="meta">' + x.percent + '% · target ' + x.targetPercent + '% reached</div>' +
          ((x.missedTopics || []).length ? '<div>' + x.missedTopics.map(function (t) { return '<span class="spchip">' + esc(t) + '</span>'; }).join('') + '</div>' : '') + '</div>';
      }).join('');
      if (g) gaps = '<h3 class="sds" style="margin-top:26px">Your skill gaps</h3><p class="meta" style="margin:-4px 0 12px">Topics to learn next are the ones you missed in the technical round.</p><div class="spgaps">' + g + '</div>';
    }
    var tips = A && (R.tips || []).length ? '<div class="card sptips"><h4 style="margin:0 0 6px">📚 How you learn best</h4><ul style="margin:0;padding-left:18px">' + R.tips.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' +
      ((R.interests || []).length ? '<div class="meta" style="margin-top:8px">Interests: ' + R.interests.map(function (x) { return esc(x.icon + ' ' + x.title); }).join(' · ') + '</div>' : '') + '</div>' : '';
    var P = A && R.suggestedPackage, pkg;
    if (P) pkg = pkgCard(R, P);
    else {
      pkg = '<div class="sphome" style="margin-top:22px"><span class="ic">📦</span><div class="x"><b>Suggested package: ' + esc(pkName(R.recommendedPackage)) + '</b><div class="meta">Covers the ' + (R.recommendedCourses || []).length + ' courses above.</div></div>' +
        '<button type="button" class="btn" onclick="spGateClose();sdTab(\'plans\')">See packages →</button></div>';
    }
    return head0 + roleBox + main + gaps +
      (courses ? '<h3 class="sds" style="margin-top:26px">Recommended courses for you</h3><div class="sprc">' + courses + '</div>' : '') + pkg + tips;
  }
  w.spAssess = function (score) {
    who();
    loadReport(); if (score) loadMine(); // the full report suggests a package (priced for this learner)
    if (SP.report === undefined) return '<p class="meta">Loading your skill report…</p>';
    if (!SP.report && !SP.reportOk) return '<div class="spw"><div class="spq spoff"><span class="ic">🛠️</span><h2>Skill assessment unavailable</h2><p class="meta">' + esc(offWhy(SP.offStatus)) + '</p></div></div>';
    if (SP.report && score) return report(SP.report);
    if (SP.report) return '<div class="spw"><div class="spq" style="text-align:center"><div style="font-size:48px">✅</div><h2 style="margin:8px 0">Skill assessment completed</h2>' +
      '<p class="meta" style="max-width:520px;margin:0 auto 18px">' + (SP.report.method == 'mirp' ? 'You chose the MIRP program.' : 'Your skill level is <b>' + SP.report.overallPercent + '%</b>.') + ' The assessment is taken once; your full report, recommended courses and package are on Assessment Score.</p>' +
      '<button type="button" class="btn" onclick="sdTab(\'score\')">View my assessment score →</button></div></div>';
    return '<div class="spw"><div class="spq" style="text-align:center"><div style="font-size:48px">🎯</div><h2 style="margin:8px 0">Find your skill level in 5 minutes</h2>' +
      '<p class="meta" style="max-width:520px;margin:0 auto 18px">Tell us your career goal, interests and how you like to work, then answer technical questions that adapt to you. You get a skill-gap report for your role, the InGage courses that close the gaps, and the package that suits you best.</p>' +
            '<button type="button" class="btn" onclick="spStart()">Start the assessment →</button><p class="meta" style="margin:12px 0 0">You can take it once, so take your time.</p></div></div>';
  };
  // where the learner is: 0 new (no skill report), 1 assessment completed, 2 paid. null while the report is still loading.
  // When the server cannot say (not updated / offline) the menu is not locked: stage 1.
  w.spStage = function (paid) {
    who(); loadReport(); // packages are not fetched for the menu: an active package has opened its courses (enrolments)
    if (paid || (SP.mine && (SP.mine.active || (SP.mine.subscriptions || []).some(function (x) { return x.status == 'active' || x.status == 'expired'; })))) return 2;
    if (SP.report === undefined) return null;
    return SP.report || !SP.reportOk ? 1 : 0;
  };
  // the card on the dashboard home
  w.spHomeCard = function () {
    who();
    loadReport();
    var R = SP.report;
    if (R === undefined || (!R && !SP.reportOk)) return ''; // the server cannot say (e.g. not updated yet): no start card
    if (!R) return '<div class="sphome"><span class="ic">🎯</span><div class="x"><b>Take your free skill assessment</b><div class="meta">5 minutes · get your skill report and the courses that fit you.</div></div><button type="button" class="btn" onclick="spStart()">Start →</button></div>';
    if (R.method == 'mirp') return '<div class="sphome"><span class="ic">🏭</span><div class="x"><b>Assessment complete: MIRP</b><div class="meta">Suggested: ' + esc(pkName(R.recommendedPackage || 'silver')) + ' package with the MIRP course.</div></div>' +
      '<button type="button" class="btn o" onclick="sdTab(\'score\')">View report</button></div>';
    return '<div class="sphome"><span class="ic">📊</span><div class="x"><b>Your skill level: ' + R.overallPercent + '%</b> ' + badge(R.overallLevel) +
      (R.careerRole && R.roleReadiness != null ? '<div class="meta"><b>' + esc(R.careerRole.title) + '</b> · ' + R.roleReadiness + '% ready</div>' : '') +
      '<div class="meta">' + R.scores.map(function (s) { return esc(s.title) + ' ' + s.percent + '%'; }).join(' · ') + '</div></div>' +
      '<button type="button" class="btn o" onclick="sdTab(\'score\')">View report</button></div>';
  };

  /* ---------- Packages ---------- */
  function owned() { var e = w.myE ? w.myE() : {}; return Object.keys(e).map(Number); }
  // courses a package can open that the learner does not have yet (the server checks the same)
  // code: a package; a course limited to some packages (pk, e.g. MIRP: Silver, Gold, Platinum) is left out of the others
  function openable(code) {
    var mine = owned();
    return (w.cxVis ? w.cxVis() : w.C || []).filter(function (c) { return !c.hid && !c.soon && +c.f > 0 && mine.indexOf(+c.i) < 0 && (!code || !c.pk || !c.pk.length || c.pk.indexOf(code) > -1); });
  }
  // what THIS learner pays (worked out by the server): the price, less the credit of a package they bought before
  var effective = function (p) { return p.pay && p.pay.amount != null ? p.pay.amount : p.price; };
  var creditOf = function (p) { return (p.pay && p.pay.creditApplied) || 0; };
  function priceBox(p) {
    var c = creditOf(p);
    return '<div class="spcr"><span>Price <b>' + rs(p.price) + '</b></span>' + (c ? '<span>Credit applied (' + esc(p.pay.creditFrom || 'earlier package') + ') <b>− ' + rs(c) + '</b></span>' : '') +
      '<span class="eff">You pay <b>' + rs(effective(p)) + '</b></span></div>';
  }
  // "Bronze → Silver · Credit applied − ₹500", or what buying this package earns toward the next one
  function creditTag(p) {
    var c = creditOf(p);
    if (c) return '<div class="pkcr on" title="' + esc(p.pay.creditFrom || '') + ' bought: ' + rs(c) + ' off ' + esc(p.name) + '"><small>' + esc(p.pay.creditFrom || 'Earlier package') + ' → ' + esc(p.name) + '</small>🎁 Credit applied <b>− ' + rs(c) + '</b></div>';
    return p.skillCredit ? '<div class="pkcr" title="Once this package is paid, its credit comes off a higher package">🏅 Buy it: get ' + rs(p.skillCredit) + ' off your next upgrade</div>' : '';
  }
  var CREDIT_NOTE = '<p class="spnote">Every package you buy gives you credit: Bronze ₹500, Silver ₹1,000, Gold ₹1,500, Platinum ₹2,000. It comes off the next higher package (Bronze → Silver → Gold → Platinum; Platinum again for Platinum), once, after your payment is confirmed.</p>';
  // the courses the skill assessment recommended (MIRP: the MIRP course), newest report; numbers
  function recNums() { return ((SP.report && SP.report.recommendedCourses) || []).map(function (c) { return +c.courseNumber; }); }
  // a banner above the package cards (the cards stay short): the courses the skill assessment recommended and the package
  // that fits them; MIRP: the MIRP course with Silver
  function recBanner() {
    var R = SP.report, list = (R && R.recommendedCourses) || [];
    if (!list.length) return '';
    var P = ((SP.mine && SP.mine.packages) || []).filter(function (p) { return p.packageCode == R.recommendedPackage; })[0];
    return '<div class="sprecb"><span class="ic">' + (R.method == 'mirp' ? '🏭' : '📚') + '</span><div class="x"><small>From your skill assessment' + (R.method == 'mirp' ? ' · you are interested in MIRP' : '') + '</small>' +
      '<b>Your recommended course' + (list.length == 1 ? '' : 's') + '</b><div class="ch">' + list.map(function (c) { var cc = w.cf ? w.cf(c.courseNumber) : null;
        return '<button type="button" onclick="show(' + (+c.courseNumber) + ')">' + esc((cc && cc.e) || '📘') + ' ' + esc((cc && cc.t) || c.title) + '</button>'; }).join('') + '</div></div>' +
      (P ? '<div class="pk1"><small>Best package</small><b>' + esc(P.name) + '</b><button type="button" class="btn hbsm" onclick="spBuy(\'' + esc(P.packageCode) + '\')">Choose ' + esc(P.name) + ' →</button></div>' : '') + '</div>';
  }
  var nCourses = function (k) { return k == null ? 'all courses' : k + ' course' + (k == 1 ? '' : 's'); };
  function activeView(A) {
    var used = (A.coursesUnlocked || []).length, all = A.courseLimit == null, left = all ? null : Math.max(0, A.courseLimit - used);
    var rn = recNums(), list = openable(A.packageCode).sort(function (a, b) { return (rn.indexOf(+b.i) > -1) - (rn.indexOf(+a.i) > -1); }).map(function (c) {
      return '<div class="spcl"><div><b>' + esc(c.t) + '</b>' + (rn.indexOf(+c.i) > -1 ? ' <span class="qst ok">⭐ Recommended for you</span>' : '') + '<div class="meta">' + esc(w.catOf ? w.catOf(c) : c.d) + ' · ' + rs(c.f) + ' alone</div></div>' +
        (all || left > 0 ? '<button type="button" class="btn hbsm" onclick="spUnlock(' + c.i + ')">Open course</button>' : '') + '</div>';
    }).join('');
    return '<div class="spact"><small style="opacity:.85">Your package</small><h2>' + esc(A.packageName) + ' · ' + (all ? 'all courses' : A.courseLimit + ' course' + (A.courseLimit == 1 ? '' : 's')) + '</h2>' +
      '<p class="meta" style="margin:0" data-keep>Valid till <b style="color:#fff">' + dt(A.endsOn) + '</b> · ' + (all ? used + ' opened' : used + ' of ' + A.courseLimit + ' opened · ' + left + ' left') + (A.invoiceNumber ? ' · Invoice ' + esc(A.invoiceNumber) : '') + '</p>' +
      (A.skillCredit ? '<p class="meta" style="margin:6px 0 0" data-keep>' + (A.creditAvailable ? '🎁 <b style="color:#fff">' + rs(A.skillCredit) + '</b> credit ready for your upgrade' : '✅ Its ' + rs(A.skillCredit) + ' credit has been used') + '</p>' : '') + '</div>' +
      (all || left > 0 ? '<h3 class="sds">Choose a course to open</h3><div class="card" style="margin:0 0 18px">' + (list || '<p class="meta" style="margin:0">You already have every course. 🎉</p>') + '</div>'
        : '<div class="card" style="margin:0 0 18px"><b>All ' + A.courseLimit + ' courses of your package are open.</b><p class="meta" style="margin:6px 0 0">Choose a bigger package below to open more courses.</p></div>');
  }
  w.spPlans = function () {
    who();
    loadMine(); loadReport();
    var M = SP.mine;
    if (M === undefined) return '<p class="meta">Loading packages…</p>';
    if (!M || !M.packages) return '<div class="spw"><div class="spq spoff"><span class="ic">🛠️</span><h2>Packages unavailable</h2><p class="meta">' + esc(SP.mineStatus == 404 ? 'Packages are not available yet. Why: the InGage server has not been updated with them. Please try again later.' : offWhy(SP.mineStatus).replace('The skill assessment', 'Packages').replace('could not open', 'could not load')) + '</p></div></div>';
    if (SP.pick && pkOf(SP.pick.code)) return pickPage(pkOf(SP.pick.code));
    var rec = SP.report && SP.report.recommendedPackage, A = M.active, pend = (M.subscriptions || []).filter(function (s) { return s.status == 'pending'; })[0];
    var cards = M.packages.map(function (p) {
      var isRec = p.packageCode == rec, n = p.courseLimit == null ? 'All courses (unlimited)' : p.courseLimit + ' course' + (p.courseLimit == 1 ? '' : 's');
      // a short card: price, what it opens and 3 highlights; everything else folds out (See all features)
      var F = p.features || [], li = function (f) { return '<li' + (f[1] ? '' : ' class="no"') + '><span><small>' + esc(f[0]) + '</small>' + esc(f[1] || 'Not included') + '</span></li>'; };
      var key = F.filter(function (f) { return /^(Courses|Projects|Certification)$/.test(f[0]); }), more = F.filter(function (f) { return key.indexOf(f) < 0; });
      return '<div class="pk' + (isRec ? ' rec' : '') + '" tabindex="0">' + (isRec ? '<span class="sptag">⭐ Best for you</span>' : '') +
        '<div class="pkh"><span class="dot" style="background:' + esc(p.color || '#0b3272') + '"></span><div><h3>' + esc(p.name) + '</h3>' + (p.stage ? '<span class="stg">' + esc(p.stage) + '</span>' : '') + '</div></div>' +
        '<div class="pr">' + rs(effective(p)) + (effective(p) < p.price ? ' <s>' + rs(p.price) + '</s>' : '') + '</div>' + creditTag(p) +
        '<div class="pkn">📚 Opens <b>' + n + '</b></div>' +
        (F.length ? '<ul class="spfeat">' + key.map(li).join('') + '</ul><details class="pkmore"><summary>See all features</summary><ul class="spfeat">' + more.map(li).join('') + '</ul>' +
          (p.note ? '<p class="spnote" style="margin:6px 0 0">' + esc(p.note) + '</p>' : '') + '</details>'
          : '<ul><li>Certificates &amp; projects</li></ul>') +
        '<button type="button" class="btn' + (isRec ? '' : ' o') + '" onclick="spBuy(\'' + esc(p.packageCode) + '\')"' + (pend ? ' disabled' : '') + '>Choose ' + esc(p.name) + ' →</button></div>';
    }).join('');
    var hist = (M.subscriptions || []).map(function (s) {
      var st = { active: '<span class="qst ok">Active</span>', pending: '<span class="qst pend">Under verification</span>', rejected: '<span class="qst rej">Rejected</span>', expired: '<span class="qst">Expired</span>' }[s.status] || esc(s.status);
      return '<div class="spcl"><div><b>' + esc(s.packageName) + '</b> · ' + rs(s.amountPaid || s.price) + (s.creditApplied ? ' <span class="meta">(' + rs(s.price) + ' − ' + rs(s.creditApplied) + ' credit)</span>' : '') + (s.creditAvailable ? ' <span class="qst ok">🎁 ' + rs(s.skillCredit) + ' credit earned</span>' : '') + '<div class="meta">' + dt(s.createdAt) + ' · ' + esc(s.paymentMethod || '') + (s.paymentReference ? ' · ' + esc(s.paymentReference) : '') + '</div></div>' + st + '</div>';
    }).join('');
    return (A ? activeView(A) : '<div class="sdsh"><div><h3 style="margin:0">Yearly packages</h3><p class="meta" style="margin:4px 0 0">One payment, many courses: open the courses you choose, any time during the year.</p></div>' +
        (SP.report || !SP.reportOk ? '' : '<button type="button" class="lk" onclick="spStart()">Not sure? Take the skill assessment →</button>') + '</div>') +
      (pend ? '<div class="card" style="margin:0 0 16px;border-color:#f3d48b;background:#fffaf0"><b>⏳ ' + esc(pend.packageName) + ' package: payment under verification</b><p class="meta" style="margin:6px 0 0">UTR ' + esc(pend.paymentReference || '') + '. Your package starts as soon as our team confirms the payment, usually within a few working hours.</p></div>' : '') +
      (A ? '<h3 class="sds">Upgrade or renew</h3>' : '') + (M.credit && M.credit.amount ? '<div class="spcred" role="status"><span style="font-size:22px">🎁</span><div><b>' + rs(M.credit.amount) + ' credit</b> from your ' + esc(M.credit.fromPackage || '') + ' package. It comes off a higher package (shown on its card).</div></div>' : '') + (A ? '' : recBanner()) + '<div class="sppk">' + cards + '</div>' + CREDIT_NOTE +
      (hist ? '<h3 class="sds" style="margin-top:26px">My package payments</h3><div class="card" style="margin:0" data-keep>' + hist + '</div>' : '');
  };

  // step 1 after choosing a package: pick its courses on the Packages page itself (recommended ones first and ticked), then pay
  function pickData(p) {
    var V = openable(p.packageCode), byN = {}, rec = ((SP.report && SP.report.recommendedCourses) || []).map(function (c) { return +c.courseNumber; });
    V.forEach(function (c) { byN[+c.i] = c; });
    var recV = rec.filter(function (n) { return byN[n]; }).map(function (n) { return byN[n]; });
    return { V: V, recV: recV, rest: V.filter(function (c) { return rec.indexOf(+c.i) < 0; }), max: p.courseLimit == null ? V.length : Math.min(p.courseLimit, V.length) };
  }
  var pkOf = function (code) { return ((SP.mine && SP.mine.packages) || []).filter(function (x) { return x.packageCode == code; })[0]; };
  w.spBuy = function (code) {
    var p = pkOf(code); if (!p) return;
    var D = pickData(p);
    if (!D.V.length) return w.Swal && w.Swal.fire({ icon: 'info', title: 'You already have every course', text: 'There is no course left to open with a package.' });
    SP.pick = { code: p.packageCode, sel: D.recV.slice(0, D.max).map(function (c) { return +c.i; }), err: '' };
    redraw(); w.scrollTo(0, 0);
  };
  w.spPickX = function () { SP.pick = null; redraw(); w.scrollTo(0, 0); };
  // tick / untick: only the counter, the limit and the button change (no repaint, the list keeps its scroll)
  w.spPickT = function (n, on) {
    var P = SP.pick, p = P && pkOf(P.code); if (!p) return;
    var max = pickData(p).max, i = P.sel.indexOf(+n);
    P.err = '';
    if (on && i < 0) { if (p.courseLimit == null || P.sel.length < max) P.sel.push(+n); else P.err = 'You have chosen ' + max + ' of ' + max + '. Remove one to choose another.'; }
    if (!on && i > -1) P.sel.splice(i, 1);
    pickSync(p, max);
  };
  var pickTitle = function (n) { var c = w.cf ? w.cf(n) : null; return c ? c.t : 'Course ' + n; };
  // the chosen courses in the side panel, each with × to remove it
  function pickChosen(p, max) {
    var P = SP.pick, k = P.sel.length;
    return P.sel.length ? '<ol class="sppsel">' + P.sel.map(function (n) { return '<li><span>' + esc(pickTitle(n)) + '</span><button type="button" class="sppx" aria-label="Remove ' + esc(pickTitle(n)) + '" onclick="spPickT(' + (+n) + ',false)">×</button></li>'; }).join('') + '</ol>' +
      (p.courseLimit != null && k < max ? '<p class="meta sppleft">' + (max - k) + ' more to choose</p>' : '')
      : '<p class="meta sppempty">No course chosen yet. Tick the courses you want on the left.</p>';
  }
  function pickSync(p, max) {
    var P = SP.pick, k = P.sel.length, n = $('sppickn'), go = $('sppickgo'), e = $('sppicke'), ch = $('sppch'), bar = $('sppbar');
    if (n) n.textContent = k + (p.courseLimit == null ? '' : ' of ' + max) + ' chosen';
    if (bar) bar.style.width = (p.courseLimit == null ? (k ? 100 : 0) : Math.round(100 * k / Math.max(1, max))) + '%';
    if (go) go.disabled = !k;
    if (e) e.textContent = P.err || '';
    if (ch) ch.innerHTML = pickChosen(p, max);
    var full = p.courseLimit != null && k >= max;
    [].forEach.call(d.querySelectorAll('.sppickl input'), function (x) { x.checked = P.sel.indexOf(+x.value) > -1; x.disabled = false; x.closest('.sppick').classList.toggle('on', x.checked); });
    var l = d.querySelector('.sppickl'); if (l) l.classList.toggle('full', full);
  }
  // search and category: only hides rows (what is chosen stays chosen)
  w.spPickF = function () {
    var q = String(($('sppq') || {}).value || '').trim().toLowerCase(), cat = String(($('sppcat') || {}).value || ''), any = 0;
    [].forEach.call(d.querySelectorAll('.sppsec'), function (sec) {
      var n = 0;
      [].forEach.call(sec.querySelectorAll('.sppick'), function (r) { var ok = (!q || r.getAttribute('data-q').indexOf(q) > -1) && (!cat || r.getAttribute('data-cat') == cat); r.hidden = !ok; if (ok) n++; });
      sec.hidden = !n; any += n;
    });
    var none = $('sppnone'); if (none) none.hidden = !!any;
  };
  w.spPickGo = function () {
    var P = SP.pick, p = P && pkOf(P.code); if (!p) return;
    if (!P.sel.length) { P.err = 'Choose at least one course.'; return pickSync(p, pickData(p).max); }
    var courses = P.sel.slice(); SP.pick = null; redraw();
    // payment goes through the Fee Payment form ("I already paid" with the receipt, or online when it is on)
    if (w.hubPayPackage) return w.hubPayPackage({ code: p.packageCode, name: p.name, amount: effective(p), price: p.price, credit: creditOf(p), creditFrom: p.pay && p.pay.creditFrom, courses: courses, titles: courses.map(function (n) { var c = w.cf ? w.cf(n) : null; return c ? c.t : 'Course ' + n; }) });
    payFor(p, courses);
  };
  function pickPage(p) {
    var P = SP.pick, D = pickData(p), max = D.max, k = P.sel.length, full = p.courseLimit != null && k >= max;
    var catOf = function (c) { return String(w.catOf ? w.catOf(c) : c.d || ''); };
    var row = function (c, rec) {
      var on = P.sel.indexOf(+c.i) > -1, cat = catOf(c);
      return '<label class="sppick' + (on ? ' on' : '') + (rec ? ' rec' : '') + '" data-cat="' + esc(cat) + '" data-q="' + esc((c.t + ' ' + cat).toLowerCase()) + '"><input type="checkbox" value="' + (+c.i) + '"' + (on ? ' checked' : '') + ' onchange="spPickT(' + (+c.i) + ',this.checked)">' +
        '<span class="x"><b>' + esc(c.t) + '</b><span class="meta">' + esc(cat) + (+c.h > 0 ? ' · ' + (+c.h) + ' hours' : '') + ' · ' + rs(c.f) + ' alone</span></span><span class="sppok" aria-hidden="true">✓</span></label>';
    };
    var cats = []; D.V.forEach(function (c) { var t = catOf(c); if (t && cats.indexOf(t) < 0) cats.push(t); }); cats.sort();
    var sec = function (title, sub, list, rec) { return list.length ? '<div class="sppsec"><h4>' + title + (sub ? ' <small>' + sub + '</small>' : '') + '</h4><div class="sppgrid">' + list.map(function (c) { return row(c, rec); }).join('') + '</div></div>' : ''; };
    return '<div class="sppg"><button type="button" class="lk sdback" onclick="spPickX()">← All packages</button>' +
      '<h2 style="margin:0 0 4px">Choose your courses</h2><p class="meta" style="margin:0 0 16px">Your <b>' + esc(p.name) + '</b> package opens <b>' + nCourses(p.courseLimit) + '</b>. Choose ' + (p.courseLimit == null ? 'the courses you want' : 'up to ' + max) + '; they open as soon as your payment is confirmed.</p>' +
      '<div class="sppgg"><div>' +
      '<div class="sppbarw"><div class="spptop"><p class="sppickn" id="sppickn">' + k + (p.courseLimit == null ? '' : ' of ' + max) + ' chosen</p><div class="sppprog"><i id="sppbar" style="width:' + (p.courseLimit == null ? (k ? 100 : 0) : Math.round(100 * k / Math.max(1, max))) + '%"></i></div></div>' +
      '<div class="sppfil"><input type="search" id="sppq" placeholder="🔍 Search courses" aria-label="Search courses" oninput="spPickF()">' +
      (cats.length > 1 ? '<select id="sppcat" aria-label="Category" onchange="spPickF()"><option value="">All categories</option>' + cats.map(function (t) { return '<option>' + esc(t) + '</option>'; }).join('') + '</select>' : '') + '</div></div>' +
      '<div class="sppickl sppgl' + (full ? ' full' : '') + '">' +
      sec(D.recV.length ? '⭐ Recommended for you' : '', D.recV.length ? 'from your skill assessment' : '', D.recV, true) +
      sec(D.recV.length ? 'Other courses' : 'Courses', '', D.rest, false) +
      '<p class="meta sppnone" id="sppnone" hidden>No course matches your search.</p></div></div>' +
      '<aside class="card sppgs"><div class="pkh"><span class="dot" style="background:' + esc(p.color || '#0b3272') + '"></span><div><h3 style="margin:0">' + esc(p.name) + '</h3>' + (p.stage ? '<span class="stg">' + esc(p.stage) + '</span>' : '') + '</div></div>' +
      priceBox(p) + '<p class="meta" style="margin:10px 0 6px">📚 Opens ' + nCourses(p.courseLimit) + ' · valid for a year</p>' +
      '<h4 class="spph">Your courses</h4><div id="sppch">' + pickChosen(p, max) + '</div>' +
      '<p class="sppe" id="sppicke" role="alert">' + esc(P.err || '') + '</p>' +
      '<button type="button" class="btn" id="sppickgo" style="width:100%"' + (k ? '' : ' disabled') + ' onclick="spPickGo()">Continue to payment →</button>' +
      '<button type="button" class="btn o" style="width:100%;margin-top:8px" onclick="spPickX()">Cancel</button></aside></div></div>';
  }
  // after a package payment on the Fee Payment form: the dashboard shows it as under verification
  w.spRefresh = function () { loadMine(true); };
  // step 2 (only when the Fee Payment form is not on the page): pay for the package here, by Scan QR or CCAvenue
  function payFor(p, courses) {
    var names = courses.map(function (n) { var c = w.cf ? w.cf(n) : null; return c ? c.t : 'Course ' + n; });
    var list = '<div style="text-align:left;font-size:13.5px;margin:10px 0 0"><b>Courses:</b> ' + names.map(esc).join(', ') + '</div>';
    var useQr = w.qrOn && w.qrOn();
    // online: CCAvenue (UPI, cards, net banking); when it cannot start, the learner is told why
    // online: the learner picks UPI, card (debit/credit) or net banking; CCAvenue's page opens on that tab
    var pick = function () { return w.payPickHtml ? '<div style="margin-top:14px;text-align:left"><b style="font-size:14px">Pay with</b>' + w.payPickHtml('sp_pm') + '</div>' : ''; };
    var picked = function () { return w.payPickVal ? w.payPickVal('sp_pm') : undefined; };
    var online = function (method) {
      if (method === undefined && w.payPickHtml) {
        return w.Swal.fire({ title: 'Pay online · ' + rs(effective(p)), html: pick(), showCancelButton: true, confirmButtonText: 'Continue to pay →', preConfirm: picked })
          .then(function (r) { if (r.isConfirmed) online(r.value || ''); });
      }
      if (!w.payCheckout) return w.Swal.fire({ icon: 'error', title: 'Online payment unavailable', text: 'Online payment could not start. Why: the payment page did not load. Please refresh the page and try again.' });
      w.payCheckout({ method: method || undefined, amount: effective(p), title: p.name + ' package', packageCode: p.packageCode, courses: courses, email: w.US && w.US.email }, function (err) {
        if (err && err != 'cancelled') w.Swal.fire({ icon: 'error', title: /not available|could not start/.test(String(err)) ? 'Online payment unavailable' : 'Payment could not start', text: String(err), confirmButtonText: 'OK' });
      });
    };
    var onlineOn = !w.onlinePayOn || w.onlinePayOn();
    if (!useQr && !onlineOn) return w.Swal.fire({ icon: 'info', title: 'Payment by QR is not set up yet', html: 'Please WhatsApp <b>99416 56492</b> and we will help you buy the ' + esc(p.name) + ' package.' });
    if (!useQr) {
      return w.Swal.fire({ title: p.name + ' package', html: 'Pay <b>' + rs(effective(p)) + '</b> (' + nCourses(p.courseLimit) + ').' + list +
        '<div style="max-width:300px;margin:12px auto 0;text-align:left">' + priceBox(p) + '</div>' + CREDIT_NOTE + pick(), showCancelButton: true, confirmButtonText: 'Pay online →', preConfirm: picked }).then(function (r) {
        if (r.isConfirmed) online(r.value || '');
      });
    }
    var u = (w.CFG && w.CFG.upi) || {}, pic = w.qrPic ? w.qrPic() : '', id = String(u.id || '').trim();
    var link = id ? 'upi://pay?pa=' + id + '&pn=' + encodeURIComponent(u.name || 'ingage EduTech') + '&am=' + Number(effective(p)).toFixed(2) + '&cu=INR&tn=' + encodeURIComponent(('ingage ' + p.name + ' package').slice(0, 50)) : '';
    w.Swal.fire({
      title: p.name + ' package · ' + rs(effective(p)),
      html: '<div class="spqr"><div class="qrc" id="spqrbox">' + (pic ? '<img src="' + esc(pic) + '" alt="UPI QR code">' : 'Loading QR…') + '</div><div style="flex:1;min-width:200px;font-size:14px">' +
        '<ol style="margin:0 0 10px;padding-left:18px;line-height:1.6"><li>Open GPay, PhonePe, Paytm or any UPI app.</li><li>Scan the QR' + (pic ? ' and enter <b>' + rs(effective(p)) + '</b>' : '') + '.</li><li>Copy the 12-digit UTR and paste it below.</li></ol>' +
        (id ? '<div class="meta">UPI ID: <b>' + esc(id) + '</b></div>' : '') + '</div></div>' +
        '<label for="sputr" style="display:block;text-align:left;margin:14px 0 4px;font-weight:600">UPI transaction ID (UTR)</label><input id="sputr" class="swal2-input" style="margin:0;width:100%" inputmode="numeric" maxlength="14" autocomplete="off" placeholder="12-digit UTR">' +
        list + '<p class="meta" style="font-size:12.5px;text-align:left;margin:8px 0 0">Your package and these courses start after our team confirms the payment.</p>',
      width: 'min(620px,96vw)', showCancelButton: true, confirmButtonText: 'Submit for verification', focusConfirm: false,
      showDenyButton: onlineOn, denyButtonText: '💳 Pay online instead', denyButtonColor: '#0b3272', // UPI / card / net banking on CCAvenue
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
            c.packages.qr({ packageCode: p.packageCode, courses: courses, upiReference: utr, billing: { name: (w.US && w.US.name) || '' } }).then(function (r) {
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
      w.Swal.fire({ icon: 'info', title: 'Payment under verification ⏳', html: 'We received your UTR for the <b>' + esc(p.name) + '</b> package.<br>It starts, with your chosen courses, as soon as our team confirms the payment.' });
    });
  }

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

  /* ---------- Admin → Skill scores: every learner's skill assessment (GET /api/admin/skills-packages) ---------- */
  var AS = { rows: null, subs: [], busy: false, err: '', q: '' };
  function adSkillsLoad() {
    if (AS.busy) return; AS.busy = true; AS.err = '';
    client(function (c) {
      if (!c.admin) { AS.busy = false; AS.err = 'The InGage server is not connected.'; return w.adRender && w.adRender(); }
      c.admin('skills-packages', { limit: 500 }).then(function (r) {
        AS.busy = false;
        if (r.error) AS.err = r.status == 401 || r.status == 403 ? 'Only staff can see the skill scores. Please log in again as staff.' : (r.error.message || 'Could not load the skill scores (error ' + (r.status || '?') + ').');
        else { AS.rows = (r.data && r.data.assessments) || []; AS.subs = (r.data && r.data.subscriptions) || []; }
        try { if (w.location.hash == '#admin' && (w.AT == 'ln' || w.AT == 'sk' || w.AT == 'mirp') && w.adRender) w.adRender(); } catch (e) { /* the page has closed */ }
      }, function () { AS.busy = false; AS.err = 'No connection to the InGage server.'; try { if (w.adRender) w.adRender(); } catch (e) { /* the page has closed */ } });
    });
  }
  var lvlColor = function (l) { return /advanced|expert/i.test(l) ? '#15803d' : /intermediate/i.test(l) ? '#b45309' : '#b91c1c'; };
  w.adSkillsQ = function (v) { AS.q = v; var b = $('adskt'); if (b) b.innerHTML = adSkillsRows(); };
  w.adSkillsReload = function () { AS.rows = null; adSkillsLoad(); if (w.adRender) w.adRender(); };
  function adSkillsRows() {
    var q = String(AS.q || '').trim().toLowerCase();
    // only the newest assessment of each learner (the list comes newest first)
    var seen = {}, list = (AS.rows || []).filter(function (a) { var k = String(a.email || a.id).toLowerCase(); if (seen[k]) return false; seen[k] = 1; return true; });
    var pkg = {}; AS.subs.forEach(function (x) { var k = String(x.email || '').toLowerCase(); if (!pkg[k] && (x.status == 'active' || x.status == 'pending')) pkg[k] = x; });
    list = list.filter(function (a) { var p = a.personal || {}; return !q || [p.fullName, a.email, p.institution, p.city].join(' ').toLowerCase().indexOf(q) > -1; });
    if (!list.length) return '<tr><td colspan="7" class="meta" style="padding:14px 8px">' + (q ? 'No learner matches “' + esc(AS.q) + '”.' : 'No learner has taken the skill assessment yet.') + '</td></tr>';
    return list.map(function (a) {
      var p = a.personal || {}, k = String(a.email || '').toLowerCase(), sub = pkg[k], mi = (a.profile || {}).mirpInterest;
      var areas = (a.scores || []).map(function (x) { return '<div style="margin:0 0 3px">' + esc(x.title || x.area) + ': <b>' + (x.percent != null ? x.percent : '—') + '%</b> <span class="meta" style="font-size:12px">(' + (x.correct || 0) + '/' + (x.total || 0) + ' right' + (x.selfRating ? ', self ' + x.selfRating + '/5' : '') + ')</span></div>'; }).join('');
      var recs = (a.recommendedCourses || []).map(function (c) { var f = w.cf && w.cf(c.courseNumber); return f ? f.t : c.title || ('Course ' + c.courseNumber); });
      return '<tr><td><b>' + esc(p.fullName || '—') + '</b><div class="meta" style="font-size:12px">' + esc(a.email || '') + (p.phone ? '<br>' + esc(p.phone) : '') + '</div>' + (mi ? '<span class="admi ' + (mi == 'Interested' ? 'y' : 'n') + '">🏭 MIRP: ' + esc(mi) + '</span>' : '') + '</td>' +
        '<td>' + esc([p.institution, p.qualification].filter(Boolean).join(' · ') || '—') + '<div class="meta" style="font-size:12px">' + esc([p.city, p.state].filter(Boolean).join(', ')) + '</div></td>' +
        '<td><b style="font-size:18px">' + (a.overallPercent != null ? a.overallPercent + '%' : '—') + '</b><div style="font-size:12px;font-weight:700;color:' + lvlColor(a.overallLevel) + '">' + esc(a.overallLevel || '') + '</div>' +
        (a.careerRole ? '<div class="meta" style="font-size:12px">' + esc(a.careerRole.title) + (a.roleReadiness != null ? ' · ' + a.roleReadiness + '% ready' : '') + '</div>' : '') + '</td>' +
        '<td style="font-size:13px">' + (areas || '—') + '</td>' +
        '<td style="font-size:13px">' + (recs.length ? esc(recs.join(', ')) : '—') + '</td>' +
        '<td>' + esc(pkName(a.recommendedPackage) || '—') + (sub ? '<div class="meta" style="font-size:12px">Bought: ' + esc(sub.packageName) + (sub.status == 'pending' ? ' (verifying)' : '') + '</div>' : '') + '</td>' +
        '<td style="white-space:nowrap">' + esc(dt(a.createdAt)) + '</td></tr>';
    }).join('');
  }
  // the MIRP answers of a learner who chose MIRP in the assessment; others: their overall score
  function mirpAns(a) {
    if (a.method == 'mirp') return (a.mirp || []).map(function (x) { return esc(x.answer || '—'); }).join('<br>');
    return a.overallPercent != null ? 'Overall ' + a.overallPercent + '%' : '—';
  }
  // Admin → MIRP: the learners who said in the skill assessment they are interested (the newest assessment of each)
  w.adMirpLeads = function () {
    // the answers are on the InGage server (no server: this browser has no skill assessments)
    if (!(w.sbOn && w.sbOn())) return '<div class="card" style="margin-top:14px"><b>Interested in MIRP</b><p class="meta">The skill assessment answers come from the InGage server.</p></div>';
    if (AS.rows === null && !AS.err) adSkillsLoad();
    if (AS.err) return '<div class="card" style="margin-top:14px"><b>Interested in MIRP</b><p class="meta" style="color:#b91c1c">' + esc(AS.err) + '</p></div>';
    if (AS.rows === null) return '<div class="card" style="margin-top:14px"><b>Interested in MIRP</b><p class="meta">Loading…</p></div>';
    var seen = {}, all = AS.rows.filter(function (a) { var k = String(a.email || a.id).toLowerCase(); if (seen[k]) return false; seen[k] = 1; return true; });
    var yes = all.filter(function (a) { return (a.profile || {}).mirpInterest == 'Interested'; }), no = all.filter(function (a) { return (a.profile || {}).mirpInterest == 'Not interested'; }).length;
    return '<div class="card" style="margin-top:14px"><div class="jb"><b>Interested in MIRP (skill assessment) · ' + yes.length + '</b><button class="btn o" type="button" onclick="adMirpLeadsCsv()">⬇ Download CSV</button></div>' +
      '<p class="meta" style="margin:6px 0 10px">' + yes.length + ' interested · ' + no + ' not interested · ' + (all.length - yes.length - no) + ' not asked (assessment taken before the question was added).</p>' +
      (yes.length ? '<div class="tw"><table style="width:100%"><thead><tr><th align="left">Learner</th><th align="left">Phone</th><th align="left">College / qualification</th><th align="left">City</th><th align="left">MIRP answers</th><th align="left">Taken on</th></tr></thead><tbody>' +
        yes.map(function (a) { var p = a.personal || {}; return '<tr><td><b>' + esc(p.fullName || '—') + '</b><div class="meta" style="font-size:12px">' + esc(a.email || '') + '</div></td><td>' + esc(p.phone || '—') + '</td><td>' + esc([p.institution, p.qualification].filter(Boolean).join(' · ') || '—') + '</td><td>' + esc([p.city, p.state].filter(Boolean).join(', ') || '—') + '</td><td style="font-size:12.5px">' + mirpAns(a) + '</td><td style="white-space:nowrap">' + esc(dt(a.createdAt)) + '</td></tr>'; }).join('') +
        '</tbody></table></div>' : '<p class="meta">No learner has said they are interested yet.</p>') + '</div>';
  };
  w.adMirpLeadsCsv = function () {
    var seen = {}, all = (AS.rows || []).filter(function (a) { var k = String(a.email || a.id).toLowerCase(); if (seen[k]) return false; seen[k] = 1; return true; });
    w.csvDl('mirp-interested.csv', [['Name', 'Email', 'Phone', 'College', 'Qualification', 'City', 'State', 'MIRP interest', 'Plant experience', 'Job interest', 'Practical days', 'Can start', 'Overall %', 'Taken on']].concat(all.filter(function (a) { return (a.profile || {}).mirpInterest; }).map(function (a) {
      var p = a.personal || {}; return [p.fullName || '', a.email || '', p.phone || '', p.institution || '', p.qualification || '', p.city || '', p.state || '', a.profile.mirpInterest].concat(['mirpExperience', 'mirpRole', 'mirpPractical', 'mirpStart'].map(function (k) { var x = (a.mirp || []).filter(function (m) { return m.code == k; })[0]; return x ? x.answer || '' : ''; })).concat([a.overallPercent != null ? a.overallPercent : '', dt(a.createdAt)]);
    })));
  };

  /* ---------- Admin → Learners: one page, one row per learner ----------
   * The learner list (sign-in, courses, progress, MCQ), their latest skill assessment (GET /api/admin/skills-packages)
   * and MIRP (interest from the assessment, progress and readiness when enrolled), with filters and CSV downloads.
   * (It replaces the separate Skill scores and MIRP pages, which listed the same learners again.) */
  AS.f = 'all';
  function latestByEmail() {
    var m = {}; (AS.rows || []).forEach(function (a) { var k = String(a.email || '').toLowerCase(); if (k && !m[k]) m[k] = a; }); return m;
  }
  function peopleList() {
    var q = String(w.AQ || '').trim().toLowerCase(), sk = latestByEmail(), mi = w.adMirpMap ? w.adMirpMap() : {};
    var base = (w.adLearnRows ? w.adLearnRows() : []).map(function (x) { return Object.assign({}, x); }), have = {};
    base.forEach(function (x) { have[String(x.e).toLowerCase()] = 1; });
    // learners who took the assessment but are not in the list above (no courses saved in this browser yet)
    Object.keys(sk).forEach(function (k) {
      if (have[k]) return; var a = sk[k], p = a.personal || {};
      if (q && [p.fullName, k, p.institution, p.city].join(' ').toLowerCase().indexOf(q) < 0) return;
      base.push({ n: p.fullName || k.split('@')[0], e: k, o: p.institution || '', p: '—', st: 'Not enrolled', pr: '—', sc: '—' });
    });
    base.forEach(function (x) {
      var k = String(x.e).toLowerCase(), pe; x.a = sk[k] || null; x.m = mi[k] || null; x.mi = x.a ? (x.a.profile || {}).mirpInterest || '' : '';
      pe = (x.a && x.a.personal) || {}; x.o = x.o || pe.institution || ''; x.ph = pe.phone || ''; x.city = pe.city || ''; // college, phone and city from the skill assessment
    });
    return base;
  }
  var PF = [['all', 'All'], ['skill', 'Took the skill assessment'], ['mirpi', 'Interested in MIRP'], ['mirpe', 'Enrolled in MIRP']];
  function pf(x, f) { return f == 'skill' ? !!x.a : f == 'mirpi' ? x.mi == 'Interested' : f == 'mirpe' ? !!x.m : true; }
  function skillCell(a) {
    if (!a) return '<span class="meta">Not taken</span>';
    var pk = pkName(a.recommendedPackage), recs = (a.recommendedCourses || []).map(function (c) { var f = w.cf && w.cf(c.courseNumber); return f ? f.t : c.title || ('Course ' + c.courseNumber); });
    var head = a.method == 'mirp' ? '<b>🏭 MIRP route</b>' : '<b>' + (a.overallPercent != null ? a.overallPercent + '%' : '—') + '</b> <span style="font-size:12px;font-weight:700;color:' + lvlColor(a.overallLevel) + '">' + esc(a.overallLevel || '') + '</span>';
    var areas = (a.scores || []).map(function (x) { return '<div>' + esc(x.title || x.area) + ': <b>' + (x.percent != null ? x.percent : '—') + '%</b></div>'; }).join('');
    var more = areas + (a.careerRole ? '<div>Role: ' + esc(a.careerRole.title) + (a.roleReadiness != null ? ' · ' + a.roleReadiness + '% ready' : '') + '</div>' : '') +
      (recs.length ? '<div>Courses: ' + esc(recs.join(', ')) + '</div>' : '') + '<div class="meta">Taken ' + esc(dt(a.createdAt)) + '</div>';
    return head + (pk ? '<div class="meta" style="font-size:12px">Package: ' + esc(pk) + '</div>' : '') + '<details class="adpd"><summary>Details</summary>' + more + '</details>';
  }
  function mirpCell(x) {
    var h = '';
    if (x.m) h += '<b>✅ Enrolled</b><div class="meta" style="font-size:12px">' + x.m.p + '% done · readiness ' + x.m.S.readiness + '% (' + esc(x.m.S.band) + ')</div>';
    if (x.mi) h += '<span class="admi ' + (x.mi == 'Interested' ? 'y' : 'n') + '">' + esc(x.mi) + '</span>';
    if (x.a && x.a.method == 'mirp') h += '<details class="adpd"><summary>MIRP answers</summary>' + (x.a.mirp || []).map(function (m) { return '<div>' + esc(m.text) + ' <b>' + esc(m.answer || '—') + '</b></div>'; }).join('') + '</details>';
    return h || '<span class="meta">—</span>';
  }
  // the courses cell: "5 courses · 2% done", each course with its progress folded under it (the full list is in the CSV)
  function courseCell(x) {
    var cs = x.cs || [], pc = function (d, n) { return n ? Math.min(100, Math.round(d * 100 / n)) : 0; };
    var head = (x.st == 'Completed' ? '🎓 ' : x.st == 'Enrolled' ? '✅ ' : '') + esc(x.st);
    if (!cs.length) return head;
    var d = cs.reduce(function (a, c) { return a + c.d; }, 0), n = cs.reduce(function (a, c) { return a + c.n; }, 0);
    return head + '<div class="meta" style="font-size:12px">' + cs.length + ' course' + (cs.length > 1 ? 's' : '') + ' · ' + pc(d, n) + '% done</div>' +
      '<details class="adpd"><summary>Courses</summary>' + cs.map(function (c) { return '<div title="' + c.d + ' of ' + c.n + ' lessons">' + esc(c.t) + ' <b>' + pc(c.d, c.n) + '%</b></div>'; }).join('') + '</details>';
  }
  w.adPeopleRows = function () {
    var dt0 = w.adLearnerDetail && w.sbOn && w.sbOn(), list = peopleList().filter(function (x) { return pf(x, AS.f); });
    if (!list.length) return '<tr><td colspan="6" class="meta">No learners found.</td></tr>';
    return list.map(function (x) {
      var nm = dt0 ? '<a class="lk" title="Progress, MCQ answers and certificates" onclick="adLearnerDetail(\'' + esc(x.e) + '\')">' + esc(x.n) + '</a>' : esc(x.n);
      return '<tr><td>' + nm + '<div class="meta" style="font-size:12px">' + esc(x.e) + (x.ph ? '<br>📞 ' + esc(x.ph) : '') + (x.o ? '<br>🏫 ' + esc(x.o) + (x.city ? ', ' + esc(x.city) : '') : '') + (x.p && x.p != '—' ? '<br>Signed in with ' + esc(x.p) : '') + '</div></td>' +
        '<td style="font-size:13px;min-width:150px">' + courseCell(x) + '</td><td class="meta" style="font-size:12px">' + esc(x.sc) + '</td>' +
        '<td style="font-size:13px">' + skillCell(x.a) + '</td><td style="font-size:13px">' + mirpCell(x) + '</td><td>' + (dt0 ? '<button class="btn o" onclick="adLearnerDetail(\'' + esc(x.e) + '\')">Details</button>' : '') + '</td></tr>';
    }).join('');
  };
  w.adPeopleF = function (f) { AS.f = f; if (w.adRender) w.adRender(); };
  w.adPeople = function () {
    var on = w.sbOn && w.sbOn();
    if (on && AS.rows === null && !AS.err && !AS.busy) adSkillsLoad();
    var all = peopleList(), n = function (f) { return all.filter(function (x) { return pf(x, f); }).length; };
    return '<div class="card"><div class="jb"><b>Learners (' + all.length + ')</b><div style="display:flex;gap:8px;flex-wrap:wrap">' +
      '<input id="adq" placeholder="Search name, email, organisation…" value="' + esc(w.AQ || '') + '" oninput="adSearch(this.value)" style="max-width:280px">' +
      (on ? '<button class="btn o" type="button" onclick="adSkillsReload()">↻ Refresh</button>' : '') + '<button class="btn o" type="button" onclick="adPeopleCsv()">⬇ Export CSV</button>' +
      (w.adMirpCsv ? '<button class="btn o" type="button" onclick="adMirpCsv()">⬇ MIRP scorecards</button>' : '') + '</div></div>' +
      '<div class="xo" style="margin:10px 0 4px;display:flex;flex-wrap:wrap;gap:6px">' + PF.map(function (f) { return '<span class="chip' + (AS.f == f[0] ? ' on' : '') + '" onclick="adPeopleF(\'' + f[0] + '\')">' + f[1] + ' (' + n(f[0]) + ')</span>'; }).join('') + '</div>' +
      (AS.err ? '<p class="meta" style="color:#b91c1c">' + esc(AS.err) + '</p>' : on && AS.rows === null ? '<p class="meta">Loading the skill assessments…</p>' : '') +
      '<div class="tw"><table style="width:100%"><thead><tr><th align="left">Learner</th><th align="left">Courses</th><th align="left">MCQ scores</th><th align="left">Skill assessment</th><th align="left">MIRP</th><th></th></tr></thead><tbody id="adlt">' + w.adPeopleRows() + '</tbody></table></div></div>';
  };
  w.adPeopleCsv = function () {
    var K = ['mirpExperience', 'mirpRole', 'mirpPractical', 'mirpStart'];
    w.csvDl('learners.csv', [['Name', 'Email', 'Phone', 'College / organisation', 'City', 'Signed in with', 'Status', 'Progress', 'MCQ scores', 'Skill overall %', 'Skill level', 'Assessment route', 'Recommended package', 'Assessment taken on',
      'MIRP interest', 'Plant experience', 'Job interest', 'Practical days', 'Can start', 'MIRP enrolled', 'MIRP progress %', 'MIRP readiness %']].concat(peopleList().filter(function (x) { return pf(x, AS.f); }).map(function (x) {
      var a = x.a || {}, ans = function (k) { var m = (a.mirp || []).filter(function (y) { return y.code == k; })[0]; return m ? m.answer || '' : ''; };
      return [x.n, x.e, x.ph || '', x.o, x.city || '', x.p, x.st, x.pr, x.sc, a.overallPercent != null ? a.overallPercent : '', a.overallLevel || '', x.a ? (a.method == 'mirp' ? 'MIRP' : 'Skills') : '', pkName(a.recommendedPackage) || '', x.a ? dt(a.createdAt) : '',
        x.mi].concat(K.map(ans), [x.m ? 'Yes' : 'No', x.m ? x.m.p : '', x.m ? x.m.S.readiness : '']);
    })));
  };
  try { var pcs = d.createElement('style'); pcs.textContent = '.admi{display:inline-block;padding:2px 10px;border-radius:999px;font-size:12px;font-weight:700}.admi.y{background:#dcfce7;color:#166534}.admi.n{background:#f1f5f9;color:#475569}.adpd{margin-top:4px;font-size:12px}.adpd summary{cursor:pointer;color:#2563eb;font-weight:600}.adpd>div{margin:2px 0}'; d.head.appendChild(pcs); } catch (e) { /* no head */ }
  w.adSkills = function () {
    if (AS.rows === null && !AS.err) adSkillsLoad();
    var n = AS.rows ? Object.keys(AS.rows.reduce(function (m, a) { m[String(a.email || a.id).toLowerCase()] = 1; return m; }, {})).length : 0;
    return '<div class="card"><div class="jb"><b>Skill assessment scores' + (AS.rows ? ' (' + n + ' learner' + (n == 1 ? '' : 's') + ')' : '') + '</b><div style="display:flex;gap:8px;flex-wrap:wrap">' +
      '<input placeholder="Search name, email, college…" value="' + esc(AS.q) + '" oninput="adSkillsQ(this.value)" style="max-width:280px"><button class="btn o" type="button" onclick="adSkillsReload()">↻ Refresh</button></div></div>' +
      '<p class="meta" style="margin:6px 0 10px">Each learner’s latest skill assessment: overall score and level, career role and readiness, the score in every area assessed, the courses and package recommended to them.</p>' +
      (AS.err ? '<p style="color:#b91c1c">' + esc(AS.err) + '</p>' : AS.rows === null ? '<p class="meta">Loading…</p>' :
        '<div class="tw"><table style="width:100%"><thead><tr><th align="left">Learner</th><th align="left">College / qualification</th><th align="left">Overall</th><th align="left">Score by area</th><th align="left">Recommended courses</th><th align="left">Package</th><th align="left">Taken on</th></tr></thead><tbody id="adskt">' + adSkillsRows() + '</tbody></table></div>') + '</div>';
  };
})(window);
