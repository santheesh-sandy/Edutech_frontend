/* ingage EduTech – Skill assessment → skill report → yearly packages (student dashboard, signed-in learners).
 *   Skill Assessment  one question at a time: about you (3), skill areas (1–3), then for each area a self-rating and
 *                     four questions. The server scores it (the right answers never reach this page) and keeps it in
 *                     MongoDB (skillAssessments); the report shows here and on the dashboard home.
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
    '.spcr{display:grid;gap:4px;padding:9px 11px;border-radius:12px;background:#f3f8ec;font-size:13px;color:#3f6d10}.spcr span{display:flex;justify-content:space-between;gap:8px}.spcr b{color:#0f1f3d}' +
    '.sprc{margin:10px 0 0;padding:9px 11px;border-radius:12px;border:1px solid #dbe4f3;background:#f6f9ff;font-size:13px;color:#15428f}.sprc b{display:block;margin:0 0 4px;font-size:12px;letter-spacing:.02em}.pk .sprc{display:block!important;grid-template-columns:none!important}.pk .sprc ul{width:auto!important;margin:0!important;padding:0 0 0 16px!important;color:#0f1f3d;list-style:disc}.pk .sprc li{margin:2px 0!important;padding:0!important;overflow-wrap:anywhere}.pk .sprc li::before{content:none!important;display:none!important}.sprc small{display:block;margin-top:4px;color:#64748b}' +
    '.pk .pr s{margin-left:6px;font-size:.55em;font-weight:600;color:#94a3b8}.spcr .eff{margin-top:3px;padding-top:6px;border-top:1px dashed #c9dcae;font-weight:700}.spnote{margin:12px 0 0;padding:10px 14px;border-radius:12px;background:#f5f3ff;border:1px solid #e4defc;color:#334155;font-size:13.5px}' +
    '.sppickl{max-height:min(52vh,440px);overflow:auto;text-align:left;border:1px solid #e2e8f0;border-radius:14px;padding:4px 12px}.sppickl h4{margin:12px 0 6px;font-size:13px;text-transform:uppercase;letter-spacing:.03em;color:#64748b}' +
    '.swal2-html-container .sppick,.sppick{display:flex;gap:12px;align-items:flex-start;padding:10px 4px;margin:0;text-transform:none;letter-spacing:normal;font-weight:400;color:#0f1f3d;border-bottom:1px solid #eef2f7;cursor:pointer}.sppick:last-child{border:0}.sppick input{margin-top:4px;width:18px;height:18px;flex:none}' +
    '.sppick .x{display:flex;flex-direction:column;align-items:flex-start;gap:3px;font-size:14.5px;text-transform:none}.sppick .x b{font-weight:650}.sppick .meta{font-size:12.5px;text-transform:none;letter-spacing:normal;font-weight:400}.sppick input:disabled+.x{opacity:.5}' +
    '.sptag2{display:inline-block;width:auto;align-self:flex-start;text-transform:none;letter-spacing:normal;background:#e6f4d7;color:#3f6d10;font-size:11px;font-weight:700;padding:1px 8px;border-radius:99px}.sppickn{margin:0 0 8px;font-weight:700;font-size:13px;color:#0b3272;text-align:left}' +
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
  // a new sign-in starts fresh
  w.spReset = function () { SP.report = undefined; SP.reportOk = false; SP.mine = undefined; SP.q = null; SP.taking = false; SP.step = 0; SP.prof = {}; SP.per = null; SP.areas = []; SP.rate = {}; SP.ans = {}; SP.gate = false; SP.gateSeen = false; SP.phase = ''; };

  /* ---------- the pre-assessment: one friendly question per screen ----------
   * welcome → name → mobile → city → studies → college → batch year → gender → about you (3) → skills → for each skill
   * a self-rating and four questions (three different looks) → "building your report" → the animated report → dashboard */
  var THIS_YEAR = new Date().getFullYear();
  var FIELDS = ['name', 'phone', 'place', 'qual', 'org', 'year', 'gender'];
  var EMO = { qual: ['📘', '🔧', '🎓', '🏅', '🔬'], gender: ['👩', '👨', '🌈', '🤐'], stage: ['🎒', '🏫', '🎓', '💼', '🔄'], goal: ['💼', '🧑‍💻', '📈', '🏅', '🚀'], hours: ['🌱', '🌿', '🌳', '🔥'] };
  var LOOK = { stage: 'tiles', goal: 'stack', hours: 'bars' };
  var ASK = { stage: ['🧭 About you', 'Which one sounds most like you right now?'], goal: ['🎯 Your goal', 'What’s the big thing you want from InGage?'], hours: ['⏳ Your time', 'How much time can you give each week?'] };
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

  /* ---------- the steps ---------- */
  function steps() {
    var Q = SP.q, out = FIELDS.map(function (k) { return { t: 'f', k: k }; });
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
    if (s.t == 'f') return !fieldErr(s.k);
    if (s.t == 'profile') return !!SP.prof[s.p.code];
    if (s.t == 'areas') return SP.areas.length > 0;
    if (s.t == 'rate') return !!SP.rate[s.a.area];
    return typeof SP.ans[s.q.code] == 'number';
  }
  function sectionOf(s) { return s.t == 'f' ? '👤 About you' : s.t == 'profile' ? '🧭 Your goals' : s.t == 'areas' ? '🚀 Your skills' : s.a.icon + ' ' + esc(s.a.title); }
  var letter = function (i) { return String.fromCharCode(65 + i); };
  function stepHtml(s) {
    if (s.t == 'f') return fieldHtml(s.k);
    if (s.t == 'profile') {
      var code = s.p.code, look = LOOK[code] || 'tiles', em = EMO[code] || [], cur = SP.prof[code], ask = ASK[code] || ['🧭 About you', esc(s.p.text)], n = s.p.options.length;
      var pick = function (i) { return 'spPick(\'p\',' + i + ')'; }, body;
      if (look == 'stack') body = '<div class="spans spstack">' + s.p.options.map(function (o, i) { return opt('sprow', cur == o, pick(i), '<span class="e">' + (em[i] || '⭐') + '</span><span class="x">' + esc(o) + '</span><span class="ar">→</span>', i); }).join('') + '</div>';
      else if (look == 'bars') body = '<div class="spans spbars">' + s.p.options.map(function (o, i) { return opt('', cur == o, pick(i), '<div class="col" style="height:' + Math.round(22 + ((i + 1) / n) * 56) + '%"><span>' + (em[i] || '⏳') + '</span></div>' + esc(o), i); }).join('') + '</div>';
      else body = '<div class="spans sptiles">' + s.p.options.map(function (o, i) { return opt('sptile', cur == o, pick(i), '<span class="ck">✓</span><span class="e">' + (em[i] || '⭐') + '</span>' + esc(o), i); }).join('') + '</div>';
      return head(ask[0], ask[1], look == 'bars' ? 'Be realistic — we plan your courses around it.' : 'Tap one to continue.') + body;
    }
    if (s.t == 'areas') {
      return head('🚀 Level up', 'Which skills do you want to level up?', 'Pick up to ' + SP.q.maxAreas + ' · <b>' + SP.areas.length + ' / ' + SP.q.maxAreas + ' picked</b>') +
        '<div class="spans sptiles">' + SP.q.areas.map(function (a, i) { return opt('sptile', SP.areas.indexOf(a.area) > -1, 'spPick(\'a\',' + i + ')', '<span class="ck">✓</span><span class="e">' + a.icon + '</span>' + esc(a.title), i); }).join('') + '</div>';
    }
    if (s.t == 'rate') {
      var r = SP.rate[s.a.area] || 0;
      return head(s.a.icon + ' ' + esc(s.a.title), 'Be honest 😄 How good are you at ' + esc(s.a.title) + ' right now?', 'No pressure — the next few questions show the real picture.') +
        '<div class="spans"><div class="spemo">' + RATE.map(function (x, i) { return opt('', r == i + 1, 'spPick(\'r\',' + (i + 1) + ')', '<span class="e">' + x[0] + '</span>' + x[1], i); }).join('') + '</div>' +
        '<div class="spmeter"><i style="width:' + r * 20 + '%"></i></div></div>';
    }
    // a knowledge question: list, colour tiles or floating bubbles, in turn
    var cur2 = SP.ans[s.q.code], lastQ = s.i == s.a.questions.length - 1, look2 = ['list', 'grid', 'bubbles'][s.i % 3];
    if (look2 == 'bubbles' && s.q.options.some(function (o) { return o.length > 48; })) look2 = 'list';
    var cls = look2 == 'list' ? 'spo' : look2 == 'grid' ? 'spgrid' + (typeof cur2 == 'number' ? ' has' : '') : 'spbub';
    return head(s.a.icon + ' ' + (lastQ ? KICK[3] : KICK[s.i % 3]) + ' · ' + (s.i + 1) + ' of ' + s.a.questions.length, esc(s.q.text), '') +
      '<div class="spans ' + cls + '">' + s.q.options.map(function (o, i) { return opt('', cur2 === i, 'spPick(\'q\',' + i + ')', '<span class="k">' + letter(i) + '</span><span>' + esc(o) + '</span>', i); }).join('') + '</div>';
  }
  w.spPick = function (kind, v) {
    collect();
    var S = steps(), s = S[SP.step]; SP.err = ''; SP.errAt = '';
    if (kind == 'g') SP.per.gender = SP.q.genders[v];
    else if (kind == 'ql') SP.per.qualification = SP.q.qualifications[v];
    else if (kind == 'yr') { SP.per.passingYear = String(v); if ($('pa1_y')) $('pa1_y').value = v; }
    else if (kind == 'p') SP.prof[s.p.code] = s.p.options[v];
    else if (kind == 'r') SP.rate[s.a.area] = v;
    else if (kind == 'q') { if (!(v >= 0)) return; SP.ans[s.q.code] = v; }
    else if (kind == 'a') {
      var code = SP.q.areas[v].area, at = SP.areas.indexOf(code);
      if (at > -1) SP.areas.splice(at, 1);
      else if (SP.areas.length >= SP.q.maxAreas) SP.err = 'You can choose up to ' + SP.q.maxAreas + ' skills. Tap one again to remove it.';
      else SP.areas.push(code);
      return redraw();
    }
    // a single choice moves on by itself, after a moment to see it picked
    SP.flash = true; redraw();
    if (SP.step < S.length - 1) { var at2 = SP.step; setTimeout(function () { if (SP.gate && SP.step == at2) { SP.step++; SP.dir = 1; redraw(); } }, 560); }
  };
  w.spGo = function (n) {
    collect();
    var S = steps(), s = S[SP.step]; SP.err = ''; SP.errAt = '';
    if (n > 0 && !answered(s)) {
      if (s.t == 'f') { var e = fieldErr(s.k); SP.err = e[1]; SP.errAt = e[0]; }
      else SP.err = s.t == 'areas' ? 'Choose at least one skill.' : 'Choose an answer to continue.';
      return redraw();
    }
    if (n > 0 && SP.step == S.length - 1) {
      // the details are checked again before saving (one may have been cleared after going back)
      for (var i = 0; i < FIELDS.length; i++) { var fe = fieldErr(FIELDS[i]); if (fe) { SP.step = i; SP.dir = -1; SP.err = fe[1]; SP.errAt = fe[0]; return redraw(); } }
      return submit();
    }
    SP.dir = n < 0 ? -1 : 1;
    SP.step = Math.max(0, Math.min(S.length - 1, SP.step + n));
    redraw();
  };
  w.spStart = function () {
    if (SP.report || !SP.reportOk) { if (w.sdTab) w.sdTab('skills'); return; } // taken once (the report stays), or the server cannot run it (the tab says why)
    SP.gate = true; SP.gateSeen = true; SP.phase = 'welcome'; SP.step = 0; SP.dir = 1; SP.err = '';
    SP.prof = {}; SP.areas = []; SP.rate = {}; SP.ans = {}; SP.per = null; prefill(); loadQuestions(); paint();
  };
  function submit() {
    if (SP.busy) return;
    SP.busy = true; redraw();
    var per = Object.assign({}, SP.per, { phone: digits(SP.per.phone) });
    client(function (c) {
      c.skills.submit({ personal: per, profile: SP.prof, areas: SP.areas, selfRatings: SP.rate, answers: SP.ans }).then(function (r) {
        SP.busy = false;
        if (r.status == 409) { SP.report = undefined; SP.loadingR = false; w.spGateClose(); loadReport(); if (w.sdTab) w.sdTab('skills'); return; }
        if (r.error) { SP.err = r.error.message || 'Your answers could not be saved. Please try again.'; return redraw(); }
        SP.report = r.data; SP.reportOk = true; SP.step = 0;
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

  /* ---------- the pre-assessment page: full screen after sign-in, before the dashboard ---------- */
  function cube(faces, cls) { return '<div class="' + cls + '">' + faces.map(function (f) { return '<b>' + f + '</b>'; }).join('') + '</div>'; }
  function tip(s) {
    if (s.t == 'f') return s.k == 'qual' || s.k == 'gender' ? 'Tip: press A–' + letter((s.k == 'qual' ? SP.q.qualifications : SP.q.genders).length - 1) + ' to pick' : 'Press Enter ↵ to continue';
    if (s.t == 'q' || s.t == 'profile') return 'Tip: press A–' + letter((s.t == 'q' ? s.q : s.p).options.length - 1) + ' to answer';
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
      body = '<div class="spanim"><div class="spgdone"><div><span class="sptrophy">🏆</span><h1>Your skill report is ready' + (nm ? ', ' + esc(nm) : '') + '! 🎉</h1></div>' +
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
      var S = steps(), s = S[SP.step], last = SP.step == S.length - 1 && s.t != 'areas', pc = Math.round((SP.step / S.length) * 100);
      prog = '<div class="spprog"><div class="t"><span>' + sectionOf(s) + '</span><span>' + (SP.step + 1) + ' / ' + S.length + '</span></div>' +
        '<div class="tr"><i style="width:' + pc + '%"></i><em style="left:' + Math.max(2, pc) + '%">🚀</em></div></div>';
      body = '<div class="spgc">' + (SP.flash ? '<span class="splock">✓ Got it!</span>' : '') + (SP.err ? '<p class="sperr spetop" role="alert">⚠️ ' + esc(SP.err) + '</p>' : '') + stepHtml(s) +
        '<div class="spnav"><button type="button" class="btn o" onclick="spGo(-1)"' + (SP.step ? '' : ' disabled') + '>← Back</button><span class="r">' +
        '<button type="button" class="btn" onclick="spGo(1)"' + (SP.busy ? ' disabled' : '') + '>' + (SP.busy ? 'Saving…' : last ? 'See my skill report ✨' : 'Next →') + '</button></span></div>' +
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
    var key = SP.phase + '|' + SP.step + '|' + !!SP.q, fresh = key !== SP.lastKey;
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
    if (!isStudent || SP.gate || SP.gateSeen) return;
    loadReport();
    if (SP.report !== null || !SP.reportOk) return; // still loading (it asks again), already done, or the server could not say
    SP.gate = true; SP.gateSeen = true; SP.phase = 'welcome'; SP.step = 0; SP.dir = 1; SP.err = '';
    SP.prof = {}; SP.areas = []; SP.rate = {}; SP.ans = {}; SP.per = null; prefill(); loadQuestions(); paint();
  };
  w.spGateClose = function () { if (!SP.gate) return; SP.gate = false; SP.phase = ''; SP.errAt = ''; paint(); };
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
    var s = steps()[SP.step], k = String(e.key || '').toLowerCase(), i = 'abcdefgh'.indexOf(k);
    if (s.t == 'rate' && /^[1-5]$/.test(k)) return w.spPick('r', +k);
    if (i < 0 || k.length != 1) return;
    if (s.t == 'q' && i < s.q.options.length) w.spPick('q', i);
    else if (s.t == 'profile' && i < s.p.options.length) w.spPick('p', i);
    else if (s.t == 'areas' && i < SP.q.areas.length) w.spPick('a', i);
    else if (s.t == 'f' && s.k == 'qual' && i < SP.q.qualifications.length) w.spPick('ql', i);
    else if (s.t == 'f' && s.k == 'gender' && i < SP.q.genders.length) w.spPick('g', i);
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
      '<div class="sphome" style="margin-top:22px"><span class="ic">📦</span><div class="x"><b>Suggested package: ' + esc(pkName(R.recommendedPackage)) + '</b><div class="meta">Covers the ' + (R.recommendedCourses || []).length + ' courses above.</div></div>' +
      '<button type="button" class="btn" onclick="spGateClose();sdTab(\'plans\')">See packages →</button></div>';
  }
  w.spAssess = function () {
    who();
    loadReport(); loadMine();
    if (SP.report === undefined) return '<p class="meta">Loading your skill report…</p>';
    if (!SP.report && !SP.reportOk) return '<div class="spw"><div class="spq spoff"><span class="ic">🛠️</span><h2>Skill assessment unavailable</h2><p class="meta">' + esc(offWhy(SP.offStatus)) + '</p></div></div>';
    if (SP.report) return report(SP.report);
    return '<div class="spw"><div class="spq" style="text-align:center"><div style="font-size:48px">🎯</div><h2 style="margin:8px 0">Find your skill level in 5 minutes</h2>' +
      '<p class="meta" style="max-width:520px;margin:0 auto 18px">Answer a few questions about you and the skills you want. You get a skill report with your level in each area, the InGage courses that fit you, and the package that suits you best.</p>' +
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
  // courses a package can open that the learner does not have yet (the server checks the same)
  function openable() {
    var mine = owned();
    return (w.cxVis ? w.cxVis() : w.C || []).filter(function (c) { return !c.hid && !c.soon && +c.f > 0 && mine.indexOf(+c.i) < 0; });
  }
  // price − skill credit = effective value, the same on the cards and when paying
  var effective = function (p) { return p.effectiveValue != null ? p.effectiveValue : p.price - (p.skillCredit || 0); };
  function priceBox(p) {
    return '<div class="spcr"><span>Price <b>' + rs(p.price) + '</b></span>' + (p.skillCredit ? '<span>Skill credit <b>− ' + rs(p.skillCredit) + '</b></span>' : '') +
      '<span class="eff">Effective value <b>' + rs(effective(p)) + '</b></span></div>';
  }
  // the learner's recommended courses (skill report) that this package covers
  function recIn(p) {
    var R = ((SP.report && SP.report.recommendedCourses) || []).filter(function (c) { return c && c.title; });
    var k = p.courseLimit == null ? R.length : Math.min(R.length, p.courseLimit);
    if (!k) return '';
    return '<div class="sprc"><b>Recommended for you</b><ul>' + R.slice(0, k).map(function (c) { return '<li>' + esc(c.title) + '</li>'; }).join('') + '</ul>' +
      (R.length > k ? '<small>+' + (R.length - k) + ' more in a bigger package</small>' : '') + '</div>';
  }
  var CREDIT_NOTE = '<p class="spnote">Effective value = price − skill credit. The effective value is the final amount you pay.</p>';
  var nCourses = function (k) { return k == null ? 'all courses' : k + ' course' + (k == 1 ? '' : 's'); };
  function activeView(A) {
    var used = (A.coursesUnlocked || []).length, all = A.courseLimit == null, left = all ? null : Math.max(0, A.courseLimit - used);
    var list = openable().map(function (c) {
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
        '<div class="pr">' + rs(effective(p)) + (effective(p) < p.price ? ' <s>' + rs(p.price) + '</s>' : '') + '</div>' + priceBox(p) +
        recIn(p) + '<ul><li>' + n + '</li><li>Certificates &amp; projects</li><li>Internship &amp; placement support</li></ul>' +
        '<button type="button" class="btn' + (isRec ? '' : ' o') + '" onclick="spBuy(\'' + esc(p.packageCode) + '\')"' + (pend ? ' disabled' : '') + '>Choose ' + esc(p.name) + '</button></div>';
    }).join('');
    var hist = (M.subscriptions || []).map(function (s) {
      var st = { active: '<span class="qst ok">Active</span>', pending: '<span class="qst pend">Under verification</span>', rejected: '<span class="qst rej">Rejected</span>', expired: '<span class="qst">Expired</span>' }[s.status] || esc(s.status);
      return '<div class="spcl"><div><b>' + esc(s.packageName) + '</b> · ' + rs(s.amountPaid || s.price) + '<div class="meta">' + dt(s.createdAt) + ' · ' + esc(s.paymentMethod || '') + (s.paymentReference ? ' · ' + esc(s.paymentReference) : '') + '</div></div>' + st + '</div>';
    }).join('');
    return (A ? activeView(A) : '<div class="sdsh"><div><h3 style="margin:0">Yearly packages</h3><p class="meta" style="margin:4px 0 0">One payment, many courses: open the courses you choose, any time during the year.</p></div>' +
        (SP.report || !SP.reportOk ? '' : '<button type="button" class="lk" onclick="spStart()">Not sure? Take the skill assessment →</button>') + '</div>') +
      (pend ? '<div class="card" style="margin:0 0 16px;border-color:#f3d48b;background:#fffaf0"><b>⏳ ' + esc(pend.packageName) + ' package: payment under verification</b><p class="meta" style="margin:6px 0 0">UTR ' + esc(pend.paymentReference || '') + '. Your package starts as soon as our team confirms the payment, usually within a few working hours.</p></div>' : '') +
      (A ? '<h3 class="sds">Upgrade or renew</h3>' : '') + '<div class="sppk">' + cards + '</div>' + CREDIT_NOTE +
      (hist ? '<h3 class="sds" style="margin-top:26px">My package payments</h3><div class="card" style="margin:0" data-keep>' + hist + '</div>' : '');
  };

  // step 1 after choosing a package: pick its courses (recommended ones first and ticked), then pay
  w.spBuy = function (code) {
    var P = (SP.mine && SP.mine.packages) || [], p = P.filter(function (x) { return x.packageCode == code; })[0];
    if (!p || !w.Swal) return;
    var V = openable(), byN = {}, rec = ((SP.report && SP.report.recommendedCourses) || []).map(function (c) { return +c.courseNumber; });
    V.forEach(function (c) { byN[+c.i] = c; });
    var recV = rec.filter(function (n) { return byN[n]; }).map(function (n) { return byN[n]; });
    var rest = V.filter(function (c) { return rec.indexOf(+c.i) < 0; });
    if (!V.length) return w.Swal.fire({ icon: 'info', title: 'You already have every course', text: 'There is no course left to open with a package.' });
    var max = p.courseLimit == null ? V.length : Math.min(p.courseLimit, V.length);
    var row = function (c, on, tag) {
      return '<label class="sppick"><input type="checkbox" value="' + (+c.i) + '"' + (on ? ' checked' : '') + '><span class="x"><b>' + esc(c.t) + '</b>' + (tag ? ' <span class="sptag2">Recommended</span>' : '') +
        '<span class="meta">' + esc(w.catOf ? w.catOf(c) : c.d || '') + ' · ' + rs(c.f) + ' alone</span></span></label>';
    };
    var html = '<p class="meta" style="margin:0 0 10px">Your <b>' + esc(p.name) + '</b> package opens <b>' + nCourses(p.courseLimit) + '</b>. Choose ' + (p.courseLimit == null ? 'the courses you want' : 'up to ' + max) + '; they open as soon as your payment is confirmed.</p>' +
      '<p class="sppickn" id="sppickn"></p><div class="sppickl">' +
      (recV.length ? '<h4>Recommended for you</h4>' + recV.map(function (c, i) { return row(c, i < max, true); }).join('') : '') +
      (rest.length ? '<h4>' + (recV.length ? 'Other courses' : 'Courses') + '</h4>' + rest.map(function (c) { return row(c, false, false); }).join('') : '') + '</div>';
    var picked = function () { return [].map.call(d.querySelectorAll('.sppickl input:checked'), function (x) { return +x.value; }); };
    var count = function () {
      var k = picked().length, n = $('sppickn'); if (n) n.textContent = k + (p.courseLimit == null ? '' : ' of ' + max) + ' chosen';
      [].forEach.call(d.querySelectorAll('.sppickl input'), function (x) { x.disabled = !x.checked && p.courseLimit != null && k >= max; });
    };
    w.Swal.fire({ title: 'Choose your courses', html: html, width: 'min(640px,96vw)', showCancelButton: true, confirmButtonText: 'Continue to payment →', focusConfirm: false,
      didOpen: function () { count(); var l = d.querySelector('.sppickl'); if (l) l.addEventListener('change', count); },
      preConfirm: function () { var k = picked(); if (!k.length) { w.Swal.showValidationMessage('Choose at least one course.'); return false; } return k; }
    }).then(function (r) { if (r.isConfirmed) payFor(p, r.value); });
  };
  // step 2: pay for the package with the chosen courses: Scan QR (when set up), otherwise CCAvenue
  function payFor(p, courses) {
    var names = courses.map(function (n) { var c = w.cf ? w.cf(n) : null; return c ? c.t : 'Course ' + n; });
    var list = '<div style="text-align:left;font-size:13.5px;margin:10px 0 0"><b>Courses:</b> ' + names.map(esc).join(', ') + '</div>';
    var useQr = w.qrOn && w.qrOn();
    // online: CCAvenue (UPI, cards, net banking); when it cannot start, the learner is told why
    var online = function () {
      if (!w.payCheckout) return w.Swal.fire({ icon: 'error', title: 'Online payment unavailable', text: 'Online payment could not start. Why: the payment page did not load. Please refresh the page and try again.' });
      w.payCheckout({ amount: effective(p), title: p.name + ' package', packageCode: p.packageCode, courses: courses, email: w.US && w.US.email }, function (err) {
        if (err && err != 'cancelled') w.Swal.fire({ icon: 'error', title: /not available|could not start/.test(String(err)) ? 'Online payment unavailable' : 'Payment could not start', text: String(err), confirmButtonText: 'OK' });
      });
    };
    var onlineOn = !w.onlinePayOn || w.onlinePayOn();
    if (!useQr && !onlineOn) return w.Swal.fire({ icon: 'info', title: 'Payment by QR is not set up yet', html: 'Please WhatsApp <b>99416 56492</b> and we will help you buy the ' + esc(p.name) + ' package.' });
    if (!useQr) {
      return w.Swal.fire({ title: p.name + ' package', html: 'Pay <b>' + rs(effective(p)) + '</b> (' + nCourses(p.courseLimit) + ').' + list +
        '<div style="max-width:300px;margin:12px auto 0;text-align:left">' + priceBox(p) + '</div>' + CREDIT_NOTE, showCancelButton: true, confirmButtonText: 'Pay online →' }).then(function (r) {
        if (r.isConfirmed) online();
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
        if (location.hash == '#admin' && w.AT == 'sk' && w.adRender) w.adRender();
      }, function () { AS.busy = false; AS.err = 'No connection to the InGage server.'; if (w.adRender) w.adRender(); });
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
      var p = a.personal || {}, k = String(a.email || '').toLowerCase(), sub = pkg[k];
      var areas = (a.scores || []).map(function (x) { return '<div style="margin:0 0 3px">' + esc(x.title || x.area) + ': <b>' + (x.percent != null ? x.percent : '—') + '%</b> <span class="meta" style="font-size:12px">(' + (x.correct || 0) + '/' + (x.total || 0) + ' right' + (x.selfRating ? ', self ' + x.selfRating + '/5' : '') + ')</span></div>'; }).join('');
      var recs = (a.recommendedCourses || []).map(function (c) { var f = w.cf && w.cf(c.courseNumber); return f ? f.t : c.title || ('Course ' + c.courseNumber); });
      return '<tr><td><b>' + esc(p.fullName || '—') + '</b><div class="meta" style="font-size:12px">' + esc(a.email || '') + (p.phone ? '<br>' + esc(p.phone) : '') + '</div></td>' +
        '<td>' + esc([p.institution, p.qualification].filter(Boolean).join(' · ') || '—') + '<div class="meta" style="font-size:12px">' + esc([p.city, p.state].filter(Boolean).join(', ')) + '</div></td>' +
        '<td><b style="font-size:18px">' + (a.overallPercent != null ? a.overallPercent + '%' : '—') + '</b><div style="font-size:12px;font-weight:700;color:' + lvlColor(a.overallLevel) + '">' + esc(a.overallLevel || '') + '</div></td>' +
        '<td style="font-size:13px">' + (areas || '—') + '</td>' +
        '<td style="font-size:13px">' + (recs.length ? esc(recs.join(', ')) : '—') + '</td>' +
        '<td>' + esc(pkName(a.recommendedPackage) || '—') + (sub ? '<div class="meta" style="font-size:12px">Bought: ' + esc(sub.packageName) + (sub.status == 'pending' ? ' (verifying)' : '') + '</div>' : '') + '</td>' +
        '<td style="white-space:nowrap">' + esc(dt(a.createdAt)) + '</td></tr>';
    }).join('');
  }
  w.adSkills = function () {
    if (AS.rows === null && !AS.err) adSkillsLoad();
    var n = AS.rows ? Object.keys(AS.rows.reduce(function (m, a) { m[String(a.email || a.id).toLowerCase()] = 1; return m; }, {})).length : 0;
    return '<div class="card"><div class="jb"><b>Skill assessment scores' + (AS.rows ? ' (' + n + ' learner' + (n == 1 ? '' : 's') + ')' : '') + '</b><div style="display:flex;gap:8px;flex-wrap:wrap">' +
      '<input placeholder="Search name, email, college…" value="' + esc(AS.q) + '" oninput="adSkillsQ(this.value)" style="max-width:280px"><button class="btn o" type="button" onclick="adSkillsReload()">↻ Refresh</button></div></div>' +
      '<p class="meta" style="margin:6px 0 10px">Each learner’s latest skill assessment: overall score and level, the score in every area they chose, the courses and package recommended to them.</p>' +
      (AS.err ? '<p style="color:#b91c1c">' + esc(AS.err) + '</p>' : AS.rows === null ? '<p class="meta">Loading…</p>' :
        '<div class="tw"><table style="width:100%"><thead><tr><th align="left">Learner</th><th align="left">College / qualification</th><th align="left">Overall</th><th align="left">Score by area</th><th align="left">Recommended courses</th><th align="left">Package</th><th align="left">Taken on</th></tr></thead><tbody id="adskt">' + adSkillsRows() + '</tbody></table></div>') + '</div>';
  };
})(window);
