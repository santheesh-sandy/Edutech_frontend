/* ingage EduTech – Admin → Courses: the public website page of each course, and the Google / job role pages.
 *
 * 1. Course editor → "Public website page": page address, level, picture and text. Saved with the course (fields slug,
 *    level, pageImage, pageDescription). Price, hours, skills, modules and projects on that page are the course's own.
 * 2. Admin → Courses → "Google & job role pages": the public pages that are not portal courses. Saved through the staff
 *    API (/api/admin/website/courses).
 * Both are in the collection "courses". Without the backend nothing here runs. Loaded after site-live.js.
 */
(function (w) {
  'use strict';
  var d = w.document;
  if (!(w.sbOn && w.sbOn())) return;
  var API = String(w.CFG.api.url || '').replace(/\/+$/, '') + '/api/admin/website/courses';
  var LEVELS = ['Beginner', 'Beginner / Intermediate', 'Intermediate', 'Intermediate / Advanced', 'Advanced'];
  function esc(v) { return w.esc ? w.esc(v) : String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function $(id) { return d.getElementById(id); }
  function slugOf(t) { return String(t || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80).replace(/-+$/, ''); }
  function slugOk(s) { return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s); }
  function money(n) { return '₹' + Number(n || 0).toLocaleString('en-IN'); }
  function toast(t) { w.sw({ toast: true, position: 'top-end', icon: 'success', title: t, timer: 2200, showConfirmButton: false }); }
  function levels(v) {
    return (v && LEVELS.indexOf(v) < 0 ? [v] : []).concat([''], LEVELS).map(function (x) { return '<option value="' + esc(x) + '"' + (x == (v || '') ? ' selected' : '') + '>' + (x ? esc(x) : 'Not shown') + '</option>'; }).join('');
  }

  /* ---------- 1. portal course: its public page ---------- */
  var KEYS = ['slug', 'level', 'pageImage', 'pageDescription'];
  // what the server last sent for this course (the course list in memory can be a visitor's copy without these fields)
  function stored(id) {
    var S = w.COURSE_SYNC, r = ((S && S.rows) || []).filter(function (x) { return +x.id == +id; })[0];
    return Object.assign({}, r && r.data, w.cf && w.cf(id));
  }
  var P = null; // { of: the open course, v: values, touched: {} }
  function open() {
    var c = w.CED; if (!c) { P = null; return null; }
    if (!P || P.of !== c) {
      var s = w.CE == 'new' ? {} : stored(c.i), v = {};
      KEYS.forEach(function (k) { v[k] = s[k] || ''; });
      P = { of: c, v: v, touched: {}, fresh: w.CE == 'new' };
    }
    return P;
  }
  function addr(v) {
    var s = String(v || '').trim();
    if (!s) return 'No address: this course has no page on the public website.';
    return 'Page: ' + esc(w.location.origin + '/courses/project-based/' + s);
  }
  w.cpSet = function (k, v) {
    var p = open(); if (!p) return;
    p.v[k] = v; p.touched[k] = 1; w.CED['page_' + k] = v; // marks the course as changed, for "Discard your changes?"
    if (k == 'slug' && $('cx_pgurl')) $('cx_pgurl').innerHTML = addr(v);
  };
  function pageField() {
    var top = $('cx_top'), p = top && open();
    if (!p || $('cx_pg')) return;
    var at = $('cx_iv') ? $('cx_iv').closest('.cxiv') : $('cx_s'); if (!at || !top.contains(at)) return;
    var v = p.v;
    if (p.fresh && !p.touched.slug) v.slug = slugOf(w.CED.t);
    at.insertAdjacentHTML('afterend', '<div class="card" id="cx_pg" style="background:var(--soft);margin:18px 0 0"><b>🌐 Public website page</b>' +
      '<p class="meta" style="margin:4px 0 0">The page visitors see before they log in. Its title, price, hours, skills, modules and projects are the ones of this course.</p>' +
      '<div class="two"><div><label for="cx_slug">Page address</label><input id="cx_slug" value="' + esc(v.slug) + '" placeholder="e.g. cloud-computing" oninput="cpSet(\'slug\',this.value)">' +
      '<p class="meta" id="cx_pgurl" style="font-size:12.5px;margin:4px 0 0;overflow-wrap:anywhere">' + addr(v.slug) + '</p></div>' +
      '<div><label for="cx_level">Level</label><select id="cx_level" onchange="cpSet(\'level\',this.value)">' + levels(v.level) + '</select></div></div>' +
      '<label for="cx_pgimg">Page picture (link or /assets/… path)</label><input id="cx_pgimg" value="' + esc(v.pageImage) + '" placeholder="Empty: the cover image is used" oninput="cpSet(\'pageImage\',this.value)">' +
      '<label for="cx_pgtext">Page text</label><textarea id="cx_pgtext" rows="3" placeholder="Empty: the short summary is used" oninput="cpSet(\'pageDescription\',this.value)">' + esc(v.pageDescription) + '</textarea></div>');
    var t = $('cx_t');
    if (p.fresh && t) t.addEventListener('input', function () {
      var q = open(), s = $('cx_slug'); if (!q || q.touched.slug || !s) return;
      q.v.slug = s.value = slugOf(t.value); $('cx_pgurl').innerHTML = addr(q.v.slug);
    });
  }
  function hookSave() {
    var x = w.cxExtra;
    if (typeof x == 'function' && !x.__cp) {
      var nx = function (c, o) {
        var r = x.apply(this, arguments), p = open();
        // only what was changed here is sent; the server keeps the rest
        if (p && p.of === c) KEYS.forEach(function (k) { if (p.touched[k] || (p.fresh && k == 'slug' && p.v.slug)) o[k] = String(p.v[k] || '').trim(); });
        return r;
      };
      nx.__cp = 1; nx.__iv = x.__iv; w.cxExtra = nx;
    }
    var s = w.cxSave;
    if (typeof s == 'function' && !s.__cp) {
      var ns = function () {
        var p = open();
        if (p && p.touched.slug) {
          p.v.slug = String(p.v.slug || '').trim().toLowerCase();
          if (p.v.slug && !slugOk(p.v.slug)) {
            w.sw({ icon: 'warning', title: 'Check the page address', text: 'Use small letters, numbers and dashes only, for example cloud-computing. Or leave it empty for no public page.', confirmButtonText: 'OK' });
            var f = $('cx_slug'); if (f) { if (w.cxTabFor) w.cxTabFor(f); f.scrollIntoView({ block: 'center' }); f.focus(); }
            return;
          }
        }
        return s.apply(this, arguments);
      };
      ns.__cp = 1; ns.__iv = s.__iv; ns.__cc = s.__cc; w.cxSave = ns;
    }
  }

  /* ---------- 2. Google and job role pages ---------- */
  var W = { rows: null, err: '', busy: false, type: 'google', ed: null };
  function call(method, path, body) {
    return w.fetch(API + path, { method: method, credentials: 'include', cache: 'no-store', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) {
        return r.text().then(function (t) {
          var j = {}; try { j = JSON.parse(t || '{}'); } catch (e) { /* not JSON */ }
          if (!r.ok) throw new Error(r.status == 401 ? 'Please log in again.' : r.status == 403 ? 'Your account is not allowed to change courses.' : j.message || (j.error && j.error.message) || 'The server could not save this.');
          return j;
        });
      });
  }
  function load() {
    if (W.busy) return; W.busy = true;
    call('GET', '?size=100').then(function (j) { W.rows = j.data || []; W.err = ''; }, function (e) { W.err = e.message || 'Could not reach the server.'; })
      .then(function () { W.busy = false; draw(); });
  }
  function rowHtml(c) {
    return '<div class="cxr' + (c.isHidden ? ' off' : '') + '"><div class="cxr-m">' + (c.pageImage ? '<img src="' + esc(c.pageImage) + '" alt="" loading="lazy">' : '🌐') + '</div>' +
      '<div class="cxr-i"><b>' + esc(c.programTitle || c.title) + '</b><div class="meta">/courses/' + esc(c.slug) + '</div><div class="meta">' + esc(c.duration || '') + ' · ' + money(c.fee) + '</div></div>' +
      '<div class="cxr-s"><select class="' + (c.isHidden ? 'hid' : 'live') + '" aria-label="Status of ' + esc(c.title) + '" onchange="cpStatus(\'' + esc(c.id) + '\',this.value)"><option value="live"' + (c.isHidden ? '' : ' selected') + '>Shown</option><option value="hid"' + (c.isHidden ? ' selected' : '') + '>Hidden</option></select></div>' +
      '<div class="cxr-a"><button type="button" class="btn" onclick="cpEdit(\'' + esc(c.id) + '\')">Edit</button><a class="btn o" target="_blank" rel="noopener" href="/courses/' + esc(c.slug) + '">View</a></div></div>';
  }
  function mods(c) { return ((c.program && c.program.modules) || []); }
  function edHtml(c) {
    var inp = function (id, l, v, ex) { return '<label for="cp_' + id + '">' + l + '</label><input id="cp_' + id + '" value="' + esc(v == null ? '' : v) + '" ' + (ex || '') + '>'; };
    return '<div class="jb"><b style="font-size:17px">✏️ ' + esc(c.id ? c.programTitle || c.title : 'New ' + (c.courseType == 'google' ? 'Google program' : 'job role') + ' page') + '</b><button type="button" class="btn o" onclick="cpClose()">✕ Close</button></div>' +
      '<p class="meta" style="margin:4px 0 0">' + (c.courseType == 'google' ? 'The price is used everywhere: on the website page, under Explore in the portal and in the fee payment form.' : 'This is a page of the public website. It is not a course learners can buy in the portal.') + '</p>' +
      '<div class="ok" id="cp_err" role="alert" style="display:none;background:#fdecea;color:#b3261e;border-color:#f5c2c0"></div>' +
      '<div class="two"><div>' + inp('title', 'Title *', c.title) + inp('programTitle', 'Name on the course card', c.programTitle) + (c.courseType == 'google' ? inp('programCode', 'Program code (for your team only)', c.programCode) : '') + inp('slug', 'Page address * (/courses/…)', c.slug) + inp('pageImage', 'Picture (link or /assets/… path)', c.pageImage) + '</div>' +
      '<div>' + inp('fee', 'Price in ₹ *', c.fee, 'type="number" min="0"') + inp('originalPrice', 'Crossed-out price in ₹ (optional)', c.originalPrice, 'type="number" min="0"') + inp('duration', 'Duration', c.duration, 'placeholder="e.g. 8–12 Weeks"') + inp('courseDays', 'Duration on the course card', c.courseDays) + '</div></div>' +
      '<label for="cp_desc">Page text</label><textarea id="cp_desc" rows="3">' + esc((c.hero && c.hero.description) || '') + '</textarea>' +
      '<label for="cp_skills">Skills (one per line)</label><textarea id="cp_skills" rows="5">' + esc((c.skills || []).join('\n')) + '</textarea>' +
      '<label for="cp_out">What learners will be able to do (one per line)</label><textarea id="cp_out" rows="5">' + esc(((c.responsibilitiesSection && c.responsibilitiesSection.items) || []).join('\n')) + '</textarea>' +
      '<label for="cp_mods">Modules * (one per line: title | text)</label><textarea id="cp_mods" rows="8" placeholder="Cloud basics | What the cloud is and how companies use it">' + esc(mods(c).map(function (m) { return m.title + (m.description ? ' | ' + m.description : ''); }).join('\n')) + '</textarea>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:20px"><button type="button" class="btn" id="cp_save" onclick="cpSave()">💾 Save page</button><button type="button" class="btn o" onclick="cpClose()">Cancel</button></div>';
  }
  function html() {
    if (W.ed) return edHtml(W.ed);
    var n = function (t) { return (W.rows || []).filter(function (c) { return c.courseType == t; }).length; };
    var chip = function (t, l) { return '<button type="button" class="' + (W.type == t ? 'on' : '') + '" aria-pressed="' + (W.type == t) + '" onclick="cpType(\'' + t + '\')">' + l + '<span>' + n(t) + '</span></button>'; };
    return '<div class="jb"><b style="font-size:17px">Google &amp; job role pages</b>' + (W.rows ? '<button type="button" class="btn" onclick="cpNew()">➕ Add ' + (W.type == 'google' ? 'Google program' : 'job role') + '</button>' : '') + '</div><p class="meta" style="margin:4px 0 12px">Google programs also show under Explore and in the fee payment form, with the price set here. Job roles are pages of the public website only. Changes show on the website within a minute.</p>' +
      (W.err ? '<p style="color:#b3261e">' + esc(W.err) + ' <button type="button" class="btn o" onclick="cpReload()">Try again</button></p>' : !W.rows ? '<p class="meta">Loading…</p>' :
        '<div class="cxbar2"><div class="cxf" role="group" aria-label="Page type">' + chip('google', 'Google programs') + chip('jobRole', 'Job roles') + '</div></div><div class="cxls">' +
        w.adPg('g' + W.type, W.rows.filter(function (c) { return c.courseType == W.type; })).map(rowHtml).join('') + '</div>' + w.adPgBar('g' + W.type, n(W.type)));
  }
  function draw() { var b = $('cp_box'); if (b) b.innerHTML = html(); }
  function changed() { if (w.hubProgramsChanged) w.hubProgramsChanged(); } // Explore and the fee form show the same programs
  function find(id) { return (W.rows || []).filter(function (c) { return c.id == id; })[0]; }
  w.cpReload = function () { W.err = ''; W.rows = null; draw(); load(); };
  w.cpType = function (t) { W.type = t; draw(); };
  w.cpEdit = function (id) { W.ed = find(id) || null; draw(); $('cp_box').scrollIntoView({ block: 'start' }); };
  w.cpNew = function () { W.ed = { courseType: W.type, title: '', slug: '' }; draw(); $('cp_box').scrollIntoView({ block: 'start' }); };
  w.cpClose = function () { W.ed = null; draw(); $('cp_box').scrollIntoView({ block: 'start' }); };
  function put(id, body) { return call('PUT', '/' + id, body).then(function (j) { W.rows = W.rows.map(function (c) { return c.id == id ? j.data : c; }); return j.data; }); }
  w.cpStatus = function (id, v) {
    put(id, { isHidden: v == 'hid' }).then(function () { toast(v == 'hid' ? 'Page hidden' : 'Page shown'); changed(); draw(); },
      function (e) { draw(); w.sw({ icon: 'error', title: 'Not saved', text: e.message, confirmButtonText: 'OK' }); });
  };
  w.cpSave = function () {
    var c = W.ed, val = function (k) { return $('cp_' + k).value.trim(); }, lines = function (k) { return val(k).split('\n').map(function (x) { return x.trim(); }).filter(Boolean); };
    var bad = function (k, m) { var b = $('cp_err'); b.textContent = '⚠️ ' + m; b.style.display = 'block'; (k ? $('cp_' + k) : b).scrollIntoView({ block: 'center' }); if (k) $('cp_' + k).focus(); };
    if (!val('title')) return bad('title', 'Add a title.');
    if (!slugOk(val('slug'))) return bad('slug', 'The page address can have small letters, numbers and dashes only.');
    if (val('fee') === '' || !(+val('fee') >= 0)) return bad('fee', 'Add a price.');
    var o = { title: val('title'), programTitle: val('programTitle'), slug: val('slug'), pageImage: val('pageImage'), fee: +val('fee'), originalPrice: val('originalPrice') === '' ? null : +val('originalPrice'), duration: val('duration'), courseDays: val('courseDays'), skills: lines('skills') };
    if ($('cp_programCode')) o.programCode = val('programCode');
    var old = mods(c), list = lines('mods').map(function (x, i) {
      var p = x.split('|'), t = p.shift().trim(), same = old.filter(function (m) { return m.title == t; })[0] || {};
      return Object.assign({}, same, { number: (i < 9 ? '0' : '') + (i + 1), title: t, description: p.join('|').trim() });
    });
    if (!list.length) return bad('mods', 'Add at least one module.');
    if (list.some(function (m) { return !m.title; })) return bad('mods', 'Every module needs a title before the “|”.');
    var name = o.programTitle || o.title, oldName = c.programTitle || c.title, was = c.hero || {}, like = (W.rows || []).filter(function (x) { return x.courseType == c.courseType; })[0] || {}, lp = like.program || {};
    // the title, picture and length also stand in the page header and the price card: a changed one is changed there too
    var moved = function (k) { return !c.id || o[k] != (c[k] || ''); };
    o.hero = Object.assign({}, was, { description: $('cp_desc').value.trim() });
    if (!c.id || name != oldName) { o.hero.title = name; delete o.hero.titleParts; }
    if (moved('pageImage')) o.hero.image = o.pageImage;
    if (moved('duration')) o.hero.duration = o.duration;
    o.hero.infoItems = c.id ? (was.infoItems || []).map(function (x) { return x.icon == 'Clock' && moved('duration') ? Object.assign({}, x, { label: o.duration }) : x; }) : [{ icon: 'Clock', label: o.duration || 'Self-paced' }, { icon: 'Layers', label: list.length + ' modules' }];
    o.enrollment = Object.assign({}, c.enrollment || { eyebrow: c.courseType == 'google' ? 'GOOGLE CLOUD' : 'JOB ROLE' });
    if (moved('duration')) o.enrollment.duration = o.duration;
    if (!c.id || name != oldName) { o.enrollment.titleLine1 = name; o.enrollment.titleLine2 = ''; }
    o.program = Object.assign({}, c.program || { name: o.title, badgeCode: o.title.slice(0, 3).toUpperCase(), category: o.title, color: lp.color || '#15428f', bgTint: lp.bgTint || 'rgba(21, 66, 143, 0.08)' }, { modules: list });
    if (c.responsibilitiesSection || lines('out').length) o.responsibilitiesSection = Object.assign({ heading: 'Key Responsibilities & Outcomes' }, c.responsibilitiesSection, { items: lines('out') });
    if (!c.id) Object.assign(o, { courseType: c.courseType, category: 'PROGRAM', trackLabel: o.title.toUpperCase(), domainLabel: o.title });
    $('cp_save').disabled = true;
    (c.id ? put(c.id, o) : call('POST', '', o).then(function (j) { W.rows.push(j.data); }))
      .then(function () { W.ed = null; draw(); changed(); toast('Page saved'); }, function (e) { $('cp_save').disabled = false; bad('', e.message); });
  };
  function hookList() {
    var f = w.cxList; if (typeof f != 'function' || f.__cp) return;
    var g = function () {
      if (!W.rows && !W.err) setTimeout(load, 0);
      return f.apply(this, arguments) + '<div class="card" id="cp_box" style="margin-top:18px">' + html() + '</div>';
    };
    g.__cp = 1; g.__cc = f.__cc; g.__flow = f.__flow; w.cxList = g;
  }

  /* ---------- hooks ---------- */
  var mo = null;
  function extras() { try { pageField(); } catch (e) { /* layout changing */ } }
  function hook() {
    hookSave(); hookList();
    var adb = $('adb') || d.body;
    if (!mo && w.MutationObserver && adb) { mo = new w.MutationObserver(extras); mo.observe(adb, { childList: true, subtree: true }); }
    extras();
  }
  hook();
  w.addEventListener('load', hook);
})(window);
