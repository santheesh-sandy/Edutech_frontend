/* ingage EduTech – Admin → 📦 Packages (staff only): every yearly package with its price, credit, number of courses and text,
 * how many were sold, and a switch that shows it to learners or hides it. Saved on the server (GET /api/admin/packages,
 * PATCH /api/admin/packages/:code → MongoDB subscriptionPackages); learners see the change the next time they open Packages.
 * A learner who already bought a package keeps it as bought, also when it is changed or hidden here.
 */
(function (w) {
  'use strict';
  var d = w.document, $ = function (i) { return d.getElementById(i); };
  var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var inr = function (n) { return '₹' + (+n || 0).toLocaleString('en-IN'); };
  var A = { list: null, err: '', edit: '', msg: '', busy: false };
  var FEATURES = ['Courses', 'Use cases', 'Projects', 'Hackathons', 'Practical labs', 'Assessment', 'Certification', 'Internship screening', 'Placement preparation', 'Employer connect'];

  function client(cb) {
    if (!(w.sbOn && w.sbOn())) return cb(null);
    w.sbGet(function (c) { cb(c && c.admin && c.savePackage ? c : null); });
  }
  function load() {
    client(function (c) {
      if (!c) { A.err = 'This needs the InGage backend.'; return draw(); }
      c.admin('packages').then(function (r) {
        A.err = r.error ? (r.status == 404 ? 'The server has not been updated with package editing yet.' : r.error.message || 'Could not load the packages.') : '';
        if (!r.error) A.list = (r.data && r.data.packages) || [];
        draw();
      }, function () { A.err = 'Could not reach the server. Please try again.'; draw(); });
    });
  }
  function toast(t) { if (w.sw) w.sw({ toast: true, position: 'top-end', icon: 'success', title: t, timer: 2200, showConfirmButton: false }); }
  // body → the server; the list then shows what the server saved
  function save(code, body, done) {
    if (A.busy) return; A.busy = true;
    client(function (c) {
      var end = function (e, p) { A.busy = false; if (!e) A.list = A.list.map(function (x) { return x.packageCode == p.packageCode ? p : x; }); done(e); };
      if (!c) return end('This needs the InGage backend.');
      c.savePackage(code, body).then(function (r) { if (r.error || !r.data || !r.data.package) end((r.error && r.error.message) || 'Could not save. Please try again.'); else end(null, r.data.package); },
        function () { end('Could not reach the server. Please try again.'); });
    });
  }
  var of = function (code) { return (A.list || []).filter(function (p) { return p.packageCode == code; })[0]; };
  var courses = function (p) { return p.courseLimit == null ? 'All courses' : p.courseLimit + ' course' + (p.courseLimit == 1 ? '' : 's'); };

  function css() {
    if ($('apkcss')) return; var s = d.createElement('style'); s.id = 'apkcss';
    s.textContent = '.apk{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:18px;margin-top:18px}.apkc{display:flex;flex-direction:column;background:#fff;border:1px solid #e3e8ef;border-top:5px solid var(--pc,#0b3272);border-radius:16px;padding:18px}' +
      '.apkc.off{background:#f7f8fa}.apkc.off .apkb{opacity:.6}.apkt{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}.apkt h3{margin:0;font-size:19px;color:#0f1f3d}.apkt small{color:#5b6779}' +
      '.apks{font-size:12px;font-weight:700;padding:4px 10px;border-radius:99px;background:#e6f4d7;color:#3f6d10;white-space:nowrap}.apks.off{background:#e8ebf0;color:#4b5768}.apkp{font-size:28px;font-weight:800;color:#0b3272;margin:10px 0 12px}.apkp small{font-size:13px;font-weight:600;color:#5b6779}' +
      '.apkb dl{display:grid;grid-template-columns:1fr auto;gap:8px 12px;margin:0 0 16px;font-size:14px}.apkb dt{color:#5b6779}.apkb dd{margin:0;font-weight:700;color:#0f1f3d;text-align:right}.apka{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:auto;padding-top:14px;border-top:1px solid #eef2f7}' +
      '.apkw{display:inline-flex;align-items:center;gap:9px;border:0;background:none;padding:6px 0;font:600 14px Inter,sans-serif;color:#0f1f3d;cursor:pointer}.apkw i{position:relative;width:42px;height:24px;border-radius:99px;background:#b9c2cf;transition:background .2s}.apkw i:after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:transform .2s}' +
      '.apkw[aria-checked=true] i{background:#5e9620}.apkw[aria-checked=true] i:after{transform:translateX(18px)}.apkw:focus-visible{outline:2px solid #0b3272;outline-offset:3px;border-radius:8px}' +
      '.apkf{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px 18px;margin:16px 0}.apkf label,.apkl label{display:block;font-weight:600;font-size:13.5px;margin:0 0 5px}.apkf input,.apkl input{width:100%;box-sizing:border-box;margin:0}.apkf input[type=color]{height:44px;padding:4px}.apkf .wide{grid-column:1/-1}.apkf .ck{display:flex;align-items:center;gap:8px;margin-top:8px;font-weight:500}.apkf .ck input{width:auto}' +
      '.apkl{display:grid;gap:10px;margin:8px 0 18px}.apkl div{display:grid;grid-template-columns:190px 1fr;align-items:center;gap:12px}.apkl label{margin:0}.apkm{color:#b3261e;font-weight:600;margin:0 0 12px}@media(max-width:640px){.apkl div{grid-template-columns:1fr;gap:4px}}';
    d.head.appendChild(s);
  }
  function card(p) {
    var on = p.isActive, c = esc(p.packageCode);
    return '<div class="apkc' + (on ? '' : ' off') + '" style="--pc:' + esc(p.color || '#0b3272') + '"><div class="apkb"><div class="apkt"><div><h3>' + esc(p.name) + '</h3><small>' + esc(p.stage || 'No stage name') + '</small></div><span class="apks' + (on ? '' : ' off') + '">' + (on ? 'Visible' : 'Hidden') + '</span></div>' +
      '<div class="apkp">' + inr(p.price) + ' <small>a year</small></div><dl><dt>Opens</dt><dd>' + courses(p) + '</dd><dt>Credit for the next upgrade</dt><dd>' + (p.skillCredit ? inr(p.skillCredit) : '—') + '</dd><dt>Sold</dt><dd>' + p.sold + '</dd><dt>Running now</dt><dd>' + p.active + '</dd></dl></div>' +
      '<div class="apka"><button type="button" class="apkw" role="switch" aria-checked="' + on + '" aria-label="Show ' + esc(p.name) + ' to learners" onclick="adPkgShow(\'' + c + '\')"><i></i>Show to learners</button><button type="button" class="btn o hbsm" onclick="adPkgEdit(\'' + c + '\')">Edit</button></div></div>';
  }
  function form(p) {
    var inp = function (id, l, v, more, wide) { return '<div' + (wide ? ' class="wide"' : '') + '><label for="' + id + '">' + l + '</label><input id="' + id + '" value="' + esc(v) + '" ' + (more || '') + '></div>'; };
    var all = p.courseLimit == null, got = p.features || [], names = got.map(function (f) { return f[0]; });
    A.names = names.concat(FEATURES.filter(function (n) { return names.indexOf(n) < 0; }));
    return '<div class="card"><button type="button" class="btn o hbsm" onclick="adPkgEdit(\'\')">← Back to packages</button><h3 style="margin:12px 0 2px">Edit ' + esc(p.name) + '</h3><p class="meta" style="margin:0">Learners who already bought this package keep it as they bought it.</p>' +
      '<div class="apkf">' + inp('apk_name', 'Name', p.name, 'maxlength="40"') + inp('apk_stage', 'Stage name', p.stage || '', 'maxlength="60" placeholder="e.g. Practise"') + inp('apk_price', 'Price a year (₹, GST included)', p.price, 'type="number" min="1" step="1" inputmode="numeric"') +
      inp('apk_credit', 'Upgrade credit (₹)', p.skillCredit || 0, 'type="number" min="0" step="1" inputmode="numeric"') +
      '<div><label for="apk_limit">Courses it opens</label><input id="apk_limit" type="number" min="1" step="1" inputmode="numeric" value="' + (all ? '' : p.courseLimit) + '"' + (all ? ' disabled' : '') + '><label class="ck"><input id="apk_all" type="checkbox"' + (all ? ' checked' : '') + ' onchange="document.getElementById(\'apk_limit\').disabled=this.checked"> All courses</label></div>' +
      inp('apk_color', 'Colour', /^#[0-9a-f]{6}$/i.test(p.color || '') ? p.color : '#0b3272', 'type="color"') + inp('apk_note', 'Note under the features', p.note || '', 'maxlength="300"', 1) + '</div>' +
      '<b>What it includes</b><p class="meta" style="margin:4px 0 12px">Leave a line empty to show it as “Not included”.</p><div class="apkl">' + A.names.map(function (n, i) { var f = got[names.indexOf(n)]; return '<div><label for="apk_f' + i + '">' + esc(n) + '</label><input id="apk_f' + i + '" maxlength="120" value="' + esc((f && f[1]) || '') + '" placeholder="Not included"></div>'; }).join('') + '</div>' +
      '<p class="apkm" id="apk_msg" role="alert">' + esc(A.msg) + '</p><button type="button" class="btn" id="apk_save" onclick="adPkgSave()">Save package</button> <button type="button" class="btn o" onclick="adPkgEdit(\'\')">Cancel</button></div>';
  }
  function html() {
    if (A.err && !A.list) return '<div class="card"><b>Packages</b><p class="meta">' + esc(A.err) + '</p><button type="button" class="btn o" onclick="adPkgLoad()">Try again</button></div>';
    if (!A.list) return '<div class="card"><p class="meta" style="margin:0">Loading packages…</p></div>';
    if (A.edit && of(A.edit)) return form(of(A.edit));
    return '<div class="card"><h3 style="margin:0">Packages</h3><p class="meta" style="margin:4px 0 0">Change a price or what a package includes, or hide it from learners. A hidden package is not shown or sold; learners who bought it keep it.</p>' +
      '<div class="apk">' + A.list.map(card).join('') + '</div></div>';
  }
  function draw() { var b = $('apk'); if (b) b.innerHTML = html(); }
  w.adPkgs = function () { css(); if (!A.edit) setTimeout(load, 0); return '<div id="apk">' + html() + '</div>'; };
  w.adPkgLoad = function () { A.err = ''; draw(); load(); };
  w.adPkgEdit = function (code) { A.edit = code; A.msg = ''; draw(); w.scrollTo(0, 0); };
  w.adPkgShow = function (code) {
    var p = of(code); if (!p) return;
    var go = function () { save(code, { isActive: !p.isActive }, function (e) { draw(); if (e) { if (w.sw) w.sw({ icon: 'warning', title: 'Not changed', text: e, confirmButtonText: 'OK' }); } else toast(p.name + (p.isActive ? ' is hidden from learners' : ' is visible to learners')); }); };
    if (!p.isActive || !w.sw) return go();
    w.sw({ icon: 'question', title: 'Hide ' + p.name + '?', text: 'Learners can no longer see or buy it. ' + (p.active ? p.active + ' running now will continue.' : 'You can show it again any time.'), showCancelButton: true, confirmButtonText: 'Hide', cancelButtonText: 'Cancel' }).then(function (r) { if (r && r.isConfirmed) go(); });
  };
  w.adPkgSave = function () {
    var p = of(A.edit); if (!p || A.busy) return;
    var v = function (i) { return $(i).value.trim(); }, n = function (i) { return v(i) === '' ? null : Number(v(i)); }, all = $('apk_all').checked;
    var say = function (m) { A.msg = m; $('apk_msg').textContent = m; };
    if (!v('apk_name')) return say('Type the package name.');
    if (!(n('apk_price') >= 1)) return say('Type the price.');
    if (!all && !(n('apk_limit') >= 1)) return say('Type how many courses it opens, or tick All courses.');
    say(''); $('apk_save').disabled = true; $('apk_save').textContent = 'Saving…';
    save(p.packageCode, { name: v('apk_name'), stage: v('apk_stage'), price: n('apk_price'), skillCredit: n('apk_credit') || 0, courseLimit: all ? null : n('apk_limit'), color: v('apk_color'), note: v('apk_note'),
      features: A.names.map(function (x, i) { return [x, v('apk_f' + i)]; }) }, function (e) {
      if (e) { say(e); $('apk_save').disabled = false; $('apk_save').textContent = 'Save package'; return; }
      w.adPkgEdit(''); toast(v2(p.packageCode) + ' saved');
    });
  };
  function v2(code) { var p = of(code); return p ? p.name : 'Package'; }
})(window);
