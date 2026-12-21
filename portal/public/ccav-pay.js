/* ingage EduTech – CCAvenue payments.
 * One checkout for the portal's course checkout (index.html pay()) and the Registration & payment form (career-hub.js).
 *   With the InGage backend (CFG.api.url) → the backend makes the CCAvenue order (the fee is read from the course or
 *     program on the server, never from this page), and the learner goes to CCAvenue's secure payment page (cards, UPI,
 *     net banking, wallets). CCAvenue sends them back to the website (/payment-success or /payment-failed) after the
 *     backend has checked the payment; a paid course is then in "My courses".
 *     The CCAvenue keys (merchant ID, access code, working key) are only on the backend, never in this page.
 *   Demo mode (no backend) → TEST MODE: a dummy checkout inside the page. Nothing is charged; the learner picks
 *     "Payment success" or "Payment failure". Payments made this way carry test:true, so Admin can tell them apart.
 * "Scan QR & pay" (qr-pay.js) works in both modes.
 */
(function (w) {
  'use strict';
  var d = w.document;
  var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var BRAND = function () { return (w.CFG && w.CFG.biz && w.CFG.biz.name) || 'InGage EduTech'; };
  var api = function () { return !!(w.sbOn && w.sbOn() && w.CFG && w.CFG.api && w.CFG.api.url); };
  var base = function () { return String(w.CFG.api.url).replace(/\/+$/, ''); };
  var rnd = function (n) { var a = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', s = ''; for (var i = 0; i < n; i++) s += a.charAt(Math.floor(Math.random() * a.length)); return s; };
  var inr = function (n) { return '₹' + (+n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };

  // the checkout inside this page (no backend): nothing is charged
  w.payTest = function () { return !api(); };

  // Online payment (CCAvenue: UPI, cards, net banking, wallets) is OFF: every "Pay online" option (course checkout, Fee
  // Payment, packages) asks this and is hidden, so learners pay by Scan QR (or "I already paid"). CFG.onlinePay = true
  // switches CCAvenue back on.
  w.onlinePayOn = function () { return !!(w.CFG && w.CFG.onlinePay === true); };

  // The learner went to CCAvenue ("Opening CCAvenue…") and came back without finishing (browser Back, or the page
  // was opened again): ask the server about that order and, unless it was paid, say "Payment failed".
  var ORDER = 'sf_ccav_order';
  function cameBack() {
    var o = null;
    try { o = JSON.parse(w.sessionStorage.getItem(ORDER) || 'null'); } catch (e) { /* storage blocked */ }
    if (!o || !o.id || !api()) return;
    if (Date.now() - (+o.at || 0) > 6 * 3600e3) { try { w.sessionStorage.removeItem(ORDER); } catch (e) {} return; }
    w.fetch(base() + '/api/payments/ccavenue/status/' + encodeURIComponent(o.id), { cache: 'no-store', credentials: 'include' })
      .then(function (r) { return r.json(); }).then(function (j) {
        var st = j && j.status;
        try { w.sessionStorage.removeItem(ORDER); } catch (e) {}
        if (st == 'paid') return;
        Array.prototype.forEach.call(d.querySelectorAll('button'), function (b) { if (/Opening CCAvenue/.test(b.textContent)) { b.disabled = false; b.textContent = 'Try again'; } });
        var show = function () {
          w.Swal.fire({ icon: 'error', title: 'Payment failed', confirmButtonText: 'OK',
            html: 'The payment was not completed, so nothing was confirmed.<br><span style="font-size:14px;color:#475569">If money was taken from your account, your bank returns it, or WhatsApp <b>99416 56492</b> with the details and we will help.</span>' });
        };
        if (w.Swal) show(); else w.alert('Payment failed. The payment was not completed.');
        w.payErr('return', 'Came back from CCAvenue without paying (' + (st || 'unknown') + ')', { order: o.id, course: o.course });
      }, function () { /* offline: ask again next time */ });
  }
  w.payCameBack = cameBack;
  w.addEventListener('pageshow', function (e) { if (e.persisted) cameBack(); });   // Back button (page kept in memory)
  setTimeout(cameBack, 1500);                                                      // the page opened again

  /* o: { amount (rupees, shown only), title, name, email, phone, method,
   *      course: <course id>, coupon  → a portal course (signed in); the server applies the same discount code
   *      registration: { name, email, phone, college, course } → the Registration & payment form
   *      billing: { name, phone, addr, city, state, pin } }
   * cb(error, { id, test, method }) – called in test mode; with the backend the page goes to CCAvenue instead
   * (cb(null, { redirect: true }) just before). error 'cancelled' when the learner closed the window. */
  // a payment problem this browser met → MongoDB (paymentErrors), for the team. Quiet: never stops the learner.
  w.payErr = function (stage, message, extra) {
    try {
      if (!api()) return;
      var e = extra || {}, h = { 'Content-Type': 'application/json', apikey: w.CFG.api.key };
      if (w.SBTOKEN) h.Authorization = 'Bearer ' + w.SBTOKEN;
      var body = { stage: stage, message: String(message && message.message || message || '').slice(0, 1000), page: String(w.location.hash || '').slice(0, 100),
        courseNumber: e.course, amount: e.amount, orderNumber: e.order, email: e.email, details: e.details };
      w.fetch(base() + '/api/payments/errors', { method: 'POST', credentials: 'include', headers: h, body: JSON.stringify(body), keepalive: true }).catch(function () {});
    } catch (x) { /* never in the way */ }
  };

  // why online payment could not start, in plain words, and what the learner can do instead
  var OTHER = ' Please WhatsApp 99416 56492 and we will help you pay.';
  function why(status, j) {
    var code = (j && (j.error || j.code)) || '', msg = (j && j.message) || '';
    if (code == 'payments_off') return 'Online payment is not available right now. Why: the CCAvenue payment gateway is not switched on for this website yet.' + OTHER;
    if (status == 401 || code == 'no_session') return 'Online payment could not start. Why: you are signed out. Please log in again and pay.';
    if (code == 'already_enrolled') return msg || 'You are already enrolled in this course.';
    if (status == 400 || status == 409) return msg || 'Please check the details you entered.';
    if (status == 429) return 'Online payment could not start. Why: too many tries in a short time. Please wait a minute and try again.';
    if (!status) return 'Online payment could not start. Why: we could not reach our server (no internet, or the server is restarting). Please check your connection and try again.' + OTHER;
    return 'Online payment could not start. Why: ' + (msg ? msg.replace(/\.?$/, '.') : 'CCAvenue did not accept the order (error ' + status + ').') + ' Please try again in a minute.' + OTHER;
  }
  w.payWhy = why;

  /* Net banking: the banks CCAvenue can take a payment from right now, and the ones that are down
   * (GET /api/payments/ccavenue/banks). payBanksInto(id) fills a box with a folding list; one request per page visit. */
  var BANKS = null, banksWaiting = [];
  w.payBanks = function (cb) {
    if (BANKS) return cb(BANKS);
    banksWaiting.push(cb); if (banksWaiting.length > 1) return;
    var done = function (v) { BANKS = v; var l = banksWaiting; banksWaiting = []; l.forEach(function (f) { f(v); }); };
    if (!api()) return done({ live: false, available: [], unavailable: [], error: 'Bank status is checked by the InGage server, which this page is not connected to.' });
    w.fetch(base() + '/api/payments/ccavenue/banks', { credentials: 'include' }).then(function (r) { return r.json(); })
      .then(function (j) { done(j && Array.isArray(j.available) ? j : { live: false, available: [], unavailable: [], error: 'The bank list could not load.' }); },
        function () { BANKS = null; var l = banksWaiting; banksWaiting = []; l.forEach(function (f) { f({ live: false, available: [], unavailable: [], error: 'No connection: the bank list could not load.' }); }); });
  };
  w.payBanksHtml = function (b) {
    var li = function (x, down) { return '<li' + (down ? ' class="down"' : '') + '>' + esc(x.name) + (down && x.message ? ' <small>' + esc(x.message) + '</small>' : '') + '</li>'; };
    var when = b.checkedAt ? new Date(b.checkedAt).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) : '';
    var sum = b.live ? '<b>' + b.available.length + '</b> available now' + (b.unavailable.length ? ' · <b class="bkdn">' + b.unavailable.length + '</b> not available' : '') : 'status unknown';
    return '<details class="bkbox"><summary>🏦 Net banking: which banks work right now? <span class="meta">(' + sum + ')</span></summary>' +
      (b.error ? '<p class="meta bkerr">' + esc(b.error) + ' You can still pay by UPI or card.</p>' : '') +
      (b.live ? '<div class="bkcols"><div><h5>✅ Available now</h5><ul>' + (b.available.map(function (x) { return li(x, false); }).join('') || '<li class="meta">None reported</li>') + '</ul></div>' +
        '<div><h5>⛔ Not available now</h5><ul>' + (b.unavailable.map(function (x) { return li(x, true); }).join('') || '<li class="meta">None: every bank is working</li>') + '</ul></div></div>' +
        '<p class="meta" style="font-size:12px;margin:8px 0 0">From CCAvenue' + (when ? ', checked at ' + when : '') + (b.stale ? ' (could not refresh just now)' : '') + '. If your bank is not available, pay by UPI or card.</p>' : '') + '</details>';
  };
  w.payBanksInto = function (id) {
    var el = d.getElementById(id); if (!el) return;
    if (!d.getElementById('bkcss')) {
      var st = d.createElement('style'); st.id = 'bkcss';
      st.textContent = '.bkbox{margin:12px 0 0;border:1px solid #dbe4f3;border-radius:12px;background:#f8fbff;padding:10px 14px}.bkbox summary{cursor:pointer;font-weight:650;font-size:14px}.bkbox .bkdn{color:#b3261e}' +
        '.bkcols{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:10px}@media(max-width:600px){.bkcols{grid-template-columns:1fr}}.bkcols h5{margin:0 0 6px;font-size:13px}' +
        '.bkcols ul{margin:0;padding:0;list-style:none;max-height:220px;overflow:auto;font-size:13px}.bkcols li{padding:4px 0;border-bottom:1px solid #eef2f7}.bkcols li.down{color:#b3261e}.bkcols li small{display:block;color:#64748b}.bkerr{margin:8px 0 0}';
      d.head.appendChild(st);
    }
    el.innerHTML = '<p class="meta" style="font-size:13px;margin:10px 0 0">Checking which banks are available for net banking…</p>';
    w.payBanks(function (b) { var e2 = d.getElementById(id); if (e2) e2.innerHTML = w.payBanksHtml(b); });
  };

  /* How the learner pays online: UPI, Card (debit or credit) or Net banking. The choice goes to the server
   * (paymentMethod: upi | debit | credit | netbanking), which opens CCAvenue's page straight on that tab
   * (OPTUPI, OPTDBCRD, OPTCRDC, OPTNBK). Used by the Fee Payment form and the packages; the course checkout has its own buttons. */
  var PM = [['upi', '📱', 'UPI', 'GPay · PhonePe · Paytm · BHIM'], ['card', '💳', 'Card', 'Debit or credit card'], ['netbanking', '🏦', 'Net banking', 'All major banks']];
  w.payPickHtml = function (name, sel) {
    pickCss(); sel = sel || 'upi';
    var card = sel == 'debit' || sel == 'credit' ? sel : 'debit', top = sel == 'debit' || sel == 'credit' ? 'card' : sel;
    return '<div class="ppk" data-pp="' + esc(name) + '"><div class="ppm" role="radiogroup" aria-label="Pay with">' + PM.map(function (m) {
      return '<label class="ppo"><input type="radio" name="' + esc(name) + '" value="' + m[0] + '"' + (m[0] == top ? ' checked' : '') + ' onchange="payPickCard(\'' + esc(name) + '\')"><span><i>' + m[1] + '</i><b>' + m[2] + '</b><small>' + m[3] + '</small></span></label>';
    }).join('') + '</div><div class="ppc" id="' + esc(name) + '_ct"' + (top == 'card' ? '' : ' hidden') + '>' + [['debit', 'Debit card'], ['credit', 'Credit card']].map(function (c) {
      return '<label><input type="radio" name="' + esc(name) + '_c" value="' + c[0] + '"' + (c[0] == card ? ' checked' : '') + '> ' + c[1] + '</label>';
    }).join('') + '</div></div>';
  };
  w.payPickCard = function (name) { var b = d.getElementById(name + '_ct'), r = d.querySelector('input[name="' + name + '"]:checked'); if (b) b.hidden = !(r && r.value == 'card'); };
  // the chosen method: upi | debit | credit | netbanking
  w.payPickVal = function (name) {
    var r = d.querySelector('input[name="' + name + '"]:checked'), v = r ? r.value : 'upi';
    if (v != 'card') return v;
    var c = d.querySelector('input[name="' + name + '_c"]:checked'); return c ? c.value : 'debit';
  };
  function pickCss() {
    if (d.getElementById('ppcss')) return;
    var s = d.createElement('style'); s.id = 'ppcss';
    s.textContent = '.ppk{margin:10px 0 4px;text-align:left}.ppm{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}@media(max-width:520px){.ppm{grid-template-columns:1fr}}' +
      '.ppo{cursor:pointer;position:relative}.ppo input{position:absolute;opacity:0;pointer-events:none}.ppo span{display:flex;flex-direction:column;align-items:center;gap:2px;padding:10px 6px;border:1.5px solid #dbe4f3;border-radius:12px;background:#fff;text-align:center;height:100%;box-sizing:border-box}' +
      '.ppo i{font-style:normal;font-size:20px}.ppo b{font-size:14px;color:#0f1f3d}.ppo small{font-size:11.5px;color:#64748b;line-height:1.3}.ppo input:checked+span{border-color:#8dc63f;background:#f3fae9;box-shadow:0 0 0 2px rgba(141,198,63,.25)}' +
      '.ppo input:focus-visible+span{outline:2px solid #0b3272;outline-offset:2px}.ppc{display:flex;gap:18px;margin:10px 2px 0;font-size:14px}.ppc[hidden]{display:none}.ppc label{display:flex;align-items:center;gap:6px;cursor:pointer;white-space:nowrap;text-transform:none;letter-spacing:0;font-size:14px;font-weight:500;margin:0}.ppc input{width:auto;margin:0}.ppo b,.ppo small{text-transform:none;letter-spacing:0}';
    d.head.appendChild(s);
  }

  w.payCheckout = function (o, cb) {
    o = o || {};
    if (!(Math.round((+o.amount || 0) * 100) >= 100)) return cb('The amount must be at least ₹1.');
    if (!api()) return dummy(o, cb);
    var body = o.registration ? { registration: o.registration } : o.packageCode ? { packageCode: o.packageCode, courses: o.courses || [], couponCode: o.coupon || undefined, billing: w.API_NAMES.billing(o.billing || {}) } // a yearly package (skill-plans.js)
      : { courseNumber: o.course, couponCode: o.coupon || undefined, billing: w.API_NAMES.billing(o.billing || {}) };
    if (o.method) body.paymentMethod = o.method;
    if (!o.registration && w.Swal) body.frame = true; // CCAvenue in a popup on this page // CCAvenue opens straight on UPI / card / net banking
    var h = { 'Content-Type': 'application/json', apikey: w.CFG.api.key };
    if (w.SBTOKEN) h.Authorization = 'Bearer ' + w.SBTOKEN;
    w.fetch(base() + '/api/payments/ccavenue/order', { method: 'POST', credentials: 'include', headers: h, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, j: j || {} }; }, function () { return { ok: false, status: r.status, j: {} }; }); })
      .then(function (x) {
        if (!x.ok) {
          // the server already keeps its own problems; this one is what the learner saw
          w.payErr('checkout', (x.j.message || x.j.error || 'Online payment could not start.'), { course: o.course, amount: o.amount, email: o.email, details: { code: x.j.error || x.j.code || null } });
          return cb(why(x.status, x.j));
        }
        // never send the learner to pay a different amount than this page shows (e.g. a fee changed in Admin meanwhile)
        if (Math.round(+x.j.amount) !== Math.round(+o.amount)) w.payErr('checkout', 'Fee changed: page showed ' + o.amount + ', server asked ' + x.j.amount, { course: o.course, amount: o.amount, order: x.j.orderId });
        if (Math.round(+x.j.amount) !== Math.round(+o.amount)) return cb('The fee for this course is now ' + inr(x.j.amount) + '. Please refresh the page and try again.');
        try { w.sessionStorage.setItem('sf_ccav_order', JSON.stringify({ id: x.j.orderId, course: o.course || null, at: Date.now() })); } catch (e) {}
        cb(null, { redirect: true, id: x.j.orderId });
        go(x.j, cb, !!x.j.popup); // popup only when the server set up CCAvenue for it (CCAVENUE_POPUP)
      }, function (err) { w.payErr('checkout', 'Could not reach the server to start the payment: ' + (err && err.message || err), { course: o.course, amount: o.amount, email: o.email }); cb(why(0, {})); });
  };

  // CCAvenue's payment page in a popup on this page (CCAvenue iframe checkout). When the payment ends, the result page
  // opens in the whole window. "Open full page" sends the same payment to CCAvenue's page instead (e.g. if the popup is blank).
  function go(j, cb, inPopup) {
    var post = function (target) {
      var f = d.createElement('form');
      f.method = 'POST'; f.action = j.gatewayUrl; f.target = target; f.style.display = 'none';
      [['encRequest', j.encryptedRequest], ['access_code', j.accessCode]].forEach(function (p) {
        var i = d.createElement('input'); i.type = 'hidden'; i.name = p[0]; i.value = p[1]; f.appendChild(i);
      });
      d.body.appendChild(f); f.submit(); setTimeout(function () { f.remove(); }, 1000);
    };
    var full = function () { post(w.top && w.top !== w ? '_top' : '_self'); };
    if (!w.Swal || !inPopup) { if (w.Swal) w.Swal.fire({ title: 'Opening CCAvenue…', text: 'Taking you to the secure payment page.', allowOutsideClick: false, showConfirmButton: false, didOpen: function () { w.Swal.showLoading(); } }); return full(); }
    w.Swal.fire({
      // the header leaves room on the right for the close (×) button
      html: '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin:0 44px 8px 0;min-height:32px;font:600 14px Inter,system-ui,sans-serif;color:#0f1f3d">' +
        '<span>🔒 Secure payment · CCAvenue</span><a href="#" id="ccavfull" style="font-weight:500;font-size:12.5px;color:#0b3272">Open full page ↗</a></div>' +
        '<iframe name="ccavframe" id="ccavframe" title="CCAvenue payment" style="width:100%;height:min(600px,66vh);border:1px solid #e2e8f0;border-radius:12px;background:#fff" allow="payment"></iframe>' +
        // CCAvenue's own error pages show only a code: what the common ones mean, and what to do
        '<details style="margin:10px 2px 0;text-align:left;font:13px/1.55 Inter,system-ui,sans-serif;color:#475569"><summary style="cursor:pointer;font-weight:600;color:#0f1f3d">CCAvenue shows an error? Why it happens and what to do</summary>' +
        '<ul style="margin:8px 0 0;padding-left:18px"><li><b>10002 · Merchant Authentication failed</b>: CCAvenue has not yet approved this website address for our account, so it cannot take the payment here. Nothing was charged.</li>' +
        '<li><b>10003</b>: the payment option asked for is not active on our CCAvenue account (cards today). Nothing was charged. Please pay by UPI or net banking.</li>' +
        '<li><b>Invalid request / session expired</b>: the payment page was open too long. Close this and press Pay again.</li>' +
        '<li><b>Transaction declined by bank</b>: your bank stopped it. Try another card or UPI app.</li></ul>' +
        '<p style="margin:8px 0 0">Close this window and try <b>UPI</b> or <b>net banking</b>, or WhatsApp <b>99416 56492</b>, and we will help you finish.</p></details>',
      width: 'min(860px,96vw)', padding: '14px', showConfirmButton: false, showCloseButton: true, allowOutsideClick: false,
      didOpen: function () {
        post('ccavframe');
        var a = d.getElementById('ccavfull');
        if (a) a.onclick = function (e) { e.preventDefault(); full(); };
      }
    }).then(function (r) { if (r && r.isDismissed && cb) cb('cancelled'); });
  }

  /* ---------- TEST MODE (demo, no backend): dummy checkout ---------- */
  var M = [['upi', 'UPI', 'GPay · PhonePe · Paytm · BHIM'], ['card', 'Card', 'Visa · Mastercard · RuPay'], ['netbanking', 'Net banking', 'All major banks']];
  function dummy(o, cb) {
    css();
    var om = o.method == 'debit' || o.method == 'credit' ? 'card' : o.method, sel = om && M.some(function (m) { return m[0] == om; }) ? om : 'upi';
    var html = '<div class="rzd"><div class="rzh"><div><b>' + esc(BRAND()) + '</b><small>' + esc(o.title || 'Course fee') + '</small></div><span class="rzt">TEST MODE</span></div>' +
      '<div class="rza"><span>Amount</span><b>' + inr(o.amount) + '</b></div>' +
      '<div class="rzm">' + M.map(function (m) { return '<label class="rzo"><input type="radio" name="rzm" value="' + m[0] + '"' + (m[0] == sel ? ' checked' : '') + '><span><b>' + m[1] + '</b><small>' + m[2] + '</small></span></label>'; }).join('') + '</div>' +
      '<p class="rzn">This is a dummy CCAvenue checkout: no money is charged. Choose what the bank answers.</p>' +
      '<div class="rzf"><span>Secured by</span> <b>CCAvenue</b></div></div>';
    var pick = function () { var r = d.querySelector('input[name="rzm"]:checked'); return r ? r.value : sel; };
    if (!w.Swal) { var ok = w.confirm('TEST MODE – CCAvenue\n' + (o.title || '') + ' ' + inr(o.amount) + '\n\nOK = payment success, Cancel = payment failure'); return finish(ok, sel); }
    w.Swal.fire({ html: html, showCancelButton: true, showDenyButton: true, confirmButtonText: 'Payment success', denyButtonText: 'Payment failure', cancelButtonText: 'Close',
      reverseButtons: false, focusConfirm: false, allowOutsideClick: false, customClass: { popup: 'rzpop' }, confirmButtonColor: '#16a34a', denyButtonColor: '#dc2626', cancelButtonColor: '#64748b',
      preConfirm: pick, preDeny: function () { return pick(); }
    }).then(function (r) {
      if (r.isConfirmed) return processing(function () { finish(true, r.value || sel); });
      if (r.isDenied) return processing(function () { finish(false); });
      cb('cancelled');
    });
    function finish(ok, m) {
      if (!ok) return cb('The payment failed (test mode). No money was taken.');
      cb(null, { id: 'CCAV_TEST' + rnd(10), test: true, method: m || sel });
    }
  }
  function processing(next) {
    if (!w.Swal) return next();
    w.Swal.fire({ title: 'Processing payment…', text: 'Please do not close this window.', allowOutsideClick: false, allowEscapeKey: false, showConfirmButton: false, didOpen: function () { w.Swal.showLoading(); } });
    setTimeout(function () { w.Swal.close(); next(); }, 1200);
  }
  function css() {
    if (d.getElementById('rzcss')) return;
    var s = d.createElement('style'); s.id = 'rzcss';
    s.textContent = '.rzpop{padding:0 0 18px!important;overflow:hidden}.rzd{text-align:left;font-family:Inter,system-ui,sans-serif}' +
      '.rzh{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;background:linear-gradient(135deg,#0b3272,#0b3272);color:#fff;padding:18px 20px;margin:0 0 14px}' +
      '.rzh b{display:block;font-size:17px}.rzh small{display:block;opacity:.85;font-size:13px;margin-top:3px}.rzt{flex:none;background:#f59e0b;color:#3b2500;font:800 11px Inter,sans-serif;letter-spacing:.06em;padding:5px 9px;border-radius:999px}' +
      '.rza{display:flex;justify-content:space-between;align-items:baseline;margin:0 20px 12px;font-size:14px;color:#475569}.rza b{font-size:22px;color:#0f1f3d}' +
      '.rzm{display:grid;gap:8px;margin:0 20px}.rzo{display:flex;gap:10px;align-items:center;border:1px solid #e2e8f0;border-radius:12px;padding:10px 12px;cursor:pointer;margin:0}' +
      '.rzo input{width:auto;margin:0}.rzo b{display:block;font-size:14px;color:#0f1f3d}.rzo small{display:block;font-size:12px;color:#64748b}.rzo:has(input:checked){border-color:#0b3272;background:#f1f5fd}' +
      '.rzn{margin:12px 20px 4px;font-size:12.5px;color:#92400e;background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:8px 10px}' +
      '.rzf{margin:8px 20px 0;font-size:12px;color:#64748b;text-align:right}.rzf b{color:#0f1f3d}.rzpop .swal2-actions{flex-wrap:wrap;gap:6px;margin-top:12px}';
    d.head.appendChild(s);
  }
})(window);
