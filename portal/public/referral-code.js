/* ingage EduTech – ambassador referral code where a course or package is bought (course checkout: index.html, Fee Payment
 * form: career-hub.js). The buyer becomes a member of that ambassador once the payment is done; the price stays the same.
 * The code of an ambassador's link (cookie ig_ref, set by the website) is filled in by itself. ccav-pay.js sends refCode().
 */
(function (w) {
  'use strict';
  var d = w.document, R = { code: '', name: '', typed: '', msg: '', bad: false, busy: false, tried: false };
  var esc = function (v) { return String(v || '').replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var clean = function (v) { return String(v || '').replace(/\s+/g, '').toUpperCase(); };

  function inner() {
    if (R.code) return '<div class="rfr"><span class="rfok">✓ Referral ' + esc(R.code) + '<small>' + esc(R.name) + '</small></span><button type="button" class="lk" onclick="refClear()">Remove</button></div>';
    return '<div class="rfr"><input type="text" maxlength="12" autocomplete="off" placeholder="Referral code" aria-label="Ambassador referral code" value="' + esc(R.typed) + '" oninput="refType(this.value)" onkeydown="if(event.key==\'Enter\'){event.preventDefault();refApply()}">' +
      '<button type="button" class="btn o" onclick="refApply()"' + (R.busy ? ' disabled' : '') + '>' + (R.busy ? 'Checking…' : 'Apply') + '</button></div>' + (R.msg ? '<p class="rfm" role="alert">' + esc(R.msg) + '</p>' : '');
  }
  function draw() { Array.prototype.forEach.call(d.querySelectorAll('.rfb'), function (b) { b.innerHTML = inner(); }); }
  function check(code, quiet) {
    R.busy = true; R.msg = ''; draw();
    var end = function (r) {
      var a = r && !r.error && r.data && r.data.data; R.busy = false;
      if (a) { R.code = a.referralCode; R.name = a.fullName; R.typed = ''; } else if (quiet) R.typed = '';
      else R.msg = (r && r.error && r.status && r.error.message) || 'No connection. Please try again.';
      draw();
    };
    w.sbGet(function (c) { if (!c || !c.referral) return end(); c.referral(code).then(end, function () { end(); }); });
  }
  // the box, for the registration part of both checkouts
  w.refBox = function () {
    if (!w.sbOn || !w.sbOn()) return ''; // demo mode: codes are checked by the server
    if (!R.tried) {
      R.tried = true;
      var m = /(?:^|;\s*)ig_ref=([\w-]+)/.exec(d.cookie || '');
      if (m) { R.typed = clean(m[1]); setTimeout(function () { check(R.typed, true); }, 0); }
    }
    return '<label>Referral code (optional)</label><div class="rfb">' + inner() + '</div>';
  };
  w.refType = function (v) { R.typed = clean(v); };
  w.refApply = function () { if (R.busy) return; if (!R.typed) { R.msg = 'Enter a referral code.'; return draw(); } check(R.typed); };
  w.refClear = function () { R.code = R.name = R.typed = R.msg = ''; draw(); };
  // sent with the order: the applied code, or one that was typed without pressing Apply (the server checks it)
  w.refCode = function () { return R.code || R.typed || undefined; };

  var s = d.createElement('style');
  s.textContent = '.rfr{display:flex;gap:8px}.rfr .lk,.rfok{align-self:center}.rfr input{flex:1;min-width:0;margin:0;text-transform:uppercase}.rfr input::placeholder{text-transform:none}.rfr .btn{flex:none}' +
    '.rfok{flex:1;min-width:0;font-size:14px;font-weight:600;color:#2e7d32;overflow-wrap:anywhere}.rfok small{display:block;font-size:13px;font-weight:500;color:var(--mu,#64748b)}.rfr .lk{border:0;background:none;cursor:pointer;font-size:13px;color:#b3261e}.rfm{margin:6px 0 0;font-size:13.5px;color:#b3261e}';
  d.head.appendChild(s);
})(window);
