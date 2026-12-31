/* InGage API client (browser): talks to the InGage backend (Node.js + MongoDB, folder backend/).
 * It offers the calls the site already used, so the rest of the code did not change:
 *   c.auth.signUp / signInWithPassword / signInWithIdToken / signInWithOAuth (Google) / signInWithOtp /
 *          resetPasswordForEmail / updateUser / setSession / getSession / getUser / onAuthStateChange / signOut
 *   c.from('table').select(cols).eq(col, v).in(id, list).gt(created_at, time).order(col, {ascending}).limit(n)
 *          .range(a, b).single().maybeSingle(),  .insert(rows), .update(values).eq(id, v), .upsert(rows), .delete().in(id, list)
 *   c.rpc('name')
 *   c.storage.from('bucket').upload(path, file, { contentType, upsert }), .createSignedUrl(path, seconds)
 * Every call resolves to { data, error } (never throws), like before.
 * The API's field names are translated to the portal's in api-names.js.
 * Created with window.ingageApi.createClient(CFG.api.url, …);
 * CFG.api.url is the address of the InGage backend (ingage-backend project).
 * Login: the server keeps the sign-in tokens in HttpOnly cookies (page scripts cannot read them, the JSON answers do
 * not carry them). The browser only keeps who is signed in and until when ("session" below has no tokens). */
(function (w) {
  'use strict';
  var EVT = 'ingage-auth-change', N = w.API_NAMES;

  function createClient(url, key, opts) {
    var base = String(url || '').replace(/\/+$/, '');
    var ao = (opts && opts.auth) || {};
    var persist = ao.persistSession !== false, autoRefresh = ao.autoRefreshToken !== false;
    var SKEY = ao.storageKey || 'ingage-auth';
    var session = null, listeners = [], timer = null, refreshing = null, settings = null;

    function read() { if (!persist) return null; try { return JSON.parse(w.localStorage.getItem(SKEY) || 'null'); } catch (e) { return null; } }
    function write(s) { if (!persist) return; try { if (s) w.localStorage.setItem(SKEY, JSON.stringify(s)); else w.localStorage.removeItem(SKEY); } catch (e) { /* storage blocked */ } }
    function emit(ev, s) {
      listeners.slice().forEach(function (fn) { try { fn(ev, s); } catch (e) { if (w.console) console.error(e); } });
    }
    function setSessionLocal(s, ev) {
      session = s || null; write(session); schedule();
      if (ev) emit(ev, session);
    }
    function schedule() {
      if (timer) { clearTimeout(timer); timer = null; }
      if (!autoRefresh || !session || !session.expires_at) return;
      var ms = Math.max(5000, session.expires_at * 1000 - Date.now() - 60000);
      timer = setTimeout(function () { refresh(); }, Math.min(ms, 2147483000));
    }
    function errOf(status, j) {
      var m = (j && (j.message || j.error_description || j.error)) || ('HTTP ' + status);
      return { message: String(m), status: status, code: (j && j.code) || null, fields: (j && j.fields) || null };
    }
    // the server is not running (nginx/Vite answer 503 server_down) or the connection dropped: one popup, at most every 30 s
    function down(msg) {
      if (down.at && Date.now() - down.at < 30000) return; down.at = Date.now();
      var text = msg || (w.navigator && w.navigator.onLine === false ? 'You are offline. Please check your internet connection.' : 'We could not reach the InGage server. Please try again in a minute.');
      if (w.ingageMaintenance) return; // maintenance.js watches every API call and shows its screen when the server is down
      if (w.sw) w.sw({ icon: 'error', title: 'Server not reachable', text: text, confirmButtonText: 'OK' });
      else if (w.console) w.console.warn(text);
    }
    function http(method, path, body, o) {
      o = o || {};
      var h = { apikey: key || '' };
      // a token given by the caller (old email links); otherwise the login cookie goes with the request
      var tok = o.token && String(o.token).split('.').length === 3 ? o.token : '';
      if (tok) h.Authorization = 'Bearer ' + tok;
      var init = { method: method, headers: h, credentials: 'include' };
      if (o.raw) { init.body = body; if (o.type) h['Content-Type'] = o.type; if (o.upsert !== undefined) h['x-upsert'] = String(!!o.upsert); }
      else if (body !== undefined) { h['Content-Type'] = 'application/json'; init.body = JSON.stringify(body); }
      // a request with no answer (server restarting, dropped connection) ends after 60 s with a network error
      var ac = typeof w.AbortController == 'function' && !o.raw ? new w.AbortController() : null, tm = ac ? setTimeout(function () { ac.abort(); }, 60000) : 0;
      if (ac) init.signal = ac.signal;
      return w.fetch(base + path, init).then(function (r) {
        clearTimeout(tm);
        return r.text().then(function (t) {
          var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) { j = null; }
          if (r.status == 503 && j && j.error == 'server_down') down(j.message);
          if (!r.ok) return { data: null, error: errOf(r.status, j), status: r.status };
          return { data: j, error: null, status: r.status };
        });
      }, function (e) { clearTimeout(tm); down(); return { data: null, error: { message: 'Network error: ' + ((e && e.message) || 'offline'), status: 0 } }; });
    }
    // one file sent with upload progress: resolves { ok, status, error }
    function xhrPut(url, file, onProgress, cookies, type) {
      return new Promise(function (resolve) {
        var x = new w.XMLHttpRequest();
        x.open('PUT', url, true);
        if (cookies) { x.withCredentials = true; if (key) x.setRequestHeader('apikey', key); }
        x.setRequestHeader('Content-Type', type || file.type || 'application/octet-stream');
        if (x.upload && onProgress) x.upload.onprogress = function (e) { if (e.lengthComputable) onProgress(e.loaded / e.total); };
        x.onload = function () { var j = null; try { j = JSON.parse(x.responseText); } catch (e) { j = null; } resolve({ ok: x.status >= 200 && x.status < 300, status: x.status, error: x.status >= 300 ? errOf(x.status, j) : null }); };
        x.onerror = function () { resolve({ ok: false, status: 0, error: { message: 'network', status: 0 } }); };
        x.onabort = x.onerror;
        x.send(file);
      });
    }
    // an expired access token is renewed once before a request
    function fresh() {
      if (session && session.expires_at && session.expires_at * 1000 < Date.now() + 30000) return refresh();
      return Promise.resolve();
    }
    function refresh() {
      if (!session) return Promise.resolve();
      if (refreshing) return refreshing;
      refreshing = http('POST', '/auth/v1/refresh-session', undefined, { token: '' }).then(function (r) {
        refreshing = null;
        if (r.error) { if (r.status === 401 || r.status === 400) setSessionLocal(null, 'SIGNED_OUT'); return; }
        setSessionLocal(sessionOf(r.data), 'TOKEN_REFRESHED');
      });
      return refreshing;
    }
    function api(method, path, body, o) {
      return fresh().then(function () { return http(method, path, body, o); }).then(function (r) {
        // the server does not accept this login any more: renew it once and ask again (a renewal it refuses logs out)
        if (r.status !== 401 || !session || (o && o.token)) return r;
        return refresh().then(function () { return session ? http(method, path, body, o) : r; });
      });
    }

    // what is kept in the browser: who and until when (an older server's tokens are dropped)
    function keep(d) { return d ? { token_type: 'cookie', expires_in: d.expires_in, expires_at: d.expires_at, user: d.user } : null; }
    // a sign-in answer ({ expiresIn, expiresAt, user }) → what is kept
    function sessionOf(d) { return d ? { token_type: 'cookie', expires_in: d.expiresIn, expires_at: d.expiresAt, user: N.user(d.user) } : null; }
    function signedIn(r) {
      if (r.error) return { data: { user: null, session: null }, error: r.error };
      r.data = sessionOf(r.data);
      setSessionLocal(r.data, 'SIGNED_IN');
      return { data: { user: r.data.user, session: r.data }, error: null };
    }

    var auth = {
      getSession: function () {
        return fresh().then(function () { return { data: { session: session }, error: null }; });
      },
      getUser: function () {
        return api('GET', '/auth/v1/user').then(function (r) { return { data: { user: N.user(r.data) }, error: r.error }; });
      },
      onAuthStateChange: function (fn) {
        listeners.push(fn);
        // an expired saved login is renewed first, so listeners never start loading data with a dead session
        setTimeout(function () { fresh().then(function () { try { fn('INITIAL_SESSION', session); } catch (e) { /* listener error */ } }); }, 0);
        return { data: { subscription: { unsubscribe: function () { listeners = listeners.filter(function (x) { return x !== fn; }); } } } };
      },
      signUp: function (o) {
        o = o || {};
        return http('POST', '/auth/v1/signup', { email: o.email, password: o.password, details: N.details((o.options && o.options.data) || {}), redirectTo: o.options && o.options.emailRedirectTo }, { token: '' }).then(function (r) {
          if (r.error) return { data: { user: null, session: null }, error: r.error };
          // a new account is not signed in: the learner logs in next with the new password (the server session is closed)
          var ns = r.data.session;
          if (ns) http('POST', '/auth/v1/logout', undefined, { token: '' }).then(function () {}); // an older server signed in: end it
          return { data: { user: N.user(r.data.user), session: null, needsLogin: !!(ns || r.data.needsLogin) }, error: null };
        });
      },
      signInWithPassword: function (o) {
        return http('POST', '/auth/v1/login', { email: o.email, password: o.password }, { token: '' }).then(signedIn);
      },
      signInWithIdToken: function (o) {
        return http('POST', '/auth/v1/google-login', { idToken: o.token }, { token: '' }).then(signedIn);
      },
      // Google opens Google's own pop-up (no page reload); other providers are not offered
      signInWithOAuth: function (o) {
        var provider = o && o.provider;
        if (provider !== 'google') return Promise.resolve({ data: null, error: { message: 'Provider is not enabled' } });
        return loadSettings().then(function (s) {
          if (!s || !s.googleClientId) return { data: null, error: { message: 'Google sign-in is not enabled' } };
          return new Promise(function (done) {
            loadScript('https://accounts.google.com/gsi/client', function () {
              try {
                w.google.accounts.oauth2.initTokenClient({
                  client_id: s.googleClientId, scope: 'openid email profile', prompt: 'select_account',
                  error_callback: function (e) { done({ data: null, error: { message: e && e.type == 'popup_closed' ? 'Google sign-in was cancelled.' : 'Google sign-in could not start. Allow pop-ups and try again.' } }); },
                  callback: function (t) {
                    if (!t || !t.access_token) return done({ data: null, error: { message: 'Google sign-in was cancelled.' } });
                    http('POST', '/auth/v1/google-login', { accessToken: t.access_token }, { token: '' }).then(function (r) {
                      var x = signedIn(r); done({ data: x.data, error: x.error });
                    });
                  },
                }).requestAccessToken();
              } catch (e) { done({ data: null, error: { message: 'Google sign-in could not start.' } }); }
            }, function () { done({ data: null, error: { message: 'Could not load Google sign-in.' } }); });
          });
        });
      },
      signInWithOtp: function (o) {
        var op = (o && o.options) || {};
        // creating an account by invite needs a staff session: op.authToken is the staff member's access token
        return http('POST', '/auth/v1/otp', { email: o.email, createUser: op.shouldCreateUser !== false, details: N.details(op.data), redirectTo: op.emailRedirectTo }, { token: op.authToken || '' })
          .then(function (r) { return { data: {}, error: r.error }; });
      },
      resetPasswordForEmail: function (email, o) {
        return http('POST', '/auth/v1/recover', { email: email, redirectTo: o && o.redirectTo }, { token: '' })
          .then(function (r) { return { data: {}, error: r.error }; });
      },
      updateUser: function (o) {
        // with a new password the server signs out other devices and keeps this one (its refresh token)
        return api('PUT', '/auth/v1/user', { password: o.password, details: N.details(o.data) }).then(function (r) {
          if (r.error) return { data: { user: null }, error: r.error };
          r.data = N.user(r.data);
          if (session) { session.user = r.data; write(session); }
          emit('USER_UPDATED', session);
          return { data: { user: r.data }, error: null };
        });
      },
      // after an email link: the server already set the login cookie (#signed_in=1&expires_at=…)
      setSession: function (t) {
        t = t || {};
        return http('GET', '/auth/v1/user', undefined, { token: t.access_token || '' }).then(function (r) {
          if (r.error) return { data: { session: null, user: null }, error: r.error };
          r.data = N.user(r.data);
          var p = (t.access_token && payload(t.access_token)) || {}, exp = +t.expires_at || p.exp || Math.floor(Date.now() / 1000) + 3600;
          var s = { token_type: 'cookie', expires_at: exp, expires_in: exp - Math.floor(Date.now() / 1000), user: r.data };
          setSessionLocal(s, 'SIGNED_IN');
          return { data: { session: s, user: r.data }, error: null };
        });
      },
      refreshSession: function () { return refresh().then(function () { return { data: { session: session, user: session && session.user }, error: null }; }); },
      signOut: function () {
        var s = session;
        setSessionLocal(null, 'SIGNED_OUT');
        if (s) http('POST', '/auth/v1/logout', undefined, { token: '' }).then(function () {});
        return Promise.resolve({ error: null });
      },
    };

    function loadSettings() {
      // asked once, the first time someone clicks Google
      if (!settings) {
        settings = http('GET', '/auth/v1/login-options', undefined, { token: '' }).then(function (r) {
          if (!r.data) settings = null;
          return r.data;
        }).catch(function () { settings = null; return null; });
      }
      return settings;
    }

    /* ---- data: from('table') ---- */
    var routes = {
      profiles: 'learner-profiles', learner_state: 'learning-progress',
      doubts: 'mentor-questions', site_courses: 'course-catalog',
      student_records: 'student-records', college_registrations: 'college-registrations', course_batches: 'course-batches'
    };
    // c.from('table')… → one plain request: GET reads, POST adds, PUT saves, PATCH changes one, DELETE removes.
    // The body is only the data itself; filters of a read go in the address (?status=new&limit=1).
    var KEY = { doubts: 'id', site_courses: 'id', profiles: 'id', student_records: 'code', college_registrations: 'code', course_batches: 'code' };
    function Query(table) { this.t = table; this.act = 'read'; this.f = []; this.q = {}; }
    Query.prototype = {
      select: function (cols) { if (this.act == 'read' && cols && cols != '*') this.q.fields = cols.split(',').map(this.name, this).join(','); return this; },
      insert: function (v) { this.act = 'add'; this.v = v; return this; },
      upsert: function (v) { this.act = 'save'; this.v = v; return this; },
      update: function (v) { this.act = 'change'; this.v = v; return this; },
      delete: function () { this.act = 'remove'; return this; },
      eq: function (c, v) { this.f.push([c, v]); return this; },
      in: function (c, v) { this.f.push([c, v]); return this; },
      gt: function (c, v) { this.q.since = v; return this; }, // rows added after this time (created_at)
      order: function (c, o) { this.q.sort = (o && o.ascending === false ? '-' : '') + this.name(c); return this; },
      limit: function (n) { this.q.limit = n; return this; },
      range: function (a, z) { this.q.offset = a; this.q.limit = z - a + 1; return this; },
      single: function () { this.one = true; return this; },
      maybeSingle: function () { this.one = true; return this; },
      name: function (c) { return N.field(this.t, c.trim()); },
      // the signed-in account's own rows: "mine", so no id or email stands in the address
      isMe: function (c, v) {
        var u = session && session.user; if (!u) return false;
        return (c == 'user_id' || (c == 'id' && this.t == 'profiles')) ? v === u.id : c == 'email' && String(v).toLowerCase() === String(u.email).toLowerCase();
      },
      send: function () {
        var self = this, path = '/rest/v1/' + (routes[this.t] || this.t), ids = [];
        this.f.forEach(function (x) { if (x[0] == KEY[self.t]) ids = ids.concat(x[1]); });
        if (this.act == 'add') return api('POST', path, N.toApi(this.t, this.v));
        if (this.act == 'save') return api('PUT', path, N.toApi(this.t, this.v));
        if (this.act == 'change') return api('PATCH', path + '/' + encodeURIComponent(ids[0]), N.toApi(this.t, this.v));
        if (this.act == 'remove') return api('DELETE', path, { ids: ids });
        var q = {};
        this.f.forEach(function (x) { if (self.isMe(x[0], x[1])) q.mine = true; else q[self.name(x[0])] = [].concat(x[1]).join(','); });
        Object.assign(q, this.q);
        var s = Object.keys(q).map(function (k) { return k + '=' + encodeURIComponent(q[k]).replace(/%2C/g, ','); }).join('&');
        return api('GET', path + (s ? '?' + s : ''));
      },
      then: function (ok, bad) {
        var self = this;
        return this.send().then(function (r) {
          if (r.error) return { data: null, error: r.error, status: r.status };
          var d = Array.isArray(r.data) ? r.data : r.data && r.data.data; // the course list comes without the { data } around it
          if (self.act == 'remove') d = (d || []).map(function (id) { return { id: id }; });
          else { d = N.rows(self.t, d); if (self.one) d = Array.isArray(d) ? d[0] || null : d; else if (!Array.isArray(d)) d = d ? [d] : []; }
          return { data: d, error: null, status: r.status };
        }).then(ok, bad);
      },
    };

    var client = {
      auth: auth,
      // Save profile: one request. The server also updates the name and phone of the sign-in account, and answers with
      // the saved profile; the login kept in this browser gets the same name and phone.
      saveProfile: function (row) {
        return new Query('profiles').upsert(row).single().then(function (r) {
          if (r.error) return r;
          if (session && session.user && r.data) {
            session.user.user_metadata = Object.assign({}, session.user.user_metadata, { full_name: r.data.full_name, phone: r.data.phone });
            write(session); emit('USER_UPDATED', session);
          }
          return r;
        });
      },
      staffDashboard: function () {
        return api('GET', '/rest/v1/staff-dashboard').then(function (r) {
          var data = r.data && r.data.data;
          if (r.error || !data || !['questions', 'profiles', 'progress', 'staff', 'students', 'payments'].every(function (key) {
            return Array.isArray(data[key]);
          })) throw new Error('Could not load the staff dashboard');
          return {
            questions: N.rows('doubts', data.questions), profiles: N.rows('profiles', data.profiles),
            progress: N.rows('learner_state', data.progress), staff: N.rows('staff', data.staff),
            students: N.rows('student_records', data.students),
            payments: data.payments, // paid with the Fee Payment form, no enrolment yet (the learner has not signed up)
            avatar: data.avatar
          };
        });
      },
      learnerDashboard: function () {
        return api('GET', '/rest/v1/learner-dashboard').then(function (r) {
          var data = r.data && r.data.data;
          if (r.error || !data) throw new Error('Could not load the learner dashboard');
          return {
            profile: N.rows('profiles', data.profile),
            progress: N.rows('learner_state', data.progress),
            student: N.rows('student_records', data.student || null),
            ambassador: data.ambassador || null, // { ambassadorType, status } of a learner who is also an ambassador
            payments: data.payments || [] // Google programs paid by this learner, with their invoice
          };
        });
      },
      from: function (t) { return new Query(t); },
      // a discount code of Admin's coupon list: { data: { couponCode, discountAmount, message } } or an error
      // course: the course it is typed for (a code limited to other courses is refused); forPackage: true or the packageCode
      coupon: function (code, course, forPackage) { return api('GET', '/api/website/coupons/' + encodeURIComponent(code) + (course ? '?course=' + encodeURIComponent(course) : forPackage ? '?for=package' + (typeof forPackage == 'string' ? '&package=' + encodeURIComponent(forPackage) : '') : '')); },
      // checkout: whose ambassador code it is (referral-code.js)
      referral: function (code) { return api('GET', '/api/ambassador/referral/' + encodeURIComponent(code)); },
      // Dashboard → Ambassador (ambassador-tab.js), with the student login
      ambassador: {
        open: function (body) { return api('POST', '/api/ambassador/learner-login', body || {}); },
        join: function (body) { return api('POST', '/api/ambassador/join', body); },
        members: function () { return api('GET', '/api/ambassador/members'); }
      },
      // College Registration form (hub-forms.js): its choices, and one registration → { registrationNumber, … }
      // a website form (Contact …) → saved in MongoDB websiteFormSubmissions: { type, subject, page, fields: { Label: value } }
      forms: { send: function (body) { return api('POST', '/api/forms', body); } },
      colleges: {
        options: function () { return api('GET', '/api/college-registrations/options'); },
        register: function (body) { return api('POST', '/api/college-registrations', body); }
      },
      // skill assessment (questions without answers → the server scores them) and the skill report (skill-plans.js)
      skills: {
        questions: function () { return api('GET', '/api/skills/questions'); },
        submit: function (body) { return api('POST', '/api/skills', body); },
        // adaptive technical round: start → { attemptId, question, total, answered, done }; answer → the next question
        start: function (body) { return api('POST', '/api/skills/start', body); },
        answer: function (body) { return api('POST', '/api/skills/answer', body); },
        latest: function () { return api('GET', '/api/skills/latest'); }
      },
      // yearly packages: the list, mine (active / past), open a course with the package
      packages: {
        list: function () { return api('GET', '/api/packages'); },
        mine: function () { return api('GET', '/api/packages/mine'); },
        unlock: function (courseNumber) { return api('POST', '/api/packages/unlock', { courseNumber: courseNumber }); }
      },
      // Admin → Learners → Delete: the sign-in accounts and everything stored for them → { data: { erased, kept } }
      // Admin → Users: a staff login (admin, mentor, coordinator or industry)
      staffSave: function (body) { return api('POST', '/api/admin/staff', body); },
      staffRemove: function (id) { return api('DELETE', '/api/admin/staff/' + encodeURIComponent(id)); },
      eraseAccounts: function (emails) { return api('DELETE', '/rest/v1/login-accounts', { emails: emails }); },
      // staff reports (/api/admin/…): { data, error }; e.g. admin('payment-errors', { days: 90 })
      // Admin → Applications / Practical tasks: { email, jobIndex, status } or { email, taskStatus }
      learnerStatus: function (body) { return api('PATCH', '/api/admin/learner-status', body); },
      // Admin → Ambassadors: approve or pause one
      ambassadorStatus: function (id, body) { return api('PATCH', '/api/admin/ambassadors/' + encodeURIComponent(id), body); },
      // the welcome message of an ambassador: read it, then email it
      ambassadorMessage: function (id, pageUrl) { return api('GET', '/api/admin/ambassadors/' + encodeURIComponent(id) + '/message?pageUrl=' + encodeURIComponent(pageUrl)); },
      ambassadorSend: function (id, pageUrl) { return api('POST', '/api/admin/ambassadors/' + encodeURIComponent(id) + '/message', { pageUrl: pageUrl }); },
      // Admin → Packages: change one (price, credit, courses, text, isActive)
      savePackage: function (code, body) { return api('PATCH', '/api/admin/packages/' + encodeURIComponent(code), body); },
      // internships and jobs matched to the courses (live-jobs.js); all but the list: Admin only
      liveJobs: {
        // courses: [1, 6] = only the openings of these courses
        list: function (courses) { return api('GET', '/api/live-jobs' + (courses ? '?courses=' + courses.join(',') : '')); },
        hide: function (id, isHidden) { return api('PATCH', '/api/admin/live-jobs/' + encodeURIComponent(id), { isHidden: isHidden }); },
        refresh: function () { return api('POST', '/api/admin/live-jobs/refresh'); },
        // openings added by staff: id '' = a new one
        save: function (id, body) { return id ? api('PUT', '/api/admin/live-jobs/' + encodeURIComponent(id), body) : api('POST', '/api/admin/live-jobs', body); },
        remove: function (id) { return api('DELETE', '/api/admin/live-jobs/' + encodeURIComponent(id)); }
      },
      admin: function (what, q) {
        var qs = Object.keys(q || {}).filter(function (k) { return q[k] != null && q[k] !== ''; }).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(q[k]); }).join('&');
        return api('GET', '/api/admin/' + what + (qs ? '?' + qs : ''));
      },
      // Admin course files → Amazon S3: start (→ { id, uploadUrl }), the file (put), finish (checks it arrived)
      media: {
        start: function (b) { return api('POST', '/api/admin/media', b); },
        finish: function (id) { return api('POST', '/api/admin/media/' + encodeURIComponent(id) + '/finish'); },
        list: function (q) { return api('GET', '/api/admin/media' + (q && q.courseNumber ? '?courseNumber=' + encodeURIComponent(q.courseNumber) : '')); },
        // the file through this server (when the browser cannot reach S3 itself); onProgress(0…1)
        put: function (id, file, onProgress) { return fresh().then(function () { return xhrPut(base + '/api/admin/media/' + encodeURIComponent(id) + '/file', file, onProgress, true); }); },
        direct: function (url, file, type, onProgress) { return xhrPut(url, file, onProgress, false, type); }
      },
      rpc: function (fn) {
        var call = { hub_accounts: ['GET', 'login-accounts'], hub_password_set: ['POST', 'confirm-password-setup'] }[fn];
        return api(call[0], '/rest/v1/' + call[1]).then(function (r) {
          return r.error ? { data: null, error: r.error } : { data: N.answer(fn, r.data.data), error: null };
        });
      },
      storage: {
        from: function (b) {
          var enc = function (p) { return String(p).split('/').map(encodeURIComponent).join('/'); };
          return {
            upload: function (path, file, o) {
              o = o || {};
              return api('POST', '/storage/v1/object/' + encodeURIComponent(b) + '/' + enc(path), file, { raw: true, type: o.contentType || (file && file.type) || 'application/octet-stream', upsert: !!o.upsert })
                .then(function (r) { return r.error ? { data: null, error: r.error } : { data: { path: path, fullPath: b + '/' + path }, error: null }; });
            },
            createSignedUrl: function (path, seconds) {
              return api('POST', '/storage/v1/object/sign/' + encodeURIComponent(b) + '/' + enc(path), { expiresIn: seconds || 3600 })
                .then(function (r) { return r.error ? { data: null, error: r.error } : { data: { signedUrl: r.data.signedUrl }, error: null }; });
            },
          };
        },
      },
    };

    // start: the saved session, or one handed over in the address (#access_token=… from an email link)
    session = read();
    // a login saved by the older version (tokens in the browser): drop the tokens; the cookie, if any, renews it
    if (session && (session.access_token || session.refresh_token)) { session = keep(session); write(session); }
    if (session && session.expires_at && session.expires_at * 1000 < Date.now()) setTimeout(refresh, 0);
    schedule();
    // password-reset and sign-up confirmation links are handled here; invite / sign-in links (type=magiclink) are left
    // for the Create-your-password page (student-invite.js), which reads them itself
    if (ao.detectSessionInUrl !== false) {
      var hp = new URLSearchParams(String(w.location.hash || '').replace(/^#/, ''));
      var type = hp.get('type');
      if ((hp.get('signed_in') || (hp.get('access_token') && hp.get('refresh_token'))) && (type === 'recovery' || type === 'signup')) {
        auth.setSession({ access_token: hp.get('access_token'), expires_at: hp.get('expires_at') }).then(function (r) {
          if (!r.error && type === 'recovery') emit('PASSWORD_RECOVERY', session);
        });
        try { w.history.replaceState(w.history.state, '', w.location.pathname + w.location.search); } catch (e) { /* keep the address */ }
      }
    }
    // another tab signed in or out
    w.addEventListener('storage', function (e) {
      if (e.key !== SKEY || !persist) return;
      var s = read();
      if (JSON.stringify(s) === JSON.stringify(session)) return;
      session = s; schedule();
      emit(s ? 'SIGNED_IN' : 'SIGNED_OUT', s);
    });
    return client;
  }

  function payload(t) {
    try { var b = String(t).split('.')[1].replace(/-/g, '+').replace(/_/g, '/'); while (b.length % 4) b += '='; return JSON.parse(decodeURIComponent(escape(w.atob(b)))); } catch (e) { return null; }
  }
  function loadScript(src, ok, bad) {
    if (w.lsd) return w.lsd(src, ok, bad);
    var s = w.document.createElement('script'); s.src = src; s.async = true; s.onload = ok; s.onerror = bad; w.document.head.appendChild(s);
  }

  w.ingageApi = { createClient: createClient, event: EVT };
})(window);
