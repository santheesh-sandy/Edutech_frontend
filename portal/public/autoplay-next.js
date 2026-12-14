/* ingage EduTech – learner videos in My Learning.
 * - When a lesson video ends, the lesson is marked done (as before) and the next lesson's video, also the first video of
 *   the next module, starts by itself. A lesson with more than one video plays them one after another.
 * - The video's "⤢ Full screen" button (protect.js, with the watermark) or a double-click puts the lesson in full
 *   screen and keeps it there from one video to the next, as the learner chose; Esc or "✕ Exit full screen" leaves it.
 *   (Full screen on the video itself would close as soon as the next lesson's video is shown.)
 * - Volume and mute carry over to the next video. Nothing starts by itself behind a popup (module finished, MCQ test).
 */
(function (w, d) {
  'use strict';
  var FS = false, VOL = null, WANT = null; // WANT: { ls, until, t } a lesson whose video should be playing
  function fsEl() { return d.fullscreenElement || d.webkitFullscreenElement || null; }
  function cls(on) { d.documentElement.classList.toggle('lfs', !!on); }
  function enter() {
    var r = d.documentElement, f = r.requestFullscreen || r.webkitRequestFullscreen;
    FS = true; cls(true); active();
    if (f && !fsEl()) { try { var p = f.call(r); if (p && p.catch) p.catch(function () {}); } catch (e) { /* the page still fills the window */ } }
  }
  function leave() {
    FS = false; cls(false);
    if (fsEl()) { var x = d.exitFullscreen || d.webkitExitFullscreen; if (x) { try { var p = x.call(d); if (p && p.catch) p.catch(function () {}); } catch (e) { /* already closed */ } } }
  }
  w.lessonVidFs = function () { if (FS) leave(); else enter(); };
  function onFs() { if (!fsEl() && FS) { FS = false; cls(false); } }
  d.addEventListener('fullscreenchange', onFs);
  d.addEventListener('webkitfullscreenchange', onFs);
  d.addEventListener('keydown', function (e) { if (FS && e.key === 'Escape' && !fsEl()) leave(); });

  function vids() { return [].slice.call(d.querySelectorAll('#lw video.uv')).filter(function (v) { return v.isConnected; }); }
  // the video shown large in full screen: the one playing, else the first one not watched yet (with its watermark box)
  var CUR = null;
  function box(x) { return (x.parentNode && x.parentNode.classList && x.parentNode.classList.contains('ptw')) ? x.parentNode : x; }
  function active(v) {
    var all = vids(); if (v) CUR = v;
    if (!CUR || all.indexOf(CUR) < 0) CUR = all.filter(function (x) { return !x.paused; })[0] || all.filter(function (x) { return x.getAttribute('data-e') != '1'; })[0] || all[0];
    all.forEach(function (x) { box(x).classList.toggle('lv-on', x === CUR); if (box(x) !== x) x.classList.remove('lv-on'); });
  }
  // the video's own "⤢ Full screen" button and double-click: this full screen (it stays on for the next lesson)
  function lessonFsClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    var b = e.type === 'click' ? t.closest('#lw .ptfs') : t.closest('#lw video.uv, #lw .ptw');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var v = b.closest('.ptw') ? b.closest('.ptw').querySelector('video.uv') : (b.matches('video') ? b : null);
    if (v && !FS) active(v);
    w.lessonVidFs();
  }
  d.addEventListener('click', lessonFsClick, true);
  d.addEventListener('dblclick', lessonFsClick, true);
  // a popup the learner must answer (not a small toast, not one already closing)
  function popupOpen() {
    var S = w.Swal; if (!S || !S.isVisible || !S.isVisible()) return false;
    var p = S.getPopup && S.getPopup(), c = d.querySelector('.swal2-container');
    return !!(p && !p.classList.contains('swal2-toast') && !(c && c.classList.contains('swal2-backdrop-hide')));
  }

  function prep(v) {
    if (v.__lv) return; v.__lv = 1;
    try { v.controlsList.add('nofullscreen'); } catch (e) { v.setAttribute('controlslist', (v.getAttribute('controlslist') || '') + ' nofullscreen'); }
    v.addEventListener('play', function () { active(v); });
    v.addEventListener('volumechange', function () { VOL = { v: v.volume, m: v.muted }; });
    if (VOL) { try { v.volume = VOL.v; v.muted = VOL.m; } catch (e) { /* read-only on some phones */ } }
  }
  function scan() { vids().forEach(prep); if (FS) { if (!vids().length) leave(); else active(); } autoplay(); }
  // the portal may draw the lesson again a moment after it opens (progress saved, course list refreshed): the new
  // video element is started too, at the same place, for a few seconds after the previous video ended
  function autoplay() {
    if (!WANT) return;
    if (Date.now() > WANT.until || w.LS !== WANT.ls) { WANT = null; return; }
    if (popupOpen()) { WANT = null; if (FS) leave(); return; }
    var v = vids().filter(function (x) { return x.getAttribute('data-e') != '1'; })[0];
    if (!v) { if (FS && !vids().length) leave(); return; }
    if (v.__auto || !v.paused) return;
    v.__auto = 1; active(v);
    if (WANT.t > 1) { try { v.currentTime = WANT.t; } catch (e) { /* set when it can */ } }
    v.addEventListener('timeupdate', function () { if (WANT && v.isConnected) WANT.t = v.currentTime; });
    v.addEventListener('pause', function () { if (v.isConnected && WANT && !v.ended) WANT = null; }); // the learner paused it
    try { var p = v.play(); if (p && p.catch) p.catch(function () { /* the browser wants a click first: the video waits with its play button */ }); } catch (e) { /* old browser */ }
  }
  new w.MutationObserver(function () { scan(); }).observe(d.body, { childList: true, subtree: true });

  // a video ended → (the portal marks the lesson and shows the next one) → start the next video
  // the lesson after this one in the course (also the first lesson of the next module)
  function nextLesson(id) {
    if (!w.mods || !w.cf) return null;
    var ids = []; w.mods(w.cf(w.LC)).forEach(function (m) { (m.ls || []).forEach(function (l) { ids.push(l.id); }); });
    var i = ids.indexOf(id); return i > -1 && i < ids.length - 1 ? ids[i + 1] : null;
  }
  // a video ended → the portal marks the lesson and shows the next one → that one's video starts
  var ended = w.vidEnded;
  if (ended) {
    w.vidEnded = function (el, id) {
      var before = w.LS, r = ended.apply(this, arguments);
      var all = vids(), allDone = all.length && all.every(function (x) { return x.getAttribute('data-e') == '1'; });
      // a lesson watched again (already done): the portal stays on it, so go on to the next lesson as the first time
      if (w.LS === before && allDone && all.indexOf(el) > -1) {
        var nx = nextLesson(id);
        if (nx) { w.LS = nx; w.renderLearn(); if (w.lessonView) w.lessonView(); }
      }
      WANT = { ls: w.LS, until: Date.now() + 8000, t: 0 }; setTimeout(autoplay, 80); return r;
    };
  }


  var st = d.createElement('style');
  st.textContent = 'html.lfs,html.lfs body{overflow:hidden}' +
    'html.lfs #lw .lv-on{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;max-width:none!important;max-height:none!important;margin:0!important;border-radius:0!important;background:#000;z-index:2147483000;display:flex;align-items:center;justify-content:center}' +
    'html.lfs #lw .lv-on video,html.lfs #lw video.lv-on{width:100%!important;height:100%!important;max-height:100vh!important;margin:0!important;border-radius:0!important;object-fit:contain}' +
    'html.lfs #lw .lv-on .ptfs{top:14px;right:170px}' +
    'html.lfs .lvx{display:block}.lvx{display:none;position:fixed;top:14px;right:14px;z-index:2147483001;background:rgba(0,0,0,.6);color:#fff;border:1px solid rgba(255,255,255,.4);border-radius:999px;padding:8px 14px;font:600 13px/1 system-ui,sans-serif;cursor:pointer}';
  d.head.appendChild(st);
  var x = d.createElement('button'); x.type = 'button'; x.className = 'lvx'; x.textContent = '✕ Exit full screen'; x.onclick = leave;
  d.body.appendChild(x);
  scan();
})(window, document);
