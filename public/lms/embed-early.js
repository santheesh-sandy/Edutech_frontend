/* InGage EduTech – learning portal inside the Courses page: loaded first (in <head>, see scripts/sync-lms.mjs), before
 * the portal's own scripts, so even their first scroll stays inside the portal. The rest is in embed.js. */
(function (w) {
  'use strict';
  var d = w.document;
  // a password-reset link that came back to this page: the website's /set-password page asks for the new password
  // (main.jsx keeps the sign-in part of the address for it)
  try {
    if (w.self === w.top) {
      if (/[#&]type=recovery(&|$)/.test(w.location.hash)) w.location.replace('/set-password' + w.location.hash);
      return;
    }
  } catch (e) { /* other-origin parent: framed */ }

  // One header from the very first paint: the portal's own bar and footer were only hidden once embed.js ran at the
  // end of this 3 MB page, so both headers showed while it loaded. Mark the page as embedded now and hide them inline
  // (embed.css repeats these rules once it loads).
  d.documentElement.classList.add('emb');
  var hide = d.createElement('style');
  hide.textContent = 'html.emb body>header,html.emb body>footer{display:none!important}';
  (d.head || d.documentElement).appendChild(hide);
  // tell the Courses page the portal can be shown as soon as its HTML is parsed (not after every image and CDN file)
  d.addEventListener('DOMContentLoaded', function () {
    try { w.parent.postMessage({ type: 'lms-ready' }, w.location.origin); } catch (e) { /* no parent */ }
  });
  // Portal pages are #sections (#learn, #courses …). The browser's jump to a #section (also when the same #hash is set
  // again, which fires no hashchange) scrolls the Courses page around the portal as well. A scroll margin on the
  // sections equal to "portal top on the page + portal bar" makes that jump land with the portal right under the site
  // header: the page stays put, or comes back up to the portal if the visitor had scrolled down to the catalog.
  d.documentElement.style.setProperty('scroll-behavior', 'auto', 'important'); // no animation still running afterwards
  var sm = d.createElement('style');
  (d.head || d.documentElement).appendChild(sm);
  function margin() {
    try {
      var f = w.frameElement, P = w.parent, hd = d.querySelector('body > header');
      if (!f) return;
      var top = f.getBoundingClientRect().top + P.scrollY, bar = hd ? hd.offsetHeight : 0;
      sm.textContent = 'section.v{scroll-margin-top:' + Math.round(top + bar) + 'px}';
    } catch (e) { /* other-origin parent */ }
  }
  d.addEventListener('DOMContentLoaded', margin);
  w.addEventListener('load', margin);
  w.addEventListener('resize', margin);
  w.addEventListener('hashchange', margin);
  // first load: the jump to the opening page happens before the margin is known; put the Courses page back
  try {
    var P0 = w.parent, y0 = P0.scrollY, moved = false;
    ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (e) { P0.addEventListener(e, function () { moved = true; }, { passive: true }); });
    var first = function () { if (!moved && P0.scrollY !== y0) P0.scrollTo(P0.scrollX, y0); };
    d.addEventListener('DOMContentLoaded', first);
    w.addEventListener('load', function () { first(); setTimeout(first, 300); });
  } catch (e) { /* other-origin parent */ }

  // scrolling to an element stays inside the portal (the browser would also scroll the Courses page around it)
  var EP = w.Element && w.Element.prototype;
  if (EP && EP.scrollIntoView) EP.scrollIntoView = function (o) {
    var opt = o === false ? { block: 'end' } : (o && typeof o == 'object' ? o : { block: 'start' });
    var r = this.getBoundingClientRect(), b = opt.block || 'start', beh = opt.behavior == 'smooth' ? 'smooth' : 'auto';
    for (var p = this.parentElement; p && p != d.body && p != d.documentElement; p = p.parentElement) {
      var cs = w.getComputedStyle(p);
      if (/(auto|scroll)/.test(cs.overflowY) && p.scrollHeight > p.clientHeight + 1) {
        var pr = p.getBoundingClientRect(), off = r.top - pr.top;
        var y = b == 'center' ? off - (p.clientHeight - r.height) / 2 : b == 'end' ? off - p.clientHeight + r.height : b == 'nearest' ? (off < 0 ? off : r.bottom > pr.bottom ? off - p.clientHeight + r.height : 0) : off;
        if (y) p.scrollBy({ top: y, behavior: beh });
        return;
      }
    }
    var vy = b == 'center' ? r.top - (w.innerHeight - r.height) / 2 : b == 'end' ? r.bottom - w.innerHeight : b == 'nearest' ? (r.top < 0 ? r.top : r.bottom > w.innerHeight ? r.bottom - w.innerHeight : 0) : r.top;
    if (vy) w.scrollBy({ top: vy, behavior: beh });
  };

})(window);
