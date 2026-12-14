/* ingage EduTech – admin uploads of course videos and slides, served only inside the site.
 * - Admin → Courses → Edit: "⬆ Upload video" / "⬆ Upload" next to a lesson link or a module explanation video.
 *   The file goes to the PRIVATE server file storage bucket "course-media" under c<course id>/…, and the lesson link
 *   becomes "sbm:c<course id>/<file>". Only staff can upload.
 * - In My Learning, an "sbm:" link is turned into a signed link that works for one hour, and only for staff and
 *   learners enrolled in that course. Copying the link elsewhere stops working when it expires.
 * - With the InGage backend and Amazon S3 set up (normal case), the file goes to S3 instead, by course and module:
 *   "<course folder>/Module 03/videos/<date>-<file>" (documents under …/documents/, course materials under
 *   "<course folder>/materials/"), every upload is a record in MongoDB "courseFileUploads", and the lesson link becomes
 *   the S3 address. Learners only get short-lived /api/media links, and only when enrolled.
 * - Without the backend (demo mode) uploads are not possible; paste a link (YouTube, Vimeo, Drive, .mp4, .pptx) instead.
 */
(function (w) {
  'use strict';
  var BUCKET = 'course-media', TTL = 3600, CACHE = {};
  var MIME = { mp4: 'video/mp4', m4v: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', ogg: 'video/ogg', ogv: 'video/ogg',
    pdf: 'application/pdf', ppt: 'application/vnd.ms-powerpoint', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' };
  function maxMB() { return (w.CFG && +w.CFG.maxUploadMB) || 50; }
  function sbReady() { return !!(w.sbOn && w.sbOn() && w.sbGet); }
  function staff() { return sbReady() && !!(w.CLOUD && w.CLOUD.staff); }
  function ext(n) { var m = /\.([a-z0-9]+)$/i.exec(String(n || '')); return m ? m[1].toLowerCase() : ''; }
  function safe(n) { return String(n).toLowerCase().replace(/[^a-z0-9.]+/g, '-').replace(/^-+|-+$/g, '').slice(-80) || 'file'; }
  function mb(n) { return (n / 1048576).toFixed(n < 10485760 ? 1 : 0); }
  w.sbmKey = function (u) { var m = /^sbm:(.+)$/.exec(String(u || '').trim()); return m ? m[1] : null; };

  function failMsg(m) {
    m = String(m || '');
    if (/bucket not found/i.test(m)) return 'File storage is not set up yet. Check that the InGage backend is running, then try again.';
    if (/exceed|too large|payload|413|maximum allowed size/i.test(m)) return 'The file is larger than the storage limit (' + maxMB() + ' MB). Compress it or paste a link instead.';
    if (/mime|content type|not supported/i.test(m)) return 'This file type is not allowed. Upload .mp4, .webm or .mov videos, or .pptx / .pdf / .docx / .xlsx files.';
    if (/row-level|policy|unauthori|403|jwt/i.test(m)) return 'Only staff accounts can upload. Log in to Admin with your staff email.';
    return 'Upload failed: ' + m;
  }

  /* ---------- admin: upload to Amazon S3, by course and module ---------- */
  // "cur.2.ls.0.url" → module 3, lesson 1 · "cur.2.ev" → module 3's explanation video · "mv.2" (course 1) → module 3 · "mat.0.url" → materials
  function placeOf(path) {
    var m = /^cur\.(\d+)\.ls\.(\d+)\./.exec(path); if (m) return { part: 'lesson', moduleNumber: +m[1] + 1, lessonNumber: +m[2] + 1 };
    m = /^cur\.(\d+)\.ev$/.exec(path); if (m) return { part: 'module-video', moduleNumber: +m[1] + 1 };
    m = /^mv\.(\d+)$/.exec(path); if (m) return { part: 'module-video', moduleNumber: +m[1] + 1 };
    if (/^mat\./.test(path)) return { part: 'material' };
    return null;
  }
  function progress(f, p, how) {
    var b = w.document.getElementById('cxupbar'), t = w.document.getElementById('cxuppc');
    if (b) b.style.width = Math.round(p * 100) + '%';
    if (t) t.textContent = Math.round(p * 100) + '% of ' + mb(f.size) + ' MB' + (how ? ' · ' + how : '');
  }
  function toS3(f, path, x, done, fallback) { w.sbGet(function (c) { toS3With(c, f, path, x, done, fallback); }); }
  function toS3With(c, f, path, x, done, fallback) {
    var place = placeOf(path);
    if (!c || !c.media || !place || !w.CED) { fallback(); return; }
    var b = { courseNumber: w.CED.i, courseTitle: w.CED.t || '', fileName: f.name, size: f.size, part: place.part, moduleNumber: place.moduleNumber, lessonNumber: place.lessonNumber };
    var where = place.part == 'material' ? 'course materials' : 'Module ' + place.moduleNumber + (place.lessonNumber ? ', lesson ' + place.lessonNumber : ' explanation video');
    w.sw({ title: 'Uploading to Amazon S3…', html: '<b>' + w.esc(f.name) + '</b> → ' + w.esc(where) + '<div style="height:10px;background:var(--sf2,#eee);border-radius:6px;margin:14px 0 6px;overflow:hidden"><div id="cxupbar" style="height:100%;width:0;background:var(--brand,#0b2a5b);transition:width .3s"></div></div><span class="meta" id="cxuppc">0% of ' + mb(f.size) + ' MB</span><br><span class="meta">Keep this tab open until it finishes.</span>',
      allowOutsideClick: false, allowEscapeKey: false, showConfirmButton: false });
    c.media.start(b).then(function (r) {
      if (r.error) { if (r.error.code == 's3_off') fallback(); else done(r.error.message); return; }
      var up = r.data, end = function () {
        c.media.finish(up.id).then(function (q) { if (q.error) done(q.error.message); else done(null, q.data.fileUrl); });
      };
      // straight to S3 first; if the bucket does not let this site send files (CORS), through this server instead
      c.media.direct(up.uploadUrl, f, up.contentType, function (p) { progress(f, p); }).then(function (d) {
        if (d.ok) { end(); return; }
        progress(f, 0, 'sending through the InGage server');
        c.media.put(up.id, f, function (p) { progress(f, p, 'through the InGage server'); }).then(function (s) { if (s.ok) end(); else done((s.error && s.error.message) || 'network error'); });
      });
    });
  }

  /* ---------- admin: upload a file for a lesson / module ---------- */
  w.cxUp = function (inp, path) {
    var f = inp.files && inp.files[0]; inp.value = ''; if (!f) return;
    var x = ext(f.name), video = /^video\//.test(f.type) || /^(mp4|m4v|webm|mov|ogg|ogv)$/.test(x), deck = /^(pptx?|pdf|docx?|xlsx?)$/.test(x);
    var wantV = /\.ev$|^mv\./.test(path) || (inp.accept || '').indexOf('video') > -1 && (inp.accept || '').indexOf('pdf') < 0;
    if (wantV ? !video : !(video || deck)) { w.sw({ icon: 'warning', title: 'Choose a ' + (wantV ? 'video file' : 'video, slides or document file'), text: wantV ? 'Use .mp4 (best), .webm or .mov.' : 'Use .mp4 / .webm / .mov videos, or .pptx / .pdf / .docx / .xlsx files.', confirmButtonText: 'OK' }); return; }
    var viaS3 = sbReady() && !!placeOf(path);
    if (f.size > (viaS3 ? 4096 : maxMB()) * 1048576) { w.sw({ icon: 'warning', title: 'File too large (' + mb(f.size) + ' MB)', html: 'The upload limit is <b>' + (viaS3 ? 4096 : maxMB()) + ' MB</b>. Compress the video (for example HandBrake, 720p), or upload it to YouTube as <b>Unlisted</b> / to S3 and paste the link.', confirmButtonText: 'OK' }); return; }
    if (!staff()) { w.sw({ icon: 'info', title: 'Staff sign-in needed to upload', html: sbReady() ? 'You are using the local admin login. Log out and log in to Admin with your <b>staff email</b> to upload files.<br>You can paste a video link instead.' : 'Uploading needs the backend (live site) and a staff account. Paste a video or slides link instead.', confirmButtonText: 'OK' }); return; }
    var ci = (w.CED && w.CED.i) || 0, key = 'c' + ci + '/' + Date.now().toString(36) + '-' + safe(f.name);
    var done = function (err, link) {
      if (w.Swal && w.Swal.close) w.Swal.close();
      if (err) { w.sw({ icon: 'error', title: 'Upload failed', text: failMsg(err), confirmButtonText: 'OK' }); return; }
      if (w.CED) w.cxSet(path, link || 'sbm:' + key);
      if (w.adRender) w.adRender();
      w.sw({ icon: 'success', title: 'Uploaded ✓', html: '<b>' + w.esc(f.name) + '</b> is ' + (link ? 'in Amazon S3 and ' : '') + 'attached.<br>Click <b>Save course</b> to publish it to learners.', confirmButtonText: 'OK' });
    };
    // the old file storage (inside the server, up to maxMB() MB): only when S3 is not set up on the server
    var old = function () {
      if (f.size > maxMB() * 1048576) { done('too large'); return; }
      w.sw({ title: 'Uploading…', html: '<b>' + w.esc(f.name) + '</b> · ' + mb(f.size) + ' MB<br>Keep this tab open until it finishes.', allowOutsideClick: false, allowEscapeKey: false, showConfirmButton: false,
        didOpen: function () { if (w.Swal && w.Swal.showLoading) w.Swal.showLoading(); } });
      w.sbGet(function (c) {
        c.storage.from(BUCKET).upload(key, f, { contentType: MIME[x] || f.type || 'application/octet-stream', upsert: false, cacheControl: '3600' })
          .then(function (r) { done(r && r.error ? r.error.message || 'error' : null); }, function (e) { done((e && e.message) || 'network error'); });
      });
    };
    if (viaS3) toS3(f, path, x, done, old); else old();
  };

  /* ---------- learner: private files play through short-lived signed links ---------- */
  function signed(key, cb) {
    var h = CACHE[key]; if (h && h.exp > Date.now()) { cb(h.url); return; }
    if (!sbReady()) { cb(null, 'off'); return; }
    w.sbGet(function (c) {
      c.storage.from(BUCKET).createSignedUrl(key, TTL).then(function (r) {
        var u = r && r.data && (r.data.signedUrl || r.data.signedURL);
        if (!u) { cb(null, (r && r.error && r.error.message) || 'denied'); return; }
        CACHE[key] = { url: u, exp: Date.now() + (TTL - 300) * 1000 }; cb(u);
      }, function (e) { cb(null, (e && e.message) || 'network'); });
    });
  }
  function resolveAll() {
    var els = w.document.querySelectorAll('[data-sbm]');
    Array.prototype.forEach.call(els, function (el) {
      if (el.getAttribute('data-busy')) return; el.setAttribute('data-busy', '1');
      var key = el.getAttribute('data-sbm'), id = el.getAttribute('data-lid');
      signed(key, function (u, err) {
        if (!el.isConnected) return;
        if (!u) { el.outerHTML = '<div class="vm"><b>🔒 This file opens only for enrolled learners</b><br>' + (err == 'off' ? 'It is stored on the live site.' : 'Please log in again. If it still does not open, ask the admin.') + '</div>'; return; }
        var l = PEND[id]; if (!l) return;
        // a signed link keeps the file name (…/c5/abc-intro.mp4?token=…), so the player picks the right viewer
        el.outerHTML = _player(Object.assign({}, l, { cx: Object.assign({}, l.cx, { url: u }) }));
      });
    });
  }
  var PEND = {}, _player = w.cxPlayer;
  if (_player) {
    w.cxPlayer = function (l) {
      var key = l && l.cx && w.sbmKey(l.cx.url);
      if (!key || l.cx.ty == 'read') return _player.apply(this, arguments);
      PEND[l.id] = l; setTimeout(resolveAll, 0);
      return '<div class="vm" data-sbm="' + w.esc(key) + '" data-lid="' + w.esc(l.id) + '">⏳ Loading ' + (l.cx.ty == 'video' ? 'video' : 'slides') + '…</div>';
    };
  }
  w.sbmResolve = resolveAll;
})(window);
