/* ingage EduTech – view-only protection for course videos and slides (My Learning).
 * A website cannot fully stop screenshots or screen recording (the operating system and other apps can always
 * capture the screen). This file makes copying hard and traceable:
 * - every video and slide viewer carries a moving watermark with the learner's email and the date;
 * - videos: no download button, no picture-in-picture, no casting; full screen keeps the watermark;
 * - right-click, drag and text selection are off on the media, and printing the page prints nothing;
 * - Save / Print / View source / developer-tool shortcuts are blocked on the learning page;
 * - PrintScreen clears the clipboard, and media is blurred and paused while the window is in the background
 *   (switching to a screen-capture tool, another app or tab).
 */
(function (w) {
  'use strict';
  var d = w.document, MEDIA = '#lw .pv, #lw .uv, #lw video';
  var css = '.ptw{position:relative}' +
    '.ptw video{display:block;width:100%}' +
    '#lw .pv,#lw .ptw,#lw video{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}' +
    '.wm{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:5;border-radius:inherit}' +
    '.wm span{position:absolute;white-space:nowrap;font:600 13px/1.2 Inter,system-ui,sans-serif;color:rgba(255,255,255,.34);text-shadow:0 0 2px rgba(0,0,0,.45);transform:rotate(-18deg);transition:left 1.2s ease,top 1.2s ease}' +
    '.ptfs{position:absolute;right:10px;top:10px;z-index:6;background:rgba(10,18,36,.72);color:#fff;border:0;border-radius:8px;padding:6px 10px;font:600 12px Inter,sans-serif;cursor:pointer;opacity:.85}' +
    '.ptfs:hover{opacity:1}.ptw:fullscreen{background:#000;display:flex;align-items:center}.ptw:fullscreen video{max-height:100vh}' +
    'body.pt-hide #lw .pv,body.pt-hide #lw .ptw{filter:blur(22px) brightness(.6);transition:filter .1s}' +
    '@media print{body{display:none!important}html:after{content:"Printing course materials is not allowed.";display:block;padding:40px;font:16px sans-serif}}';
  try { var st = d.createElement('style'); st.textContent = css; d.head.appendChild(st); } catch (e) { /* no head */ }

  function learning() { return /^#learn/.test(w.location.hash || '') && !!(w.US && w.US.email); }
  function who() { return (w.US && w.US.email ? w.US.email : '') + ' · ' + new Date().toLocaleDateString('en-IN'); }

  /* ---------- watermark ---------- */
  function wm(host) {
    if (!host || host.querySelector(':scope > .wm')) return;
    var m = d.createElement('div'); m.className = 'wm'; m.setAttribute('aria-hidden', 'true');
    for (var k = 0; k < 3; k++) { var s = d.createElement('span'); s.textContent = who(); m.appendChild(s); }
    host.appendChild(m); place(m);
  }
  function place(m) {
    Array.prototype.forEach.call(m.children, function (s, k) {
      s.style.left = (5 + Math.random() * 55) + '%';
      s.style.top = (8 + k * 30 + Math.random() * 18) + '%';
    });
  }
  setInterval(function () { Array.prototype.forEach.call(d.querySelectorAll('.wm'), place); }, 20000);

  /* ---------- decorate new videos / slide viewers ---------- */
  function fsWrap(b) {
    var p = b.parentNode, f = p && (p.requestFullscreen || p.webkitRequestFullscreen);
    if (d.fullscreenElement || d.webkitFullscreenElement) { (d.exitFullscreen || d.webkitExitFullscreen).call(d); return; }
    if (f) f.call(p);
  }
  function decorate() {
    if (!(w.US && w.US.email)) return;
    Array.prototype.forEach.call(d.querySelectorAll('#lw video'), function (v) {
      if (v.dataset.pt) return; v.dataset.pt = '1';
      v.setAttribute('controlslist', 'nodownload noplaybackrate noremoteplayback nofullscreen');
      v.setAttribute('disablepictureinpicture', ''); v.disablePictureInPicture = true;
      v.setAttribute('disableremoteplayback', ''); v.disableRemotePlayback = true;
      v.oncontextmenu = function () { return false; };
      var p = v.parentNode;
      if (!p.classList.contains('ptw')) { var wr = d.createElement('div'); wr.className = 'ptw'; p.insertBefore(wr, v); wr.appendChild(v); p = wr; }
      // full screen through the wrapper, so the watermark stays on top
      var b = d.createElement('button'); b.type = 'button'; b.className = 'ptfs'; b.textContent = '⤢ Full screen'; b.setAttribute('aria-label', 'Full screen');
      b.onclick = function () { fsWrap(b); }; p.appendChild(b);
      v.addEventListener('dblclick', function (e) { e.preventDefault(); fsWrap(b); });
      wm(p);
    });
    Array.prototype.forEach.call(d.querySelectorAll('#lw .pv'), function (pv) { if (getComputedStyle(pv).position == 'static') pv.style.position = 'relative'; wm(pv); });
  }
  w.ptDecorate = decorate;
  if (w.MutationObserver) {
    var T = null;
    new MutationObserver(function () { clearTimeout(T); T = setTimeout(decorate, 30); }).observe(d.documentElement, { childList: true, subtree: true });
  }

  /* ---------- right-click / drag / copy on media ---------- */
  function onMedia(t) { return !!(t && t.closest && t.closest(MEDIA + ', #lw .ptw')); }
  d.addEventListener('contextmenu', function (e) { if (onMedia(e.target)) e.preventDefault(); }, true);
  d.addEventListener('dragstart', function (e) { if (onMedia(e.target)) e.preventDefault(); }, true);
  d.addEventListener('copy', function (e) { if (learning() && onMedia(e.target)) e.preventDefault(); }, true);

  /* ---------- keyboard: save / print / source / devtools / PrintScreen ---------- */
  function note(t) { if (w.sw) w.sw({ toast: true, position: 'top', icon: 'info', title: t, timer: 2200, showConfirmButton: false }); }
  function hideFor(ms) { d.body.classList.add('pt-hide'); setTimeout(function () { if (d.hasFocus && d.hasFocus() && !d.hidden) d.body.classList.remove('pt-hide'); }, ms); }
  d.addEventListener('keydown', function (e) {
    if (!learning()) return;
    var k = String(e.key || '').toLowerCase(), mod = e.ctrlKey || e.metaKey;
    if (k == 'printscreen') { hideFor(1500); return; }
    var bad = k == 'f12' || (mod && (k == 's' || k == 'p' || k == 'u')) || (mod && e.shiftKey && (k == 'i' || k == 'j' || k == 'c' || k == 's')) || (e.metaKey && e.altKey && (k == 'i' || k == 'j'));
    if (bad) { e.preventDefault(); e.stopPropagation(); note('Course materials are view-only.'); }
  }, true);
  d.addEventListener('keyup', function (e) {
    if (!learning() || String(e.key || '').toLowerCase() != 'printscreen') return;
    try { if (w.navigator.clipboard && w.navigator.clipboard.writeText) w.navigator.clipboard.writeText('Screenshots of ingage course materials are not allowed.'); } catch (x) { /* blocked */ }
    note('Screenshots of course materials are not allowed.');
  }, true);

  /* ---------- blur + pause while the window is in the background ---------- */
  function pauseAll() { Array.prototype.forEach.call(d.querySelectorAll('#lw video'), function (v) { try { if (!v.paused) v.pause(); } catch (x) { /* ignore */ } }); }
  function away() {
    if (!learning()) return;
    // clicking into a slide viewer (an iframe inside the lesson) also moves focus away from the page: that is fine
    var a = d.activeElement; if (!d.hidden && a && a.tagName == 'IFRAME' && a.closest && a.closest('#lw')) return;
    d.body.classList.add('pt-hide'); pauseAll();
  }
  function back() { if (!d.hidden) d.body.classList.remove('pt-hide'); }
  w.addEventListener('blur', function () { setTimeout(away, 0); });
  w.addEventListener('focus', back);
  d.addEventListener('visibilitychange', function () { if (d.hidden) away(); else back(); });
})(window);
