/* ingage EduTech – the Ambassador page of the student dashboard (#learn, student-dash.js), opened with the student login.
 *   Not an ambassador yet: a short form. Waiting or paused: what happens next. Active: the referral link, and the members
 *   who joined with it and their progress. An ambassador account made with another email is connected here once.
 * Server: /api/ambassador/learner-login, /join, /members. Nothing is asked for before the page is opened.
 * w.ambPanel() is the page, w.ambHomeCard() the card on the Dashboard page, w.ambMine() says if this student is one.
 */
(function (w) {
  'use strict';
  var d = w.document, $ = function (i) { return d.getElementById(i); };
  var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var ic = function (k) { return w.dashIco ? w.dashIco(k) : ''; };
  var TITLE = { student: 'Student Ambassador', faculty: 'Faculty Ambassador', coordinator: 'Ambassador Coordinator' };
  var STATUS = { joined: 'No course yet', learning: 'Learning', completed: 'Completed' }, STEP = 20;
  var A = {};
  function who() { var em = (w.US && w.US.email) || ''; if (A.em !== em) A = { em: em, view: '', q: '', st: '', n: STEP, form: {} }; return A; }

  w.ambMine = function () {
    var a = who(), c = w.CLOUD;
    return a.me || (c && c.user && c.user.email === a.em && c.ambassador) || null;
  };
  w.ambHomeCard = function () {
    var m = w.ambMine(); if (!m) return '';
    css();
    return '<div class="card ambh"><i>' + ic('users') + '</i><div><b>' + TITLE[m.ambassadorType] + '</b><span class="meta">' + (m.status == 'active' ? 'Share your link and see who joined.' : m.status == 'paused' ? 'Your ambassador account is paused.' : 'Your request is waiting for approval.') + '</span></div>' +
      '<button type="button" class="btn" onclick="sdTab(\'amb\')">' + (m.status == 'active' ? 'Open' : 'View') + '</button></div>';
  };

  /* ---------- the server ---------- */
  function client(cb) { if (!(w.sbOn && w.sbOn() && w.sbGet)) return cb(null); w.sbGet(function (c) { cb(c && c.ambassador ? c.ambassador : null); }); }
  // one request; the answer is dropped when another student signed in meanwhile
  function ask(fn, done) {
    var a = who(); if (a.busy) return; a.busy = true; a.err = '';
    client(function (c) {
      var end = function (r) {
        if (a !== who()) return;
        a.busy = false; done((r.data && r.data.data) || null, r.error); paint();
      };
      if (!c) return end({ error: { message: 'This page needs the InGage server. Please try again later.' } });
      fn(c).then(end, function () { end({ error: { message: 'We could not reach the server. Please try again.' } }); });
    });
  }
  function entered(x) {
    var a = who(), had = w.ambMine();
    if (x.join) { a.view = 'join'; a.token = x.join.joinToken; a.form = Object.assign({ kind: w.AMB_KIND || 'student' }, x.join); return; }
    a.me = x; a.view = 'me';
    if (!had && w.sdDraw) w.sdDraw(); // the menu shows it from now on
    if (x.status == 'active') setTimeout(members, 0);
  }
  function open() {
    ask(function (c) { return c.open(); }, function (x, e) {
      var a = who();
      if (x) return entered(x);
      if (e && e.code == 'email_not_proven') { a.view = 'connect'; a.form = { email: a.em }; a.same = true; return; }
      a.view = 'fail'; a.err = (e && e.message) || 'This page could not load.';
    });
  }
  function members() {
    ask(function (c) { return c.members(); }, function (x, e) {
      var a = who();
      if (x) a.data = x; else if (e && e.code == 'not_active') { a.me = null; a.view = ''; setTimeout(open, 0); } else a.err = (e && e.message) || 'Your members could not load.';
    });
  }
  w.ambRetry = function () { var a = who(); if (a.me && a.me.status == 'active') members(); else { a.view = ''; open(); } paint(); };

  /* ---------- forms ---------- */
  var val = function (i) { return String(($(i) || {}).value || '').trim(); };
  var fail = function (m) { who().err = m; paint(); };
  function keep() { // what is typed stays when the page is drawn again
    var a = who(), f = a.form;
    if ($('amb_n')) { f.fullName = val('amb_n'); f.phone = val('amb_p'); f.college = val('amb_c'); f.department = val('amb_d'); f.kind = val('amb_k'); }
    if ($('amb_e')) f.email = val('amb_e');
  }
  w.ambJoin = function (e) {
    e.preventDefault(); keep();
    var a = who(), f = a.form;
    if (f.fullName.length < 2) return fail('Please enter your full name.');
    if (!/^(\+?91|0)?[6-9]\d{9}$/.test(f.phone.replace(/[\s-]/g, ''))) return fail('Please enter a 10-digit mobile number.');
    if (f.college.length < 2) return fail('Please enter your college.');
    if (f.department.length < 2) return fail('Please enter your department.');
    ask(function (c) { return c.join({ ambassadorType: f.kind, fullName: f.fullName, phone: f.phone, college: f.college, department: f.department, joinToken: a.token }); }, function (x, er) {
      if (x) return entered(x);
      if (er && (er.code == 'join_expired' || er.code == 'already_registered')) { a.view = ''; setTimeout(open, 0); return; }
      a.err = (er && er.message) || 'Your request was not sent. Please try again.';
    });
    paint();
  };
  w.ambConnect = function (e) {
    e.preventDefault(); keep();
    var a = who(), pw = ($('amb_w') || {}).value || '';
    if (!a.form.email || !pw) return fail('Please enter the email and password of your ambassador account.');
    ask(function (c) { return c.open({ email: a.form.email, password: pw }); }, function (x, er) {
      if (x) return entered(x);
      a.err = (er && er.message) || 'It could not be connected. Please try again.';
    });
    paint();
  };
  w.ambView = function (v) { var a = who(); keep(); a.view = v; a.err = ''; if (v == 'connect') a.form = Object.assign({}, a.form, { email: '' }); if (!v) open(); paint(); };

  /* ---------- the referral link ---------- */
  var site = function () { return /ingageedutech\.com$|^localhost$|^127\./.test(location.hostname) ? location.origin : 'https://www.ingageedutech.com'; };
  var linkOf = function (code) { return site() + '/courses?ref=' + encodeURIComponent(code); };
  // the invitation for WhatsApp, in the name of the one who is logged in: the same words as the website's ambassador page (src/utils/referral.js)
  w.ambInvite = function (m) {
    var fac = m.ambassadorType == 'faculty', role = TITLE[m.ambassadorType];
    return ['🎯 Discover Your Career Path with InGage EduTech!',
      fac ? 'Dear Student,' : 'Dear Friend,',
      'I\'m ' + m.fullName + ', ' + role + ' of InGage EduTech.',
      'Kickstart your Industry-Ready Career Today!',
      'Explore Emerging Career Domains, follow a Structured Career Readiness Pathway, build the skills you need to become industry ready, and avail Internship and Placement Opportunities.',
      'InGage EduTech invites you to take the first step towards your career development!',
      'How to get started:\n1️⃣ Sign up using the link below:\n' + linkOf(m.referralCode),
      '2️⃣ Complete the skill assessment to understand your current strengths and skill gaps.',
      '3️⃣ Based on your assessment results, explore a suitable career guidance and skill-development pathway.',
      '4️⃣ Get personalised guidance from a dedicated InGage career counsellor!',
      'Don\'t just choose a course. Discover the skills and career pathway that match your potential.',
      'Your next career step starts here! 🚀',
      'Referral Code: ' + m.referralCode,
      'Regards,\n' + m.fullName + '\n' + role + ' – InGage EduTech'].join('\n\n');
  };
  // not wa.me: it turns emojis into question marks
  w.ambInviteUrl = function (m) { return 'https://api.whatsapp.com/send?text=' + encodeURIComponent(w.ambInvite(m)); };
  w.ambCopy = function (b) {
    var sel = function () { var s = w.getSelection && w.getSelection(); if (s && s.selectAllChildren) s.selectAllChildren($('amblink')); }; // no clipboard access: the text is selected, ready to copy
    var ok = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy link'; }, 2500); };
    try { w.navigator.clipboard.writeText(linkOf(who().me.referralCode)).then(ok, sel); } catch (e) { sel(); }
  };

  /* ---------- drawing ---------- */
  var err = function () { var a = who(); return a.err ? '<p class="amber" role="alert">' + esc(a.err) + '</p>' : ''; };
  var field = function (id, label, v, more) { return '<div><label for="' + id + '">' + label + '</label><input id="' + id + '" value="' + esc(v || '') + '" ' + (more || '') + '></div>'; };
  var submit = function (t) { var b = who().busy; return '<button type="submit" class="btn"' + (b ? ' disabled' : '') + '>' + (b ? 'Please wait…' : t) + '</button>'; };
  function joinForm() {
    var f = who().form;
    return '<div class="card ambf"><h3>Become an ambassador</h3><p class="meta">Share your own link with friends or students and follow how they learn. InGage reviews each request and emails you when it is approved.</p>' +
      '<form onsubmit="ambJoin(event)" novalidate><div class="ambg"><div><label for="amb_k">I am a</label><select id="amb_k"><option value="student"' + (f.kind != 'faculty' ? ' selected' : '') + '>Student</option><option value="faculty"' + (f.kind == 'faculty' ? ' selected' : '') + '>Faculty member</option></select></div>' +
      field('amb_n', 'Full name', f.fullName, 'autocomplete="name" maxlength="120"') + field('amb_p', 'Mobile number', f.phone, 'type="tel" autocomplete="tel" maxlength="16"') +
      field('amb_c', 'College', f.college, 'autocomplete="organization" maxlength="200"') + field('amb_d', 'Department and year / designation', f.department, 'maxlength="160"') + '</div>' + err() + submit('Send request') + '</form>' +
      '<p class="meta">By sending it you accept our <a href="' + site() + '/privacy-policy#ambassador-program" target="_blank" rel="noopener">Privacy Policy</a>.</p>' +
      '<button type="button" class="lk" onclick="ambView(\'connect\')">Already an ambassador with another email? Connect it</button></div>';
  }
  function connectForm() {
    var a = who();
    return '<div class="card ambf"><h3>Connect your ambassador account</h3><p class="meta">' + (a.same ? 'Your email already has an ambassador account. ' : '') + 'Enter its password once. After that, your student login opens it here.</p>' +
      '<form onsubmit="ambConnect(event)" novalidate><div class="ambg">' + field('amb_e', 'Ambassador email', a.form.email, 'type="email" autocomplete="username"') + field('amb_w', 'Ambassador password', '', 'type="password" autocomplete="current-password" maxlength="72"') + '</div>' + err() + submit('Connect') + '</form>' +
      '<p class="meta">No password, or forgot it? Log out, open the ambassador page of the website and choose “Forgot password?”.</p>' +
      (a.same ? '' : '<button type="button" class="lk" onclick="ambView(\'\')">Back</button>') + '</div>';
  }
  function share(m) {
    return '<div class="card ambs"><div><h3>Your referral link</h3><p class="meta">Anyone who creates a new account within 30 days of opening it is added to your members. They can also enter your code <b>' + esc(m.referralCode) + '</b> when they buy a course.</p></div>' +
      '<div class="ambr"><code id="amblink">' + esc(linkOf(m.referralCode)) + '</code><button type="button" class="btn o" onclick="ambCopy(this)">Copy link</button>' +
      '<a class="btn" href="' + w.ambInviteUrl(m) + '" target="_blank" rel="noopener">Send on WhatsApp</a></div></div>';
  }
  var day = function (v) { var t = v ? new Date(v) : null; return t && !isNaN(t) ? t.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '–'; };
  function rows() {
    var a = who(), q = a.q.trim().toLowerCase(), all = a.data.members;
    var L = all.filter(function (m) { return (!a.st || m.status == a.st) && (!q || (m.fullName + ' ' + m.courses.map(function (c) { return c.courseTitle; }).join(' ')).toLowerCase().indexOf(q) > -1); });
    if (!L.length) return '<p class="meta ambe">' + (all.length ? 'No member matches.' : 'No one has joined with your link yet. Share it to add your first member.') + '</p>';
    return '<table class="ambt"><thead><tr><th>Member</th><th>Joined</th><th>Courses</th><th>Progress</th><th>Status</th></tr></thead><tbody>' + L.slice(0, a.n).map(function (m) {
      return '<tr><td data-l="Member"><b>' + esc(m.fullName) + '</b></td><td data-l="Joined" data-keep>' + day(m.joinedOn) + '</td><td data-l="Courses"><div>' + (m.courses.map(function (c) { return '<div>' + esc(c.courseTitle) + ' · ' + (+c.progressPercent || 0) + '%</div>'; }).join('') || '–') + '</div></td>' +
        '<td data-l="Progress">' + (m.courses.length ? '<div class="ambp"><div class="sdbar"><i style="width:' + (+m.progressPercent || 0) + '%"></i></div><b>' + (+m.progressPercent || 0) + '%</b></div>' : '–') + '</td><td data-l="Status"><span class="ambst ' + esc(m.status) + '">' + (STATUS[m.status] || '') + '</span></td></tr>';
    }).join('') + '</tbody></table>' + (L.length > a.n ? '<button type="button" class="btn o" onclick="ambMore()">Show more (' + (L.length - a.n) + ' left)</button>' : '');
  }
  function list() {
    var a = who(), t = a.data && a.data.totals;
    if (!t) return '<div class="card"><p class="meta" role="status">' + (a.err ? esc(a.err) + '</p><button type="button" class="btn o" onclick="ambRetry()">Try again</button>' : 'Loading your members…</p>') + '</div>';
    return '<div class="sdkpi ambk">' + [['users', t.members, 'Members joined'], ['book', t.learning, 'Learning now'], ['check', t.completed, 'Completed'], ['chart', t.averageProgress + '%', 'Average progress']].map(function (x) { return '<div class="sdk"><i>' + ic(x[0]) + '</i><div><b>' + esc(x[1]) + '</b><span>' + x[2] + '</span></div></div>'; }).join('') + '</div>' +
      '<div class="card"><div class="ambm"><h3>Your members</h3><input type="search" placeholder="Name or course" aria-label="Search members" value="' + esc(a.q) + '" oninput="ambSet(\'q\',this.value)">' +
      '<select aria-label="Show members by status" onchange="ambSet(\'st\',this.value)"><option value="">All members</option>' + Object.keys(STATUS).map(function (k) { return '<option value="' + k + '"' + (a.st == k ? ' selected' : '') + '>' + STATUS[k] + '</option>'; }).join('') + '</select>' +
      '<button type="button" class="btn o" onclick="ambRetry()"' + (a.busy ? ' disabled' : '') + '>Refresh</button></div>' + err() + '<div id="ambl">' + rows() + '</div></div>';
  }
  w.ambSet = function (k, v) { var a = who(); a[k] = v; a.n = STEP; var b = $('ambl'); if (b) b.innerHTML = rows(); };
  w.ambMore = function () { var a = who(); a.n += STEP; var b = $('ambl'); if (b) b.innerHTML = rows(); };
  function body() {
    var a = who(), m = a.me;
    if (a.view == 'join') return joinForm();
    if (a.view == 'connect') return connectForm();
    if (a.view == 'fail') return '<div class="card">' + err() + '<button type="button" class="btn o" onclick="ambRetry()">Try again</button></div>';
    if (!m) return '<div class="card"><p class="meta" role="status">Loading…</p></div>';
    if (m.status == 'active') return share(m) + list();
    return '<div class="card ambf"><h3>' + (m.status == 'paused' ? 'Your ambassador account is paused' : 'Your request is with InGage') + '</h3><p class="meta">' +
      (m.status == 'paused' ? 'New members cannot join with your link for now. Questions? Contact InGage.' : 'We will email you when it is approved. Your referral link and member list open here then.') + '</p></div>';
  }
  function paint() { var b = $('ambx'); if (b) b.innerHTML = body(); }
  w.ambPanel = function () {
    var a = who(), m = w.ambMine(); css();
    if (!a.view && !a.busy) setTimeout(function () { if (a === who() && !a.view && !a.busy) open(); }, 0);
    return '<div class="sdi"><h3>' + (m ? TITLE[m.ambassadorType] : 'Ambassador') + '</h3><p class="meta">Invite learners with your own link and follow their progress.</p></div><div id="ambx">' + body() + '</div>';
  };

  function css() {
    if ($('ambcss')) return; var s = d.createElement('style'); s.id = 'ambcss';
    s.textContent = '#ambx{display:grid;grid-template-columns:minmax(0,1fr);gap:18px}#ambx h3{margin:0 0 6px;font-size:19px}#ambx .card{padding:22px}.ambf{max-width:760px}.ambf form{margin:16px 0 12px}.ambg{display:grid;grid-template-columns:1fr 1fr;gap:4px 16px;margin-bottom:18px}.ambf .lk{background:none;border:0;padding:6px 0;cursor:pointer;font:inherit;font-weight:600;text-align:left}' +
      '.amber{margin:0 0 14px;padding:10px 14px;border-radius:10px;background:#fdecea;color:#a3211a;font-size:14px}.ambs{display:grid;gap:14px}.ambs p{margin:0}.ambr{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.ambr code{flex:1 1 340px;min-width:0;padding:12px 14px;border-radius:10px;background:#eef3fa;color:#0f1f3d;font:500 15px Inter,sans-serif;overflow-wrap:anywhere}' +
      '#ambx .ambk{grid-template-columns:repeat(4,minmax(0,1fr));margin:0}.ambm{display:flex;gap:10px;align-items:center;margin-bottom:12px}.ambm h3{flex:1}.ambm input{width:210px}.ambm select{width:auto}.ambe{text-align:center;padding:26px 0;margin:0}.ambt{width:100%;border-collapse:collapse;font-size:14.5px}.ambt th{padding:10px;text-align:left;font-size:13px;color:#52658a;border-bottom:1px solid #e3e8ef}.ambt td{padding:13px 10px;border-bottom:1px solid #eef2f7;overflow-wrap:anywhere;white-space:normal}.ambt tr:last-child td{border:0}#ambl>.btn{margin:14px auto 0;display:flex}' +
      '.ambp{display:flex;align-items:center;gap:10px;min-width:130px}.ambp .sdbar{flex:1;height:8px}.ambst{display:inline-block;padding:4px 10px;border-radius:99px;background:#eef1f5;color:#52658a;font-size:13px;font-weight:600;white-space:nowrap}.ambst.learning{background:#eaf0fa;color:#0b3272}.ambst.completed{background:#eef6e1;color:#35590a}' +
      '.ambh{display:flex;align-items:center;gap:14px;margin-top:20px;padding:16px 20px!important}.ambh i{width:44px;height:44px;flex:none;display:grid;place-items:center;border-radius:14px;background:#eef6e1;color:#3d6b0e}.ambh div{flex:1;min-width:0}.ambh b,.ambh span{display:block}' +
      '@media(max-width:1100px){#ambx .ambk{grid-template-columns:1fr 1fr}}@media(max-width:720px){#ambx .card{padding:18px}.ambt,.ambt tbody{display:block}.ambg{grid-template-columns:1fr}.ambm{flex-wrap:wrap}.ambm h3{flex:1 1 100%}.ambm input{flex:1 1 100%}.ambm select{flex:1}.ambr code{flex-basis:100%}.ambr .btn{flex:1}.ambt thead{display:none}.ambt tr{display:block;padding:12px 0;border-bottom:1px solid #e3e8ef}.ambt td{display:flex;justify-content:space-between;gap:14px;padding:5px 0;border:0;text-align:right}.ambt td:before{content:attr(data-l);flex:none;color:#52658a;text-align:left}}';
    d.head.appendChild(s);
  }
})(window);
