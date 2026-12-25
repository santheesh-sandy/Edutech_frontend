/* "Under maintenance" screen for the website and the learning portal.
   Shown when the InGage server (backend) is not running:
   - on page open: /health does not answer (or answers 502/503/504)
   - later: an API call answers 503 server_down (nginx / Vite when the backend is stopped) or 502/504, or cannot connect
   The screen checks /health again every 20 s and reloads the page as soon as the server is back.
   window.ingageMaintenance.show(message) shows it from other scripts; .check() = "is the site back?" (a promise). */
(function (w, d) {
  if (w.ingageMaintenance) return;
  var API = /^\/(api|rest\/v1|auth\/v1|storage\/v1)(\/|$)/, EVERY = 20, shown = false, timer = 0, left = 0;

  function sameSiteApi(url) {
    try { var u = new URL(url, w.location.href); return u.origin === w.location.origin && API.test(u.pathname); } catch (e) { return false; }
  }
  function serverUp() {
    return w.fetch('/health', { cache: 'no-store', credentials: 'omit' }).then(function (r) { return r.ok; }, function () { return false; });
  }
  // One slow or failed request (a 502/504 from one API call, a network blip while the page opens) is not "the server is
  // down": /health must fail twice, 3 s apart, before the screen shows. (It showed by mistake on one slow call before.)
  var checking = null;
  function confirmDown(msg) {
    if (shown || checking) return;
    checking = serverUp().then(function (up) {
      if (up) return true;
      return new Promise(function (ok) { setTimeout(ok, 3000); }).then(serverUp);
    }).then(function (up) { checking = null; if (!up) show(msg); }, function () { checking = null; });
  }
  function css() {
    if (d.getElementById('ig-mnt-css')) return;
    var s = d.createElement('style'); s.id = 'ig-mnt-css';
    s.textContent = [
      '#ig-mnt{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:24px;overflow:auto;',
      'background:linear-gradient(135deg,#0b1736,#0b3272 50%,#0f5e63);background-size:220% 220%;animation:igbg 14s ease-in-out infinite alternate;',
      'color:#fff;font-family:Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}',
      '@keyframes igbg{to{background-position:100% 100%}}',
      '#ig-mnt *{box-sizing:border-box;text-shadow:none}',
      '#ig-mnt .bl{position:fixed;border-radius:50%;filter:blur(60px);opacity:.35;pointer-events:none;animation:igfl 12s ease-in-out infinite alternate}',
      '#ig-mnt .bl.a{width:340px;height:340px;background:#8cc63f;top:-120px;right:-80px}',
      '#ig-mnt .bl.b{width:300px;height:300px;background:#3d7be0;bottom:-120px;left:-60px;animation-duration:16s}',
      '@keyframes igfl{to{transform:translate(40px,30px) scale(1.15)}}',
      '#ig-mnt .c{position:relative;max-width:560px;width:100%;text-align:center;margin:auto}',
      '#ig-mnt .code{display:flex;align-items:center;justify-content:center;gap:clamp(4px,1.5vw,14px);margin:0 0 6px;line-height:1}',
      '#ig-mnt .dg{font-size:clamp(96px,24vw,176px);font-weight:900;letter-spacing:-.04em;display:inline-block;',
      'background:linear-gradient(180deg,#fff 30%,#b9c9ec);-webkit-background-clip:text;background-clip:text;color:transparent;animation:igbob 2.8s ease-in-out infinite}',
      '#ig-mnt .dg.r{animation-delay:.4s}',
      '@keyframes igbob{50%{transform:translateY(-12px)}}',
      '#ig-mnt .gr{width:clamp(84px,20vw,150px);height:clamp(84px,20vw,150px);display:inline-block;animation:igspin 5s linear infinite;filter:drop-shadow(0 10px 24px rgba(140,198,63,.35))}',
      '#ig-mnt .gr.off{animation:igpulse 1.8s ease-in-out infinite}',
      '@keyframes igspin{to{transform:rotate(360deg)}}@keyframes igpulse{50%{transform:scale(.9);opacity:.7}}',
      '#ig-mnt .tag{display:inline-block;margin:6px 0 14px;padding:6px 14px;border-radius:99px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.2);',
      'font-size:12.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#d9f2b4}',
      '#ig-mnt h1{margin:0 0 10px;font-size:clamp(24px,4.4vw,32px);font-weight:800;letter-spacing:-.01em;color:#fff !important;font-family:inherit}',
      '#ig-mnt p{margin:0 auto 8px;max-width:460px;font-size:16px;line-height:1.6;color:rgba(255,255,255,.86) !important;font-family:inherit}',
      '#ig-mnt .bar{position:relative;height:6px;max-width:320px;margin:22px auto 10px;border-radius:9px;background:rgba(255,255,255,.15);overflow:hidden}',
      '#ig-mnt .bar i{position:absolute;inset:0 auto 0 0;width:40%;border-radius:9px;background:linear-gradient(90deg,#8cc63f,#c8f08a);animation:igbar 1.6s ease-in-out infinite}',
      '@keyframes igbar{from{left:-40%}to{left:100%}}',
      '#ig-mnt .s{font-size:13px;color:rgba(255,255,255,.72);min-height:18px}',
      '#ig-mnt button{margin-top:18px;border:0;border-radius:999px;padding:13px 28px;font-size:15px;font-weight:700;cursor:pointer;background:#8cc63f;color:#0b3272;',
      'box-shadow:0 10px 26px rgba(140,198,63,.35);transition:transform .15s,box-shadow .15s;font-family:inherit}',
      '#ig-mnt button:hover{transform:translateY(-2px);box-shadow:0 14px 30px rgba(140,198,63,.45)}',
      '#ig-mnt button:focus-visible{outline:3px solid #fff;outline-offset:3px}',
      '#ig-mnt button:disabled{opacity:.6;cursor:default;transform:none}',
      '#ig-mnt .b{margin-top:26px;font-size:13px;color:rgba(255,255,255,.62)}#ig-mnt a{color:#fff}',
      '#ig-mnt .c>*{animation:igup .6s cubic-bezier(.2,.8,.2,1) both}#ig-mnt .c>*:nth-child(2){animation-delay:.08s}#ig-mnt .c>*:nth-child(3){animation-delay:.16s}',
      '#ig-mnt .c>*:nth-child(4){animation-delay:.24s}#ig-mnt .c>*:nth-child(n+5){animation-delay:.32s}',
      '@keyframes igup{from{opacity:0;transform:translateY(18px)}}',
      '@media(prefers-reduced-motion:reduce){#ig-mnt,#ig-mnt *{animation:none!important;transition:none!important}}'
    ].join('');
    (d.head || d.documentElement).appendChild(s);
  }
  function tick() {
    var s = d.getElementById('ig-mnt-s');
    if (left <= 0) {
      if (s) s.textContent = 'Checking…';
      M.check().then(function (up) { if (up) { if (/maintenance\.html$/.test(w.location.pathname)) w.location.href = '/'; else w.location.reload(); } else { left = EVERY; tick(); } });
      return;
    }
    if (s) s.textContent = 'Checking again in ' + left + ' s';
    left--; timer = setTimeout(tick, 1000);
  }
  var GEAR = '<svg class="gr" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="39" fill="none" stroke="#8cc63f" stroke-width="13" stroke-dasharray="10.2 10.2"/>' +
    '<circle cx="50" cy="50" r="31" fill="#8cc63f"/><circle cx="50" cy="50" r="12" fill="#0b3272"/></svg>';
  var WIFI = '<svg class="gr off" viewBox="0 0 100 100" aria-hidden="true" fill="none" stroke="#8cc63f" stroke-width="8" stroke-linecap="round">' +
    '<path d="M14 40a52 52 0 0 1 72 0"/><path d="M27 54a34 34 0 0 1 46 0"/><path d="M40 68a16 16 0 0 1 20 0"/><circle cx="50" cy="80" r="5" fill="#8cc63f" stroke="none"/><path d="M18 18l64 64" stroke="#fff"/></svg>';
  function show(msg) {
    if (shown) return; shown = true;
    var go = function () {
      css();
      var offline = w.navigator && w.navigator.onLine === false;
      var el = d.createElement('div'); el.id = 'ig-mnt'; el.setAttribute('role', 'alert');
      el.innerHTML = '<i class="bl a"></i><i class="bl b"></i><div class="c">' +
        '<div class="code" aria-hidden="true">' + (offline ? WIFI : '<span class="dg">5</span>' + GEAR + '<span class="dg r">3</span>') + '</div>' +
        '<div class="tag">' + (offline ? 'No internet connection' : 'Error 503 · Under maintenance') + '</div>' +
        '<h1>' + (offline ? 'You are offline' : 'We’ll be back shortly') + '</h1>' +
        '<p>' + (offline ? 'Please check your Wi-Fi or mobile data.' : 'InGage EduTech is being updated right now to serve you better.') + '</p>' +
        '<p>' + (offline ? 'This page opens again by itself when you are back online.' : 'Your courses and progress are safe. This page opens again by itself.') + '</p>' +
        '<div class="bar"><i></i></div><div class="s" id="ig-mnt-s" aria-live="polite"></div><button type="button" id="ig-mnt-r">↻ Try again now</button>' +
        '<div class="b">InGage EduTech · <a href="mailto:noreply@ingageedutech.com">noreply@ingageedutech.com</a> · WhatsApp 99416 56492</div></div>';
      d.body.appendChild(el);
      d.documentElement.style.overflow = 'hidden';
      d.getElementById('ig-mnt-r').onclick = function () { clearTimeout(timer); left = 0; tick(); };
      left = EVERY; tick();
      if (msg && w.console) w.console.warn('[maintenance] ' + msg);
    };
    if (d.body) go(); else d.addEventListener('DOMContentLoaded', go);
  }

  // API calls of the page: the server down → the screen (other errors are left to the page)
  if (typeof w.fetch == 'function') {
    var real = w.fetch;
    w.fetch = function (input, init) {
      var url = typeof input == 'string' ? input : (input && input.url) || '';
      var p = real.apply(this, arguments);
      if (!sameSiteApi(url)) return p;
      return p.then(function (r) {
        if (r.status == 502 || r.status == 504) confirmDown();
        else if (r.status == 503) r.clone().json().then(function (j) { if (j && j.error == 'server_down') confirmDown(j.message); }, function () {});
        return r;
      }, function (e) {
        // the request was stopped by the page itself: not the server
        if (!(e && e.name == 'AbortError')) confirmDown();
        throw e;
      });
    };
  }
  w.addEventListener('online', function () { if (shown) { clearTimeout(timer); left = 0; tick(); } });

  var M = w.ingageMaintenance = { show: show, check: serverUp };
  // page opened while the server is down
  w.fetch('/health', { cache: 'no-store', credentials: 'omit' }).then(function (r) { if (r.status >= 500) confirmDown(); }, function () { confirmDown(); });
})(window, document);
