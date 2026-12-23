/* ingage EduTech – "Create your password" (#set-password; on the website /set-password).
 * A student whose record InGage added opens it from a one-time email link (server sign-in). Saving the password signs the
 * student in, marks the student record (server function hub_password_set) and opens the student dashboard (#learn).
 * The backend only sends the email link back to sites listed in its ALLOWED_ORIGINS setting.
 */
(function (w) {
  'use strict';
  var d = w.document, KEY = 'sf_invite';
  var $ = function (i) { return d.getElementById(i); };
  var esc = function (v) { return w.esc ? w.esc(v) : String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var okMail = function (v) { return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(v || '')); };
  function store(k, v) { try { if (v == null) w.sessionStorage.removeItem(k); else w.sessionStorage.setItem(k, v); } catch (e) { /* storage blocked */ } }
  function stored(k) { try { return w.sessionStorage.getItem(k) || ''; } catch (e) { return ''; } }

  /* 1. the email link returns signed in (login cookie set; the address has #signed_in=1&type=…): keep that for this page only and
   *    take them out of the address, before anything else reads it */
  (function grab() {
    var h = String(w.location.hash || '');
    if (!/signed_in=|access_token=|error_description=/.test(h)) return;
    store(KEY, h.replace(/^#/, ''));
    try { w.history.replaceState(null, '', w.location.pathname + w.location.search + '#set-password'); } catch (e) { w.location.hash = 'set-password'; }
  })();
  function params() {
    var o = {}; stored(KEY).split('&').forEach(function (p) { var i = p.indexOf('='); if (i > 0) { try { o[decodeURIComponent(p.slice(0, i))] = decodeURIComponent(p.slice(i + 1).replace(/\+/g, ' ')); } catch (e) { /* bad part */ } } });
    return o;
  }
  function sbOn() { return !!(w.sbOn && w.sbOn() && w.sbGet); }

  /* 2. the link in the email: the website's /set-password page, or this page without the hash */
  w.setPwLink = function () {
    var l = w.location;
    return /\/lms\//.test(l.pathname) ? l.origin + '/set-password' : l.origin + l.pathname;
  };
  // A separate client sends the emails: "implicit" links work on the student's own phone or laptop (the main client's
  // links only work in the browser that asked for them), and the admin stays signed in.
  var INV = null;
  function mailer(cb) {
    if (INV) return cb(INV);
    w.sbGet(function () {
      try {
        INV = w.ingageApi.createClient(w.CFG.api.url, w.CFG.api.key, { auth: { flowType: 'implicit', persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'sb-ingage-invite' } });
      } catch (e) { return cb(null, 'Email could not start.'); }
      cb(INV);
    });
  }
  function sendLink(email, data, create, cb) {
    if (!sbOn()) return cb('Email invites need the site to be connected to the InGage backend.');
    email = String(email || '').trim().toLowerCase();
    if (!okMail(email)) return cb('There is no valid email for this student.');
    mailer(function (c, e) {
      if (!c) return cb(e);
      var o = { shouldCreateUser: !!create, emailRedirectTo: w.setPwLink() };
      if (create && w.SBTOKEN) o.authToken = w.SBTOKEN; // a new account by invite is made as the signed-in staff member
      if (data) o.data = data;
      c.auth.signInWithOtp({ email: email, options: o }).then(function (r) {
        if (!r.error) return cb(null);
        var m = r.error.message || 'error';
        cb(/rate|seconds|too many/i.test(m) ? 'Too many emails were sent just now. Wait a minute, then try again.' : /signups? not allowed/i.test(m) ? 'New sign-ups are switched off on the backend.' : m);
      }, function () { cb('No connection. Please try again.'); });
    });
  }

  /* 3. the student's page: Create your password */
  function section() {
    if ($('set-password')) return;
    var host = $('courses') && $('courses').parentNode; if (!host) return;
    var s = d.createElement('section'); s.className = 'v'; s.id = 'set-password';
    s.innerHTML = '<div class="w fxw" style="max-width:560px"><p class="fxo">Student account</p><h2>Create your <em>password</em></h2>' +
      '<p class="sub">Set a password once, then log in any time with your email and this password.</p><div class="card fxcard" id="spw"></div></div>';
    host.appendChild(s);
  }
  // the same page for a password-reset link (type=recovery): other words, and always the new-password form
  var RESET = false;
  function heading() {
    var s = $('set-password'); if (!s) return;
    s.querySelector('h2').innerHTML = RESET ? 'Set a new <em>password</em>' : 'Create your <em>password</em>';
    s.querySelector('.sub').textContent = RESET ? 'Choose a new password for your account. Your old password stops working.' : 'Set a password once, then log in any time with your email and this password.';
  }
  function box(h) { var b = $('spw'); if (b) b.innerHTML = h; }
  function resendForm(msg, email) {
    box('<div class="hbbulk" style="background:#fff4cc">' + msg + '</div>' +
      '<label for="spw_e" style="display:block;font-weight:700;margin:14px 0 6px">Your email</label><input id="spw_e" type="email" autocomplete="email" placeholder="name@email.com" value="' + esc(email || '') + '">' +
      '<button class="btn fxsub" id="spw_r" type="button" onclick="spwResend()">Email me a new link</button>' +
      '<p class="meta" style="margin:12px 0 0">' + (RESET ? 'Remember your password?' : 'Already created your password?') + ' <a class="lk" href="#landing" onclick="if(window.showLogin){showLogin()}">Log in</a>. Need help? WhatsApp 99416 56492.</p>');
  }
  w.spwResend = function () {
    var e = String(($('spw_e') || {}).value || '').trim().toLowerCase(), b = $('spw_r');
    if (!okMail(e)) return w.sw({ icon: 'warning', title: 'Please enter a valid email', confirmButtonText: 'OK' });
    if (b) { b.disabled = true; b.textContent = 'Sending…'; }
    var again = RESET ? function (cb) {
      w.sbGet(function (c) { c.auth.resetPasswordForEmail(e, { redirectTo: w.setPwLink() }).then(function (r) { cb(r.error ? r.error.message : null); }, function () { cb('No connection. Please try again.'); }); });
    } : function (cb) { sendLink(e, null, false, cb); };
    again(function (err) {
      if (b) { b.disabled = false; b.textContent = 'Email me a new link'; }
      if (err && !/signups? not allowed|not found/i.test(err)) return w.sw({ icon: 'error', title: 'Could not send', text: err });
      // the same answer whether or not the email has an account
      w.sw({ icon: 'success', title: 'Check your email', html: 'If <b>' + esc(e) + '</b> has a student account, a new link is on its way.', confirmButtonText: 'OK' });
      box('<div class="hbbulk" style="background:#e7f6d6">📧 If <b>' + esc(e) + '</b> has a student account, a new link is on its way. Open it on this device or any other. Check the spam folder too.</div>');
    });
  };
  function form(email) {
    box('<p class="meta" style="margin:0 0 14px">Signed in as <b data-keep>' + esc(email) + '</b></p>' +
      '<label for="spw_p" style="display:block;font-weight:700;margin:0 0 6px">New password</label><input id="spw_p" type="password" autocomplete="new-password" placeholder="At least 8 characters, a letter and a number">' +
      '<label for="spw_p2" style="display:block;font-weight:700;margin:14px 0 6px">Type it again</label><input id="spw_p2" type="password" autocomplete="new-password">' +
      '<label style="display:flex;gap:8px;align-items:center;margin:12px 0 0;font-weight:500"><input type="checkbox" style="width:auto;margin:0" onchange="document.getElementById(\'spw_p\').type=document.getElementById(\'spw_p2\').type=this.checked?\'text\':\'password\'"> Show password</label>' +
      '<button class="btn fxsub" id="spw_b" type="button" onclick="spwSave()">Save password and open my dashboard →</button>');
  }
  /* A student who already has an account (signed up before, uses Google, or created a password for an earlier course)
   * can open the same email link. They are not asked to make a new password: the
   * new course is already in their dashboard, and the login they use today stays the same. */
  function hasLogin(u, cb) {
    var m = (u && u.user_metadata) || {}, ids = (u && u.identities) || [];
    if ('pf' in m || ids.some(function (i) { return i.provider && i.provider != 'email'; })) return cb(true);
    // a password made for an earlier course (hub_password_set marks the student record): read with this session
    var em = String((u && u.email) || '').toLowerCase(), no = function () { cb(false); };
    if (!em || !sbOn()) return no();
    w.sbGet(function (c) {
      c.from('student_records').select('login').eq('email', em).limit(1).then(function (r) {
        var st = r && r.data && r.data[0]; cb(!!(st && st.login == 'password'));
      }, no);
    });
  }
  function existing(u) {
    var email = String(u.email || '').toLowerCase(), ids = u.identities || [], soc = ids.filter(function (i) { return i.provider && i.provider != 'email'; }).map(function (i) { return i.provider; });
    var how = soc.length ? 'with ' + soc.map(function (p) { return p.charAt(0).toUpperCase() + p.slice(1).replace(/_oidc$/, ''); }).join(' / ') : 'with your email and password';
    box('<div class="hbbulk" style="background:#e7f6d6">✅ Signed in as <b data-keep>' + esc(email) + '</b>. Your new course has been added to your existing student account.</div>' +
      '<p class="meta" style="margin:14px 0 0">Keep logging in ' + esc(how) + ', as before. No new account or password is needed.</p>' +
      '<button class="btn fxsub" id="spw_go" type="button" onclick="spwOpen()">Open my dashboard →</button>' +
      '<p class="meta" style="margin:12px 0 0"><a class="lk" href="#set-password" onclick="spwNew();return false">Set a new password instead</a></p>');
    SPW.u = u;
  }
  var SPW = {};
  w.spwOpen = function () {
    var u = SPW.u; SPW.u = null;
    if (!u) { w.location.hash = 'learn'; return; }
    w.sbGet(function (c) { c.rpc('hub_password_set').then(function () {}, function () {}); }); // Admin: the registration is linked to a login
    if (w.sbUser) w.sbUser(u); else w.location.hash = 'learn';
  };
  w.spwNew = function () { var u = SPW.u; if (u) form(String(u.email || '').toLowerCase()); };
  var pwOk = function (p) { return w.pwOk ? w.pwOk(p) : p.length >= 8 && p.length <= 72 && /[A-Za-z]/.test(p) && /\d/.test(p); };
  w.spwSave = function () {
    var p = String(($('spw_p') || {}).value || ''), b = $('spw_b');
    if (!pwOk(p)) return w.sw({ icon: 'warning', title: 'Password must be 8–72 characters with at least one letter and one number.', confirmButtonText: 'OK' });
    if (p !== String(($('spw_p2') || {}).value || '')) return w.sw({ icon: 'warning', title: 'The two passwords do not match.', confirmButtonText: 'OK' });
    if (b) { b.disabled = true; b.textContent = 'Saving…'; }
    w.sbGet(function (c) {
      c.auth.updateUser({ password: p }).then(function (r) {
        if (r.error) { if (b) { b.disabled = false; b.textContent = 'Save password and open my dashboard →'; } return w.sw({ icon: 'error', title: 'Could not save the password', text: r.error.message }); }
        // tell Admin: registration → "Password created"
        c.rpc('hub_password_set').then(function (x) { if (x && x.error && w.console) w.console.warn('hub_password_set:', x.error.message); }, function () {});
        var u = r.data && r.data.user;
        box('<div class="hbbulk" style="background:#e7f6d6">✅ Password saved. Opening your dashboard…</div>');
        if (u && w.sbUser) w.sbUser(u); // signs the student in and opens the dashboard
        else w.location.hash = 'learn';
      }, function () { if (b) { b.disabled = false; b.textContent = 'Save password and open my dashboard →'; } w.sw({ icon: 'error', title: 'No connection', text: 'Please try again.' }); });
    });
  };
  var busy = false;
  function start() {
    section();
    if (!$('spw') || busy) return;
    var p = params();
    if (p.type) RESET = p.type == 'recovery';
    heading();
    if (p.error_description || p.error) { store(KEY, null); w.sw({ icon: 'warning', title: 'This link has expired', text: (RESET ? 'Password reset' : 'Sign-in') + ' links work once and expire after a while. Enter your email to get a new one.', confirmButtonText: 'OK' }); return resendForm('⚠️ This link has expired or was already used. Enter your email to get a new one.'); }
    if (!sbOn()) return resendForm('Creating a password needs the site to be online. Please try again later.');
    busy = true; box('<p class="meta">Checking your link…</p>');
    w.sbGet(function (c) {
      var done = function (user, msg) {
        busy = false; store(KEY, null);
        if (!(user && user.email)) return resendForm(msg || 'Open the link from your invite email to create your password. If it has expired, get a new one here.');
        if (RESET) return form(String(user.email).toLowerCase());
        hasLogin(user, function (yes) { if (yes) existing(user); else form(String(user.email).toLowerCase()); });
      };
      if (p.signed_in || (p.access_token && p.refresh_token)) {
        c.auth.setSession({ access_token: p.access_token, expires_at: p.expires_at }).then(function (r) {
          done(!r.error && r.data && r.data.user, r.error ? '⚠️ This link has expired or was already used. Enter your email to get a new one.' : '');
        }, function () { done(null, 'No connection. Please try again.'); });
      } else c.auth.getSession().then(function (r) { var s = r.data && r.data.session; done(s && s.user); }, function () { done(null); });
    });
  }
  function onRoute() { if ((w.location.hash || '') == '#set-password') start(); }
  section();
  w.addEventListener('hashchange', onRoute);
  function boot() { section(); if (w.location.hash == '#set-password' && w.route) w.route(); onRoute(); }
  if (d.readyState == 'loading') d.addEventListener('DOMContentLoaded', boot); else boot();
})(window);
