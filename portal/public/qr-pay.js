/* ingage EduTech – "Scan QR & pay" at checkout.
 * The learner scans a UPI QR code (made from CFG.upi.id with the exact amount due), pays in any UPI app,
 * then submits the 12-digit UTR (UPI transaction reference). The course stays locked ("Payment under
 * verification") until an admin approves the payment in Admin → QR payments.
 * - Browser storage: sf_qrp = { email: { courseId: { utr, amt, list, cp, date, ts, st: 'pend'|'ok'|'rej', bill, id? } } }
 * - With the backend on, requests also go to the collection payment_requests,
 *   so staff can approve them from any device; the learner's course opens on their next sign-in / page load.
 * - The QR image is drawn with qrcodejs from cdnjs; if it cannot load, the UPI ID and an "open UPI app" link still work.
 * - Or use your own QR picture (e.g. the one from your bank / GPay for Business): set CFG.upi.qr to its path, e.g.
 *   '/assets/pay-qr.png'. Then the learner scans that picture and types the amount shown.
 * - Admin → QR payments is the verification sheet: filter, search, approve / reject and "Export to Excel".
 */
(function (w) {
  'use strict';
  var K = 'sf_qrp', QRL = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
  var WA = '<a class="lk" href="https://wa.me/919941656492" target="_blank" rel="noopener">WhatsApp 99416 56492</a>';

  function all() { return w.ld(K, {}) || {}; }
  function me() { return w.US && w.US.email; }
  function mine(e) { return all()[e || me()] || {}; }
  function put(e, ci, r) { var a = all(); a[e] = a[e] || {}; a[e][ci] = r; w.sv(K, a); }
  function cfg() { return (w.CFG && w.CFG.upi) || {}; }
  function hasId() { return /^[\w.\-]{2,}@[A-Za-z][\w]{1,}$/.test(String(cfg().id || '').trim()); }
  // Scan QR is off unless CFG.qrPay is true: learners pay on CCAvenue's page (UPI, card, net banking). Admin keeps the QR
  // payments already sent, to check and approve.
  function qrAllowed() { return !!(w.CFG && w.CFG.qrPay === true); }
  function qrImg() { var p = qrAllowed() ? String(cfg().qr || '').trim() : ''; return p ? (w.hubImg ? w.hubImg(p) : p) : ''; }
  function qrOn() { return qrAllowed() && (hasId() || !!qrImg()); }
  function rs(n) { return '₹' + Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function upiLink(amt, c) {
    var u = cfg();
    return 'upi://pay?pa=' + String(u.id).trim() + '&pn=' + encodeURIComponent(u.name || 'ingage EduTech') +
      '&am=' + Number(amt).toFixed(2) + '&cu=INR&tn=' + encodeURIComponent(('ingage ' + (c ? c.t : 'course')).slice(0, 50));
  }
  function cloud() { return w.CLOUD || {}; }
  function sbReady() { return !!(w.sbOn && w.sbOn() && w.sbGet); }

  w.qrOn = qrOn; w.qrPic = qrImg;
  w.qrPendN = function () { var n = 0, a = all(); Object.keys(a).forEach(function (e) { Object.keys(a[e] || {}).forEach(function (ci) { if (a[e][ci].st == 'pend') n++; }); }); return n; };

  /* ---------- styles ---------- */
  var css = '.pmt.p4{grid-template-columns:repeat(4,1fr)}@media(max-width:520px){.pmt.p4{grid-template-columns:repeat(2,1fr)}}' +
    '.qrw{display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap;margin:4px 0 8px}' +
    '.qrc{width:216px;height:216px;flex:none;background:#fff;border:1px solid #dfe6ee;border-radius:14px;padding:8px;display:flex;align-items:center;justify-content:center;color:#55606e;font-size:13px;text-align:center}' +
    '.qrc img,.qrc canvas{width:200px!important;height:200px!important}' +
    '.qri{flex:1;min-width:200px}.qri ol{margin:6px 0 10px;padding-left:18px;font-size:14px;line-height:1.55}' +
    '.qrid{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:6px 0}.qrid code{font-weight:700;word-break:break-all}' +
    '.qrb{padding:6px 12px!important;font-size:13px!important}' +
    '.qst{display:inline-block;padding:2px 10px;border-radius:999px;font-size:12px;font-weight:700;white-space:nowrap}' +
    '.qst.pend{background:#fff4d6;color:#8a5a00}.qst.ok{background:#e6f4d7;color:#3f6d10}.qst.rej{background:#fde3e3;color:#a12626}';
  try { var st = w.document.createElement('style'); st.textContent = css; w.document.head.appendChild(st); } catch (e) { /* no head */ }

  /* ---------- checkout: QR box ---------- */
  w.qrBox = function (T, c) {
    if (!qrOn()) return '<div class="card" style="margin:0 0 10px"><b>🔧 QR payment is being set up</b><p class="meta" style="margin:6px 0 0">Please choose another payment method, or ' + WA + ' to pay.</p></div>';
    var id = hasId() ? w.esc(String(cfg().id).trim()) : '', pic = qrImg();
    var box = pic ? '<div class="qrc" id="qrbox"><img src="' + w.esc(pic) + '" alt="UPI QR code to pay ingage EduTech" onerror="this.parentNode.innerHTML=\'QR picture could not load.<br>WhatsApp 99416 56492 to pay.\'"></div>' :
      '<div class="qrc" id="qrbox" role="img" aria-label="UPI QR code for ' + rs(T) + '">Loading QR…</div>';
    var amt = pic ? '<li>Scan this QR and enter the amount <b>' + rs(T) + '</b>.</li>' : '<li>Scan this QR. The amount ' + rs(T) + ' is filled in.</li>';
    return '<div class="qrw">' + box +
      '<div class="qri"><b>Scan &amp; pay ' + rs(T) + '</b><ol><li>Open GPay, PhonePe, Paytm or any UPI app.</li>' + amt + '<li>After paying, copy the 12-digit UTR / UPI reference number.</li><li>Paste it below and submit.</li></ol>' +
      (id ? '<div class="qrid"><span class="meta">UPI ID</span><code>' + id + '</code><button type="button" class="btn o qrb" onclick="qrCopy()">Copy</button></div>' +
      '<a class="btn o qrb" href="' + w.esc(upiLink(T, c)) + '">📱 On your phone? Open UPI app</a>' : '') + '</div></div>' +
      '<label>UPI transaction ID (UTR)</label><input id="pq" inputmode="numeric" maxlength="14" autocomplete="off" placeholder="12-digit UTR, e.g. 412345678901">' +
      '<p class="meta" style="font-size:12px;margin:6px 0 0">Your course opens after our team confirms the payment, usually within a few working hours.</p>';
  };
  w.qrCopy = function () {
    var id = String(cfg().id || '').trim();
    var ok = function () { w.sw({ toast: true, position: 'top', timer: 1800, showConfirmButton: false, icon: 'success', title: 'UPI ID copied' }); };
    try { w.navigator.clipboard.writeText(id).then(ok, function () {}); } catch (e) { /* clipboard blocked */ }
  };
  w.qrDraw = function () {
    var el = w.$('qrbox'); if (!el || !hasId() || qrImg()) return;
    var c = w.cf(w.CK); if (!c) return;
    var text = upiLink(w.due(c), c);
    var fallback = function () { if (w.$('qrbox')) w.$('qrbox').innerHTML = 'QR could not load.<br>Pay to the UPI ID shown here.'; };
    var draw = function () {
      var b = w.$('qrbox'); if (!b) return;
      try { b.innerHTML = ''; new w.QRCode(b, { text: text, width: 200, height: 200, colorDark: '#000000', colorLight: '#ffffff', correctLevel: w.QRCode.CorrectLevel.M }); b.title = ''; }
      catch (e) { fallback(); }
    };
    if (w.QRCode) draw(); else if (w.lsd) w.lsd(QRL, draw, fallback);
  };

  /* ---------- checkout: submit the UTR ---------- */
  function usedUtr(utr) { var a = all(), hit = false; Object.keys(a).forEach(function (e) { Object.keys(a[e] || {}).forEach(function (ci) { var r = a[e][ci]; if (r.utr == utr && r.st != 'rej') hit = true; }); }); return hit; }
  w.qrSubmit = function () {
    var c = w.cf(w.CK), T = w.due(c), el = w.$('pq'), utr = String(el ? el.value : '').replace(/\s/g, '');
    if (!qrOn()) { w.ckErr('QR payment is not set up yet. Please choose another payment method.'); return; }
    if (!/^\d{12}$/.test(utr)) { w.ckErr('Enter the 12-digit UPI transaction ID (UTR) from your payment app.'); return; }
    if (usedUtr(utr)) { w.ckErr('This UTR has already been submitted.'); return; }
    var old = mine()[w.CK];
    if (old && old.st == 'pend') { w.ckErr('You already have a payment under verification for this course.'); return; }
    w.ckErr();
    var F = w.CKF || {}, q = function (k) { return String(F[k] || '').trim(); };
    var r = { utr: utr, amt: T, list: c.f, cp: w.CPC || '', date: new Date().toLocaleDateString('en-IN'), ts: Date.now(), st: 'pend', t: c.t,
      bill: { name: q('rf') + ' ' + q('rl'), phone: q('rp'), addr: q('rad'), city: q('rc'), state: F.rs || '', pin: q('rz'), co: F.rg ? q('rco') : '', gstin: F.rg ? q('rgs').toUpperCase() : '' } };
    var b = w.$('pbtn'), ci = w.CK, e = me();
    if (b) { b.disabled = true; b.textContent = 'Submitting…'; }
    var fin = function (msg) {
      if (msg) { if (b) { b.disabled = false; b.textContent = 'Submit for verification →'; } w.ckErr(msg); return; }
      put(e, ci, r); done(c, r);
    };
    if (sbReady() && cloud().uid) cloudInsert(c, r, fin); else fin();
  };
  function done(c, r) {
    var row = function (a, b) { return '<div style="display:flex;justify-content:space-between;gap:10px;padding:6px 0"><span class="meta">' + a + '</span><b>' + b + '</b></div>'; };
    w.$('ckb').innerHTML = '<div style="text-align:center;padding:10px 0"><div style="font-size:54px">⏳</div><h2>Payment submitted for verification</h2><p class="sub" style="margin:0 auto 14px">We will open <b>' + w.esc(c.t) + '</b> for you as soon as our team confirms the payment.</p></div>' +
      '<div class="card" style="max-width:460px;margin:0 auto 18px;text-align:left">' + row('Amount', rs(r.amt)) + row('Payment mode', 'UPI (QR)') + row('UTR', w.esc(r.utr)) + row('Status', '<span class="qst pend">Under verification</span>') + '</div>' +
      '<div class="xs"><span class="ok">✓ Signed in</span><span class="ok">✓ Payment submitted</span><span>3. Start learning</span></div>' +
      '<p class="meta" style="text-align:center">Questions? ' + WA + '</p><div style="text-align:center"><button class="btn" onclick="cl_();nav(\'courses\')">Back to courses</button></div>';
    w.sw({ icon: 'info', title: 'Payment under verification ⏳', html: 'We received UTR <b>' + w.esc(r.utr) + '</b> for <b>' + w.esc(c.t) + '</b>.<br>The course opens once our team confirms the payment.', confirmButtonText: 'OK' });
  }

  /* ---------- learner: course stays locked while the payment is checked ---------- */
  w.qrGate = function (i) {
    var r = mine()[i], c = w.cf(i); if (!r || !c) return false;
    if (r.st == 'pend') {
      w.cl_();
      w.sw({ icon: 'info', title: 'Payment under verification ⏳', html: 'We received your payment (UTR <b>' + w.esc(r.utr) + '</b>, ' + rs(r.amt) + ') for <b>' + w.esc(c.t) + '</b> on ' + w.esc(r.date) + '.<br>The course opens as soon as our team confirms it. Questions? ' + WA, confirmButtonText: 'OK' });
      return true;
    }
    if (r.st == 'rej') {
      w.sw({ icon: 'warning', title: 'Payment not confirmed', html: 'We could not confirm UTR <b>' + w.esc(r.utr) + '</b> for <b>' + w.esc(c.t) + '</b>.' + (r.note ? '<br>' + w.esc(r.note) : '') + '<br>Please check the UTR and submit again, or ' + WA + '.', confirmButtonText: 'OK' });
    }
    return false;
  };

  /* ---------- approve / reject ---------- */
  function grant(e, ci, r) {
    if (+ci >= 9000000) return; // a yearly package (skill-plans.js): the server starts it; it is not a course
    var en = w.enr(); en[e] = en[e] || {};
    if (en[e][ci]) return;
    // the invoice number is given by the server when this enrolment is saved (cloud-sync.js reads it back)
    en[e][ci] = { txn: r.utr, inv: '', date: r.date, amt: r.amt, list: r.list, cp: r.cp || '', pm: 'UPI (QR)', done: [], bill: r.bill || {} };
    w.sv('sf_enr', en);
  }
  w.QRROWS = [];
  var QV = { f: 'all', q: '' };
  w.qrFilter = function (f) { QV.f = f; w.adRender(); };
  w.qrSearch = function (v) { QV.q = String(v || ''); clearTimeout(QV.t); QV.t = setTimeout(function () { w.adRender(); var e = w.$('qrq'); if (e) { e.focus(); e.setSelectionRange(e.value.length, e.value.length); } }, 250); };
  function sheetRows() { var a = all(), rows = []; Object.keys(a).forEach(function (e) { Object.keys(a[e] || {}).forEach(function (ci) { rows.push({ e: e, ci: +ci, r: a[e][ci] }); }); }); return rows; }
  var LAB = { pend: 'Pending', ok: 'Approved', rej: 'Rejected' };
  w.qrExport = function () {
    var rows = [['Submitted', 'Name', 'Email', 'Phone', 'Course', 'Amount (INR)', 'List price', 'Coupon', 'UTR', 'Status', 'Decided', 'City', 'State', 'GSTIN']];
    sheetRows().forEach(function (x) { var r = x.r, b = r.bill || {}, c = w.cf(x.ci); rows.push([r.date || '', b.name || '', x.e, b.phone || '', c ? c.t : (r.t || ''), r.amt, r.list || '', r.cp || '', "'" + r.utr, LAB[r.st] || r.st, r.dt || '', b.city || '', b.state || '', b.gstin || '']); });
    w.csvDl('qr-payments-' + new Date().toISOString().slice(0, 10) + '.csv', rows);
  };
  w.qrDecide = function (k, ok) {
    var row = w.QRROWS[k]; if (!row) return;
    var go = function () {
      var a = all(), r = a[row.e] && a[row.e][row.ci]; if (!r || r.st != 'pend') return;
      var prev = r.st;
      r.st = ok ? 'ok' : 'rej'; r.dt = new Date().toLocaleDateString('en-IN');
      w.sv(K, a);
      if (ok) grant(row.e, row.ci, r);
      if (r.id && sbReady() && cloud().staff) {
        w.sbGet(function (c) {
          c.from('payment_requests').update({ status: ok ? 'approved' : 'rejected' }).eq('id', r.id).then(function (res) {
            if (!res.error) return;
            var b = all(); if (b[row.e] && b[row.e][row.ci]) { b[row.e][row.ci].st = prev; w.sv(K, b); }
            if (w.payErr) w.payErr('qr-review', res.error.message);
            w.sw({ icon: 'error', title: 'Not saved', text: 'Could not update this payment on the server: ' + res.error.message });
            w.adRender();
          });
        });
      }
      w.adRender();
    };
    var c = w.cf(row.ci) || { t: 'course' }, r0 = row.r;
    if (w.Swal) {
      w.sw({ icon: ok ? 'question' : 'warning', title: ok ? 'Approve this payment?' : 'Reject this payment?',
        html: (ok ? 'Only approve after you see <b>' + rs(r0.amt) + '</b> with UTR <b>' + w.esc(r0.utr) + '</b> in your bank or UPI app.<br>' + w.esc(c.t) + ' opens for ' + w.esc(row.e) + '.' : 'UTR <b>' + w.esc(r0.utr) + '</b> · ' + w.esc(row.e) + '<br>The learner is asked to check the UTR and pay again.'),
        showCancelButton: true, confirmButtonText: ok ? 'Approve' : 'Reject' }).then(function (x) { if (x && x.isConfirmed) go(); });
    } else go();
  };

  /* ---------- admin tab ---------- */
  w.qrAdmin = function () {
    var every = sheetRows(), n = { all: every.length, pend: 0, ok: 0, rej: 0 }, q = QV.q.trim().toLowerCase();
    every.forEach(function (x) { n[x.r.st] = (n[x.r.st] || 0) + 1; });
    var rows = every.filter(function (x) {
      if (QV.f != 'all' && x.r.st != QV.f) return false;
      if (!q) return true; var b = x.r.bill || {}, c = w.cf(x.ci);
      return [x.e, b.name, b.phone, x.r.utr, c ? c.t : x.r.t].join(' ').toLowerCase().indexOf(q) >= 0;
    });
    var tot = 0; every.forEach(function (x) { if (x.r.st == 'ok') tot += +x.r.amt || 0; });
    var ord = { pend: 0, rej: 1, ok: 2 };
    rows.sort(function (x, y) { return (ord[x.r.st] - ord[y.r.st]) || ((y.r.ts || 0) - (x.r.ts || 0)); });
    w.QRROWS = rows;
    var lab = { pend: 'Pending', ok: 'Approved', rej: 'Rejected' }, notes = '';
    if (!qrOn()) notes += '<p class="meta" style="margin:8px 0">🔧 Learners do not see the QR yet: add your QR picture in <code>CFG.upi.qr</code> (e.g. <code>/assets/pay-qr.png</code>) or your UPI ID in <code>CFG.upi.id</code> in index.html.</p>';
    if (sbReady() && !cloud().staff) notes += '<p class="meta" style="margin:8px 0">ℹ️ You are using the local admin login, so you only see payments made in this browser. Log in to Admin with your staff email to see and approve learners\' payments from the server.</p>';
    var tr = rows.map(function (x, k) {
      var r = x.r, b = r.bill || {}, c = w.cf(x.ci);
      return '<tr><td>' + w.esc(b.name || x.e) + '<div class="meta" style="font-size:12px">' + w.esc(x.e) + (b.phone ? '<br>📞 ' + w.esc(b.phone) : '') + '</div></td>' +
        '<td>' + w.esc(c ? c.t : (r.t || 'Course ' + x.ci)) + '</td><td><b>' + rs(r.amt) + '</b></td><td><code>' + w.esc(r.utr) + '</code></td><td>' + w.esc(r.date || '') + '</td>' +
        '<td><span class="qst ' + r.st + '">' + (lab[r.st] || r.st) + '</span>' + (r.dt ? '<div class="meta" style="font-size:12px">' + w.esc(r.dt) + '</div>' : '') + '</td>' +
        '<td style="white-space:nowrap">' + (r.st == 'pend' ? '<button class="btn qrb" onclick="qrDecide(' + k + ',1)">Approve</button> <button class="btn o qrb" onclick="qrDecide(' + k + ',0)">Reject</button>' : '') + '</td></tr>';
    });
    var chip = function (f, t) { return '<button type="button" class="chip' + (QV.f == f ? ' on' : '') + '" onclick="qrFilter(\'' + f + '\')">' + t + ' (' + (n[f] || 0) + ')</button>'; };
    var bar = '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:10px 0">' + chip('all', 'All') + chip('pend', '⏳ Pending') + chip('ok', '✓ Approved') + chip('rej', '✕ Rejected') +
      '<input id="qrq" placeholder="Search name, email, phone, UTR…" value="' + w.esc(QV.q) + '" oninput="qrSearch(this.value)" style="flex:1;min-width:200px;margin:0">' +
      '<button type="button" class="btn o qrb" onclick="qrExport()"' + (every.length ? '' : ' disabled') + '>⬇ Export to Excel</button></div>' +
      '<p class="meta" style="margin:0 0 6px">Approved total: <b>' + rs(tot) + '</b></p>';
    return '<div class="card"><div class="jb"><b>QR payments – verification sheet</b><span class="meta">Match each UTR and amount with your bank or UPI app before you approve.</span></div>' + notes + bar +
      '<div class="tw"><table style="width:100%"><thead><tr><th align="left">Learner</th><th align="left">Course</th><th align="left">Amount</th><th align="left">UTR</th><th align="left">Submitted</th><th align="left">Status</th><th></th></tr></thead><tbody>' +
      (tr.length ? tr.join('') : '<tr><td colspan="7" class="meta">' + (every.length ? 'No payments match.' : 'No QR payments yet.') + '</td></tr>') + '</tbody></table></div></div>';
  };

  /* ---------- the backend: payment_requests ---------- */
  function cloudErr(m) {
    m = String(m || '');
    if (/already (been submitted|have a payment)|not available/.test(m)) return m; // the server's own message
    if (/payment_requests_utr/.test(m)) return 'This UTR has already been submitted.';
    if (/payment_requests_open/.test(m)) return 'You already have a payment under verification for this course.';
    if (/does not exist|schema cache|relation/i.test(m)) return 'QR payment cannot be submitted online right now. Please WhatsApp your UTR to 99416 56492.';
    return 'Could not submit the payment: ' + m;
  }
  function cloudInsert(c, r, fin) {
    w.sbGet(function (cl) {
      cl.from('payment_requests').insert({ course: c.i, amount: r.amt, utr: r.utr, bill: r.bill }).single().then(function (res) {
          if (res.error) { if (w.payErr) w.payErr('qr-submit', res.error.message, { course: c.i, amount: r.amt, details: { utr: r.utr } }); fin(cloudErr(res.error.message)); return; }
          r.id = res.data && res.data.id; fin();
        }, function (err) { if (w.payErr) w.payErr('qr-submit', 'Could not reach the server: ' + (err && err.message || err), { course: c.i, amount: r.amt }); fin('Could not reach the server. Check your internet connection and try again.'); });
    });
  }
  function fromRow(x, old) {
    return { id: x.id, utr: x.utr, amt: +x.amount, list: (old && old.list) || +x.amount, cp: (old && old.cp) || '', t: x.course_title,
      date: new Date(x.created_at).toLocaleDateString('en-IN'), ts: Date.parse(x.created_at) || 0,
      st: x.status == 'approved' ? 'ok' : x.status == 'rejected' ? 'rej' : 'pend', note: x.note || '',
      dt: x.decided_at ? new Date(x.decided_at).toLocaleDateString('en-IN') : '', bill: x.bill || {} };
  }
  // learner: called by cloud-sync after sign-in. Approved payments become enrollments.
  w.qrPull = function (cl, uid, e) {
    cl.from('payment_requests').select().eq('user_id', uid).order('created_at', { ascending: true }).then(function (res) {
      if (res.error || !res.data || me() !== e) return;
      w.qrApply(e, res.data);
      if (w.US && w.US.role != 'a' && w.location.hash == '#learn' && w.renderLearn) w.renderLearn();
    }, function () {});
  };
  w.qrApply = function (e, rows) {
      // the server's requests only; a request typed here that never reached the server (no id) is kept
      var a = all(), old = a[e] || {}, m = a[e] = {}, got = [];
      Object.keys(old).forEach(function (k) { if (old[k] && !old[k].id) m[k] = old[k]; });
      rows.forEach(function (x) { m[x.course] = fromRow(x, m[x.course]); got.push(x.course); });
      w.sv(K, a);
      got.forEach(function (ci) { if (m[ci].st == 'ok') grant(e, ci, m[ci]); });
  };
  // staff: every learner's requests for the admin tab
  w.qrStaff = function (cl) {
    cl.from('payment_requests').select().order('created_at', { ascending: false }).limit(1000).then(function (res) {
      if (res.error || !res.data) return;
      w.qrApplyStaff(res.data);
      if (w.US && w.US.role == 'a' && w.AT == 'qr' && w.adRender) w.adRender();
    }, function () {});
  };
  w.qrApplyStaff = function (rows) {
      // the server's list only: old requests kept in this browser (deleted accounts, sample data) are dropped
      var old = all(), a = {};
      rows.slice().reverse().forEach(function (x) { var e = String(x.email || '').toLowerCase(); a[e] = a[e] || {}; a[e][x.course] = fromRow(x, (old[e] || {})[x.course]); });
      w.sv(K, a);
  };
})(window);
