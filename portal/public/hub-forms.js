/* ingage EduTech – public Career Hub forms
 *   #college-registration  College Registration: step 1 of College Registration → Fee Payment → Career Readiness;
 *                          saved by the server in MongoDB collegeRegistrations (POST /api/college-registrations)
 *   #career-readiness      Career Readiness Challenge: 5 steps, 24 questions, score out of 125 and a 90-day plan
 *   #register              Course fee payment details + receipt (career-hub.js)
 * Answers are saved on this website only (no other portal): Admin → College registrations / Career Readiness /
 * Registrations shows them, and Admin → Form links gives the three links to share with students and colleges.
 * With CFG.sheet.url set (a Google Apps Script web app, see google-apps-script/Code.gs) each answer is also added to a
 * Google Sheet, and payment receipts are stored in Google Drive.
 */
(function (w) {
  'use strict';
  var d = w.document;
  function $(i) { return d.getElementById(i); }
  function esc(s) { return w.esc ? w.esc(s) : String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function sw(o) { return w.sw ? w.sw(o) : (w.alert(o.title + (o.text ? '\n' + o.text : '')), Promise.resolve({})); }
  function into(el, at) { if (el && typeof el.scrollIntoView == 'function') el.scrollIntoView({ block: at || 'start', behavior: 'smooth' }); }
  /* Inside the website (the portal runs in an iframe) scrollIntoView also scrolls the website page itself, which pulled
   * the site footer up over the forms. In a frame, scroll only this page (and any scroll box inside it). */
  if (w.parent && w.parent !== w && w.Element && !w.Element.prototype.scrollIntoView.__frameSafe) {
    var frameScroll = function (o) {
      var el = this, b = o === false ? 'end' : (o && typeof o == 'object' && o.block) || 'start', sm = o && typeof o == 'object' && o.behavior == 'smooth' ? 'smooth' : 'auto';
      var r = el.getBoundingClientRect(), hd = 0, top;
      for (var p = el.parentElement; p && p !== d.body && p !== d.documentElement; p = p.parentElement) {
        var cs = w.getComputedStyle(p);
        if (/(auto|scroll)/.test(cs.overflowY) && p.scrollHeight > p.clientHeight + 1) {
          var pr = p.getBoundingClientRect();
          top = p.scrollTop + r.top - pr.top - (b == 'center' ? (p.clientHeight - r.height) / 2 : b == 'end' ? p.clientHeight - r.height : 12);
          if (p.scrollTo) p.scrollTo({ top: Math.max(0, top), behavior: sm }); else p.scrollTop = Math.max(0, top);
          return;
        }
      }
      var h = d.querySelector('body>header,.nav'); if (h) { var hs = w.getComputedStyle(h); if (hs.display != 'none' && /(fixed|sticky)/.test(hs.position)) hd = h.getBoundingClientRect().height; }
      top = w.scrollY + r.top - (b == 'center' ? (w.innerHeight - r.height) / 2 : b == 'end' ? w.innerHeight - r.height : hd + 12);
      w.scrollTo({ top: Math.max(0, top), behavior: sm });
    };
    frameScroll.__frameSafe = true;
    w.Element.prototype.scrollIntoView = frameScroll;
  }
  var EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/, PHONE = /^\+?[0-9][0-9\s-]{7,16}$/;

  /* ---------- Google Sheet + Drive (Apps Script web app) ---------- */
  function cfg() { return (w.CFG && w.CFG.sheet) || {}; }
  w.sheetOn = function () { return /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(String(cfg().url || '').trim()); };
  function readFile(file, cb) {
    if (file.size > 5 * 1024 * 1024) return cb('The receipt must be 5 MB or smaller.');
    if (!/^(image\/|application\/pdf$)/.test(file.type || '')) return cb('Upload a picture (screenshot) or a PDF.');
    var r = new w.FileReader();
    r.onload = function () { var s = String(r.result || ''); cb(null, { name: file.name, type: file.type, data: s.slice(s.indexOf(',') + 1) }); };
    r.onerror = function () { cb('Could not read the file. Please choose it again.'); };
    r.readAsDataURL(file);
  }
  w.fileRead = readFile;
  // send one answer (and an optional file) to the Google Sheet; cb(error, { fileUrl })
  w.sheetSend = function (kind, data, file, cb) {
    if (!w.sheetOn()) return cb(null, {});
    var go = function (f) {
      // text/plain keeps this a "simple" request, which Apps Script accepts from any site
      w.fetch(String(cfg().url).trim(), { method: 'POST', body: JSON.stringify({ kind: kind, data: data, file: f || null }) })
        .then(function (r) { return r.json(); })
        .then(function (j) { if (j && j.ok) cb(null, j); else cb((j && j.error) || 'The Google Sheet did not accept the form.'); },
          function () { cb('Could not reach the Google Sheet. Check your internet connection and try again.'); });
    };
    if (!file) return go(null);
    readFile(file, function (e, f) { if (e) cb(e); else go(f); });
  };
  /* ---------- saving ----------
   * Every answer is saved on this website only: server collection hub_records (Admin → College registrations /
   * Career Readiness / Registrations), plus a row in the Google Sheet when CFG.sheet.url is set.
   * The answer counts as received when either of them accepted it. */
  function submit(kind, data, btn, label, done) {
    var reset = function () { btn.disabled = false; btn.textContent = label; };
    var fail = function (m) { reset(); sw({ icon: 'error', title: 'Could not submit', text: m + ' You can also WhatsApp us on 99416 56492.' }); };
    btn.disabled = true; btn.textContent = 'Submitting…';
    data.submittedAt = new Date().toISOString();
    w.sheetSend(kind, data, null, function (e1) {
      var inSheet = !e1 && w.sheetOn();
      if (!w.hubSave) { if (e1) return fail(e1); reset(); return done(); }
      w.hubSave(kind, data, function (e2) {
        if (e2 && !inSheet) return fail(e2 === 'No connection. Please try again.' ? 'No connection. Please check your internet and try again.' : 'Your answers could not be saved. ' + (/\.$/.test(e2) ? e2 : e2 + '.'));
        reset(); done();
      });
    });
  }

  /* ---------- pages ---------- */
  function section(id, html) {
    if ($(id)) return $(id);
    var host = $('courses') && $('courses').parentNode; if (!host) return null;
    var s = d.createElement('section'); s.className = 'v fxpage'; s.id = id; s.innerHTML = html;
    host.insertBefore(s, $('courses').nextSibling);
    return s;
  }
  var q = function (n, lab, inner, req, help, bad) { return '<fieldset class="fxq' + (bad ? ' bad' : '') + '"><legend><span class="fxn">' + n + '</span>' + lab + (req ? ' <i>*</i>' : '') + '</legend>' + (help ? '<p class="fxh">' + help + '</p>' : '') + inner + '</fieldset>'; };
  var radios = function (name, opts, val) { return '<div class="fxopts">' + opts.map(function (o) { var v = typeof o == 'string' ? o : o[0], l = typeof o == 'string' ? o : o[1]; return '<label class="fxpick"><input type="radio" name="' + name + '" value="' + esc(v) + '"' + (val === v ? ' checked' : '') + '><span>' + esc(l) + '</span></label>'; }).join('') + '</div>'; };
  var checks = function (name, opts, vals) { return '<div class="fxopts">' + opts.map(function (o) { return '<label class="fxpick"><input type="checkbox" name="' + name + '" value="' + esc(o) + '"' + ((vals || []).indexOf(o) > -1 ? ' checked' : '') + '><span>' + esc(o) + '</span></label>'; }).join('') + '</div>'; };
  var val = function (name) { var e = d.querySelector('input[name="' + name + '"]:checked'); return e ? e.value : ''; };
  var vals = function (name) { return Array.prototype.map.call(d.querySelectorAll('input[name="' + name + '"]:checked'), function (e) { return e.value; }); };
  var txt = function (id) { return String(($(id) || {}).value || '').trim(); };

  /* ===== College registration =====
   * Step 1 of College Registration → Fee Payment → Career Readiness. The server checks every field and saves it in
   * MongoDB "collegeRegistrations" (POST /api/college-registrations); Admin → College registrations lists it. The
   * choices are the server's (GET /api/college-registrations/options); these copies show until they arrive. */
  var CRO = {
    institutionTypes: ['Engineering College', 'Arts & Science College', 'Polytechnic College', 'University', 'Management / Business School', 'Medical / Paramedical College', 'School', 'Other'],
    studentCounts: ['Below 100', '100 – 250', '251 – 500', '501 – 1000', 'Above 1000'],
    trainingInterests: ['Internship Programme 2026–27', 'Career Readiness Programme', 'AI & Data Science', 'Full Stack Development', 'Cloud & DevOps',
      'Cyber Security', 'Embedded Systems & IoT', 'Industry 4.0 & Robotics', 'PCB & VLSI Design', 'Other']
  };
  var CRMOBILE = /^(?:\+?91|0)?[6-9]\d{9}$/;
  var ICO = {
    bank: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10h18M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 21h18M12 3 3 8h18z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m3.5 6.5 8.5 6 8.5-6" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    user: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
    rocket: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 15c-1.5 1.5-2 5-2 5s3.5-.5 5-2m6-12c3-3 7-3 7-3s0 4-3 7l-6 6-4-4zM9 11l-4-1 3-3h4M13 15l1 4 3-3v-4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
    case: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 12h18" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    hands: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m11 17 2 2a1.4 1.4 0 0 0 2-2m-2-2 2.5 2.5a1.4 1.4 0 0 0 2-2l-3.9-3.9a2 2 0 0 0-2.8 0l-.9.9a1.4 1.4 0 0 1-2-2l2.8-2.8a3.7 3.7 0 0 1 4.6-.5l.5.3a3 3 0 0 0 2.1.4L21 7v8l-2 1M3 7l2.2.4M3 15l6 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
    target: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/></svg>',
    receipt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    shield: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="m8.5 12 2.5 2.5 4.5-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 7v5l3 2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    chart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V10m6 10V4m6 16v-7m4 7H3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };
  var CRS = { a: {}, bad: {}, done: null, step: 0 };
  /* The look of the three public form pages (College Registration, Fee Payment, Career Readiness): one card with an
   * info panel on the left and the form on the right. crxSide(icon, title, text, [[icon, point] …]) is the panel;
   * crxPage(id, side, title, sub, bodyId) makes the page and leaves #bodyId for the form. */
  function crxSide(ico, title, text, points) {
    return '<aside class="crx-side"><div class="crx-big">' + ICO[ico] + '</div><h3>' + title + '</h3><p>' + text + '</p>' +
      '<ul>' + points.map(function (x) { return '<li>' + ICO[x[0]] + x[1] + '</li>'; }).join('') + '</ul></aside>';
  }
  function crxPage(id, side, title, sub, bodyId) {
    return section(id, '<div class="crx"><div class="crx-w"><div class="crx-card">' + side + '<div class="crx-main"><h2>' + title + '</h2><p class="crx-sub">' + sub + '</p>' +
      '<div class="crx-body" id="' + bodyId + '"></div></div></div></div></div>');
  }
  w.crxSide = crxSide; w.crxPage = crxPage;
  // Fee Payment (#register) is made by career-hub.js, which loads first: give it the same panel
  w.feeSide = function () { return crxSide('receipt', 'Pay Your Course Fee', 'Paid the course fee? Send the payment details and receipt. Our team verifies it, then you log in with the same email.', [['shield', 'Secure payment'], ['clock', 'Quick verification'], ['mail', 'Log in with your email']]); };
  (function () { var c = d.querySelector('#register .crx-card'); if (c && !c.querySelector('.crx-side')) c.insertAdjacentHTML('afterbegin', w.feeSide()); })();
  var COLLEGE_SIDE = function () { return crxSide('bank', 'Let’s Get Started!', 'Register your college and explore the best learning opportunities with InGage EduTech.', [['rocket', 'Skill Development'], ['case', 'Career Support'], ['hands', 'Industry Partnerships']]); };
  function collegePage() {
    section('college-registration', '<div class="crx"><div class="crx-w"><div class="crx-card" id="crf"></div></div></div>');
  }
  function crField(id, key, label, inner, wide) {
    var b = CRS.bad[key];
    return '<div class="crx-f' + (b ? ' bad' : '') + (wide ? ' wide' : '') + '"><label for="' + id + '">' + label + ' <i aria-hidden="true">*</i></label>' + inner +
      '<p class="crx-err" id="' + id + '_e"' + (b ? '' : ' hidden') + '>' + esc(b || '') + '</p></div>';
  }
  function crInput(id, key, ico, type, ph, ac, max) {
    return '<div class="crx-in">' + ICO[ico] + '<input id="' + id + '" type="' + type + '" placeholder="' + esc(ph) + '" autocomplete="' + ac + '" maxlength="' + max + '" value="' + esc(CRS.a[key] || '') + '"' +
      (CRS.bad[key] ? ' aria-invalid="true"' : '') + ' aria-describedby="' + id + '_e" required></div>';
  }
  function crSelect(id, key, ph, list) {
    return '<div class="crx-sel"><select id="' + id + '"' + (CRS.bad[key] ? ' aria-invalid="true"' : '') + ' aria-describedby="' + id + '_e" required><option value="">' + esc(ph) + '</option>' +
      list.map(function (o) { return '<option' + (CRS.a[key] === o ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select></div>';
  }
  function collegeForm() {
    var f = $('crf'); if (!f) return;
    var side = COLLEGE_SIDE();
    if (CRS.done) {
      var r = CRS.done;
      f.innerHTML = side + '<div class="crx-main crx-done"><div class="crx-tick" aria-hidden="true">✓</div><h2>Registration received</h2>' +
        '<p><b>' + esc(r.collegeName) + '</b> is registered. Your registration number is <b class="crx-no">' + esc(r.registrationNumber) + '</b>.</p>' +
        '<p class="crx-sub">Our team will contact ' + esc(r.contactPersonName) + ' at ' + esc(r.collegeEmail) + ' soon. Next, complete the fee payment.</p>' +
        '<div class="crx-act"><button type="button" class="crx-ghost" onclick="crAnother()">Register another college</button>' +
        '<button type="button" class="crx-go" onclick="crToPayment()">Next: Proceed to Payment ' + ICO.arrow + '</button></div></div>';
      return;
    }
    f.innerHTML = side + '<form class="crx-main" id="crform" novalidate onsubmit="event.preventDefault();crSubmit(document.getElementById(\'crgo\'))"><h2>College Registration</h2><p class="crx-sub">Tell us about your institution to get started.</p><div class="crx-grid">' +
      crField('cr_c', 'collegeName', 'College Name', crInput('cr_c', 'collegeName', 'bank', 'text', 'Enter college name', 'organization', 200)) +
      crField('cr_e', 'collegeEmail', 'College Email', crInput('cr_e', 'collegeEmail', 'mail', 'email', 'college@domain.com', 'email', 254)) +
      crField('cr_r', 'contactPersonName', 'Contact Person Name', crInput('cr_r', 'contactPersonName', 'user', 'text', 'Enter contact person name', 'name', 120)) +
      crField('cr_p', 'mobileNumber', 'Mobile Number', crInput('cr_p', 'mobileNumber', 'phone', 'tel', '+91 98765 43210', 'tel', 20)) +
      crField('cr_t', 'institutionType', 'Institution Type', crSelect('cr_t', 'institutionType', 'Select Type', CRO.institutionTypes)) +
      crField('cr_n', 'studentCount', 'Number of Students', crSelect('cr_n', 'studentCount', 'Select Number', CRO.studentCounts)) +
      crField('cr_i', 'trainingInterest', 'Course / Training Interest', crSelect('cr_i', 'trainingInterest', 'Select Interest', CRO.trainingInterests)) +
      '</div><div class="crx-foot"><div class="crx-f crx-terms' + (CRS.bad.termsAccepted ? ' bad' : '') + '"><label class="crx-chk"><input type="checkbox" id="cr_ok"' + (CRS.a.termsAccepted ? ' checked' : '') + ' aria-describedby="cr_ok_e">' +
      '<span>I agree to the <a href="/terms-and-conditions" target="_blank" rel="noopener">Terms &amp; Conditions</a> and <a href="/privacy-policy" target="_blank" rel="noopener">Privacy Policy</a></span></label>' +
      '<p class="crx-err" id="cr_ok_e"' + (CRS.bad.termsAccepted ? '' : ' hidden') + '>' + esc(CRS.bad.termsAccepted || '') + '</p></div>' +
      '<button type="submit" class="crx-go" id="crgo">Next: Proceed to Payment ' + ICO.arrow + '</button></div></form>';
    // a corrected field loses its red mark at once
    Array.prototype.forEach.call(f.querySelectorAll('input,select'), function (el) {
      el.addEventListener(el.tagName == 'SELECT' || el.type == 'checkbox' ? 'change' : 'input', function () {
        var box = el.closest('.crx-f'); if (!box || !box.classList.contains('bad')) return;
        crRead(); var k = crCheck()[KEY[el.id]]; if (!k) { box.classList.remove('bad'); el.removeAttribute('aria-invalid'); var e = $(el.id + '_e'); if (e) e.hidden = true; }
      });
    });
  }
  var KEY = { cr_c: 'collegeName', cr_e: 'collegeEmail', cr_r: 'contactPersonName', cr_p: 'mobileNumber', cr_t: 'institutionType', cr_n: 'studentCount', cr_i: 'trainingInterest', cr_ok: 'termsAccepted' };
  function crRead() {
    Object.keys(KEY).forEach(function (id) { var e = $(id); if (e) CRS.a[KEY[id]] = id == 'cr_ok' ? !!e.checked : String(e.value || '').replace(/\s+/g, ' ').trim(); });
    return CRS.a;
  }
  // the same checks as the server (services/college-registration.service.js)
  function crCheck() {
    var a = CRS.a, b = {}, name = /^[A-Za-z\u00C0-\u024F\u0B80-\u0BFF][A-Za-z0-9\u00C0-\u024F\u0B80-\u0BFF .,'&()/-]*$/;
    if (!a.collegeName || a.collegeName.length < 3 || !name.test(a.collegeName)) b.collegeName = 'Please enter the full name of your college.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(a.collegeEmail || '')) b.collegeEmail = 'Please enter a valid email address for the college.';
    if (!a.contactPersonName || a.contactPersonName.length < 2 || !name.test(a.contactPersonName)) b.contactPersonName = 'Please enter the contact person\'s name.';
    if (!CRMOBILE.test(String(a.mobileNumber || '').replace(/[\s()-]/g, ''))) b.mobileNumber = 'Please enter a 10-digit mobile number, like 98765 43210.';
    if (CRO.institutionTypes.indexOf(a.institutionType) < 0) b.institutionType = 'Please choose the type of institution.';
    if (CRO.studentCounts.indexOf(a.studentCount) < 0) b.studentCount = 'Please choose the number of students.';
    if (CRO.trainingInterests.indexOf(a.trainingInterest) < 0) b.trainingInterest = 'Please choose a course or training interest.';
    if (!a.termsAccepted) b.termsAccepted = 'Please agree to the Terms & Conditions and Privacy Policy.';
    return b;
  }
  function crShowBad(b) {
    CRS.bad = b; collegeForm();
    var first = d.querySelector('#crf .crx-f.bad input,#crf .crx-f.bad select');
    if (first) { into(first.closest('.crx-f'), 'center'); try { first.focus({ preventScroll: true }); } catch (e) { /* old browser */ } }
  }
  w.crSubmit = function (btn) {
    crRead();
    var b = crCheck();
    if (Object.keys(b).length) return crShowBad(b);
    CRS.bad = {};
    var label = btn.innerHTML, reset = function () { btn.disabled = false; btn.innerHTML = label; };
    btn.disabled = true; btn.textContent = 'Saving…';
    var body = { collegeName: CRS.a.collegeName, collegeEmail: CRS.a.collegeEmail, contactPersonName: CRS.a.contactPersonName, mobileNumber: CRS.a.mobileNumber,
      institutionType: CRS.a.institutionType, studentCount: CRS.a.studentCount, trainingInterest: CRS.a.trainingInterest, termsAccepted: true };
    var ok = function (r) {
      CRS.done = r; collegeForm(); into($('crf'));
      sw({ icon: 'success', title: 'Registration submitted 🎉', html: '<b>' + esc(r.collegeName) + '</b> is registered' + (/^CR-/.test(r.registrationNumber || '') ? ' (no. <b>' + esc(r.registrationNumber) + '</b>)' : '') + '. Next: the fee payment.', confirmButtonText: 'OK' });
    };
    if (!(w.sbOn && w.sbOn())) { // no backend (demo): kept in this browser, as the other forms
      return submit('college', { college: body.collegeName, rep: body.contactPersonName, email: body.collegeEmail, phone: body.mobileNumber, institutionType: body.institutionType,
        students: body.studentCount, interest: body.trainingInterest, source: 'College registration form' }, btn, label, function () {
        btn.innerHTML = label; ok({ collegeName: body.collegeName, contactPersonName: body.contactPersonName, collegeEmail: body.collegeEmail, registrationNumber: 'saved in this browser' });
      });
    }
    w.sbGet(function (c) {
      c.colleges.register(body).then(function (r) {
        if (r && r.error) {
          reset();
          if (r.error.fields) return crShowBad(r.error.fields);
          var m = r.error.status === 0 ? 'Could not reach the server. Check your internet connection and try again.' : r.error.message;
          return sw({ icon: 'error', title: 'Could not register', text: m + ' You can also WhatsApp us on 99416 56492.', confirmButtonText: 'OK' });
        }
        ok(r.data);
      }, function () { reset(); sw({ icon: 'error', title: 'Could not register', text: 'Could not reach the server. Please try again.', confirmButtonText: 'OK' }); });
    });
  };
  w.crAnother = function () { CRS = { a: {}, bad: {}, done: null }; collegeForm(); into($('crf')); };
  // step 2: the fee payment form, with the college filled in
  w.crToPayment = function () {
    var r = CRS.done || {};
    w.location.hash = '#register';
    var fill = function (n) { var e = $('rg_co'); if (e) { if (!e.value) e.value = r.collegeName || ''; var em = $('rg_e'); if (em && !em.value && r.collegeEmail) em.value = r.collegeEmail; } else if (n < 20) setTimeout(function () { fill(n + 1); }, 100); };
    fill(0);
  };
  function crOptions() {
    if (crOptions.done || w.location.hash != '#college-registration' || !(w.sbOn && w.sbOn() && w.sbGet)) return;
    crOptions.done = 1;
    w.sbGet(function (c) {
      if (!c.colleges) return;
      c.colleges.options().then(function (r) {
        var o = r && r.data; if (!o || !Array.isArray(o.institutionTypes) || !o.institutionTypes.length) return;
        CRO = { institutionTypes: o.institutionTypes, studentCounts: o.studentCounts, trainingInterests: o.trainingInterests };
        if ($('crform')) { crRead(); collegeForm(); }
      }, function () { /* the copies above stay */ });
    });
  }

  /* ===== Career Readiness Challenge ===== */
  var RATE = [
    ['ratingIndustry', 'Industry readiness', 'How ready are you currently for the industry?', 'Rate your current level of industry readiness based on what you can actually do today—not where you want to be. Do you have the necessary skills that the job role demands?'],
    ['ratingTechnical', 'Technical', 'Rate your Technical Readiness', 'How confident are you with the technical and practical skills related to your field of study or career goal? Examples: Programming, engineering concepts, data analysis, cloud technologies, electronics, design tools, domain-specific software, etc.'],
    ['ratingAi', 'AI', 'Rate your AI Readiness', 'How confident are you in understanding and using AI as part of your academic or professional work? Examples: Google AI Studio, Machine Learning, prompt engineering, NotebookLM, building AI applications, or applying AI to your domain.'],
    ['ratingDigital', 'Digital skills', 'Rate your Digital Skills', 'How confidently can you use digital tools and technologies required during your study and for your employability? Examples: Cloud platforms, productivity tools, collaboration platforms, data tools, digital applications, software tools.'],
    ['ratingCommunication', 'Communication', 'Rate your Communication Skills', 'How confidently can you communicate your ideas with others in academic or professional situations? Examples: AI-based presentations, explaining a technical concept using AI, interviews, professional emails, discussions, teamwork.'],
    ['ratingProblemSolving', 'Problem solving', 'Rate your Problem-Solving Ability', 'How confidently can you understand a problem, identify possible solutions, and apply your knowledge to solve it? Examples: Debugging code, solving engineering problems, analysing data, identifying causes, developing solutions.'],
    ['ratingWorkplace', 'Workplace', 'Rate your Workplace Readiness', 'How prepared are you to work effectively in a professional environment? Examples: Teamwork, professionalism, meeting deadlines, responsibility, adaptability, colleagues, feedback.'],
    ['ratingCertification', 'Certification', 'Rate your Global Certification Readiness', 'How prepared are you to pursue and demonstrate a globally recognised professional certification related to your career goal?'],
    ['ratingStrongestArea', 'Strongest area', 'What is your strongest career-readiness area?', 'Based on your self-assessment above, rate the area where you currently feel most confident.']];
  var DOMAINS = ['Artificial Intelligence & Machine Learning', 'Data Analytics & Data Science', 'Cloud Computing', 'Cybersecurity', 'Software Development & Programming', 'Web & Mobile Application Development',
    'Internet of Things (IoT) & Industrial IoT', 'Robotics & Automation', 'Electronics & Embedded Systems', 'AR / VR / XR & Metaverse', '3D Modelling & Digital Design', 'Digital Marketing & E-Commerce',
    'Finance & FinTech', 'Business & Management', 'Healthcare & HealthTech', 'Manufacturing & Industry 4.0 / 5.0', 'Automotive & Mobility', 'Education & EdTech', 'Media, Animation & Creative Technology',
    'Research & Innovation', 'Consulting & Professional Services', 'Government / Public Sector', 'Entrepreneurship / Startup', 'Not Sure Yet'];
  var ASSETS = ['Knowledge', 'Skills', 'Proof', 'Credential', 'Experience'];
  var CAND = [['A', 'Candidate A: "I know Cloud."'], ['B', 'Candidate B: "I know Cloud" + Project + Demonstrated Skills + Relevant Credential']];
  var SUPPORT = ['Faculty mentor', 'Industry professional', 'Alumni', 'Certification mentor', 'Peer group', 'Other'];
  var PLAN = [['skill30', 'What skill will you build in the next 30 days?'], ['project60', 'What project will you create in the next 60 days?'],
    ['credential90', 'What certification, portfolio, or industry experience will you pursue in the next 90 days?'], ['action7', 'What is the first action you will take within the next 7 days?']];
  var STEPS = [['Your details', 'Start with a few basics.'], ['Readiness', 'Be honest: rate what you can do today, not where you want to be.'], ['Direction', 'Where do you want to be in three years?'],
    ['Career assets', 'Knowledge, skills, proof, credential, experience: what do you have, and what do you need?'], ['Action plan', 'Turn it into action across the next 7, 30, 60 and 90 days.']];
  var CR = { step: 0, a: {}, bad: {} };
  w.CRQ = { RATE: RATE, STEPS: STEPS, MAX: 125 };
  // score (same as the Career Hub): each of the 9 ratings 1–3 = 5, 4–5 = 10 (90); each career asset chosen = 10 (20); candidate B = 15, A = 5. Max 125.
  function score(a) {
    var s = 0;
    RATE.forEach(function (r) { var v = +a[r[0]] || 0; if (v) s += v >= 4 ? 10 : 5; });
    if (a.strongestAsset) s += 10;
    if (a.urgentAsset) s += 10;
    if (a.candidate) s += a.candidate == 'B' ? 15 : 5;
    return s;
  }
  w.crScore = score;
  function readinessPage() {
    crxPage('career-readiness', crxSide('target', 'Get Industry Ready!', 'Build the skills, earn global certifications and know where you stand today.', [['clock', '5 quick steps'], ['chart', 'Score out of 125'], ['rocket', 'Your 90-day plan']]),
      'Career Readiness Challenge', 'Get to know where you stand today &amp; set your career plan for the next 90 days.', 'crc');
  }
  function keep() { // remember what is on screen before re-drawing
    var a = CR.a;
    ['name', 'email', 'mobile', 'gap', 'role', 'domain', 'skill30', 'project60', 'credential90', 'action7'].forEach(function (k) { var e = $('crq_' + k); if (e) a[k] = String(e.value || '').trim(); });
    RATE.forEach(function (r) { var v = val('crq_' + r[0]); if (v) a[r[0]] = +v; });
    ['degree', 'strongestAsset', 'urgentAsset', 'candidate'].forEach(function (k) { if (d.querySelector('input[name="crq_' + k + '"]')) a[k] = val('crq_' + k); });
    if (d.querySelector('input[name="crq_support"]')) a.support = vals('crq_support');
  }
  function stepHtml() {
    var a = CR.a, b = CR.bad, n = 0, t = function (k, ph, rows) { return rows ? '<textarea id="crq_' + k + '" rows="' + rows + '" maxlength="1000"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + '>' + esc(a[k] || '') + '</textarea>' : '<input id="crq_' + k + '" value="' + esc(a[k] || '') + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + '>'; };
    switch (CR.step) {
      case 0: return q(1, 'Name of the student', t('name').replace('<input', '<input autocomplete="name" maxlength="100"'), 1, '', b.name) +
        q(2, 'Mail ID', t('email').replace('<input', '<input type="email" autocomplete="email" maxlength="255"'), 1, '', b.email) +
        q(3, 'Mobile no', t('mobile', '+919876543210').replace('<input', '<input type="tel" autocomplete="tel"'), 1, '', b.mobile);
      case 1: n = 4;
        return q(4, 'Do you believe your degree alone will get you the career you want?', radios('crq_degree', ['Yes', 'No'], a.degree), 1, '', b.degree) +
          RATE.map(function (r, i) { return q(5 + i, r[2], '<div class="fxscale">' + [1, 2, 3, 4, 5].map(function (v) { return '<label><input type="radio" name="crq_' + r[0] + '" value="' + v + '"' + (+a[r[0]] === v ? ' checked' : '') + '><span>' + v + '</span></label>'; }).join('') + '</div><div class="fxends"><span>1 · Needs significant improvement</span><span>5 · Industry ready</span></div>', 1, r[3], b[r[0]]); }).join('');
      case 2: return q(14, 'What is your biggest gap between where you are today and where you want to be in 3 years?', t('gap', '', 4), 0) +
        q(15, 'In 3 years, what kind of professional do you want to become?', t('role', '', 4), 0) +
        q(16, 'Which industry or domain do you want to work in?', '<select id="crq_domain"><option value="">Choose a domain…</option>' + DOMAINS.map(function (x) { return '<option' + (a.domain == x ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select>', 1, '', b.domain);
      case 3: return q(17, 'Which career asset do you currently have the strongest evidence for?', radios('crq_strongestAsset', ASSETS, a.strongestAsset), 0) +
        q(18, 'Which career asset do you need to build most urgently?', radios('crq_urgentAsset', ASSETS, a.urgentAsset), 0) +
        q(19, 'If you were an employer, which candidate would give you more evidence of capability?', radios('crq_candidate', CAND, a.candidate), 0);
      default: return PLAN.map(function (p, i) { return q(20 + i, p[1], t(p[0], '', 3), 1, '', b[p[0]]); }).join('') +
        q(24, 'Who can support you in your career journey?', checks('crq_support', SUPPORT, a.support), 1, 'Pick at least one.', b.support);
    }
  }
  function crDraw() {
    var c = $('crc'); if (!c) return;
    if (CR.done) return resultHtml(c);
    c.innerHTML = '<ol class="fxsteps" aria-label="Progress">' + STEPS.map(function (s, i) { return '<li class="' + (i < CR.step ? 'done' : i == CR.step ? 'fxcur' : '') + '"><span>' + (i < CR.step ? '✓' : i + 1) + '</span><b>' + s[0] + '</b></li>'; }).join('') + '</ol>' +
      '<p class="fxstep">Step ' + (CR.step + 1) + ' of ' + STEPS.length + '</p><h3 class="fxsh">' + STEPS[CR.step][0] + '</h3><p class="meta" style="margin:0 0 16px">' + STEPS[CR.step][1] + '</p>' +
      '<div class="fxstack">' + stepHtml() + '</div><div class="fxact">' + (CR.step ? '<button type="button" class="btn o" onclick="crBack()">← Back</button>' : '<span></span>') +
      '<button type="button" class="btn fxsub" id="crnext" onclick="crNext(this)">' + (CR.step < STEPS.length - 1 ? 'Continue →' : 'Submit assessment →') + '</button></div>';
  }
  function check() {
    var a = CR.a, b = {};
    if (CR.step == 0) { b.name = !a.name; b.email = !EMAIL.test(a.email || ''); b.mobile = !/^\+?[0-9]{8,15}$/.test(String(a.mobile || '').replace(/[\s-]/g, '')); }
    if (CR.step == 1) { b.degree = !a.degree; RATE.forEach(function (r) { b[r[0]] = !a[r[0]]; }); }
    if (CR.step == 2) b.domain = !a.domain;
    if (CR.step == 4) { PLAN.forEach(function (p) { b[p[0]] = !a[p[0]]; }); b.support = !(a.support && a.support.length); }
    Object.keys(b).forEach(function (k) { if (!b[k]) delete b[k]; });
    CR.bad = b; return !Object.keys(b).length;
  }
  w.crBack = function () { keep(); CR.bad = {}; CR.step = Math.max(0, CR.step - 1); crDraw(); top(); };
  w.crNext = function (btn) {
    keep();
    if (!check()) { crDraw(); var e = d.querySelector('#crc .fxq.bad'), n = Object.keys(CR.bad).length; into(e, 'center'); sw({ icon: 'warning', title: 'Please answer every required question', text: n + ' question' + (n > 1 ? 's need' : ' needs') + ' an answer (marked in red).', confirmButtonText: 'OK' }); return; }
    if (CR.step < STEPS.length - 1) { CR.step++; crDraw(); top(); return; }
    var a = CR.a, s = score(a), data = { name: a.name, email: a.email, phone: a.mobile, domain: a.domain, score: s, total: 125, degreeAloneEnough: a.degree,
      biggestGap: a.gap || '', futureRole: a.role || '', strongestAsset: a.strongestAsset || '', urgentAsset: a.urgentAsset || '', candidateChoice: a.candidate || '',
      skillIn30Days: a.skill30, projectIn60Days: a.project60, credentialIn90Days: a.credential90, firstActionIn7Days: a.action7, supportSources: (a.support || []).join(', '), source: 'Career Readiness Challenge' };
    RATE.forEach(function (r) { data[r[0]] = a[r[0]]; });
    submit('readiness', data, btn, 'Submit assessment →', function () {
      CR.done = { score: s, max: 125 }; crDraw(); top();
      sw({ icon: 'success', title: 'Assessment submitted 🎉', html: 'Your Career Readiness score: <b>' + s + ' / 125</b>', confirmButtonText: 'See my result' });
    });
  };
  function top() { into($('crc')); }
  function resultHtml(c) {
    var a = CR.a, s = CR.done.score, mx = CR.done.max || 125, pct = Math.round(s / mx * 100), first = String(a.name || '').split(/\s+/)[0];
    c.innerHTML = '<div class="fxres"><div class="fxring" style="--p:' + pct + '" role="img" aria-label="Score ' + s + ' out of ' + mx + '"><div><b>' + s + '</b> <span>out of ' + mx + '</span></div></div>' +
      '<div><h3 class="fxsh">Well done, ' + esc(first) + '! 🎉</h3><p class="meta" style="margin:0">Your score is the sum of your readiness ratings, the career assets you chose and your pick between the two candidates. Ratings of 1–3 earn 5 marks and 4–5 earn 10.</p></div></div>' +
      '<h4 class="fxh4">How you rated yourself</h4><div class="fxbars">' + RATE.map(function (r) { var v = +a[r[0]] || 0; return '<div><span>' + esc(r[1]) + '</span><i><b style="width:' + v * 20 + '%"></b></i><em>' + v + '/5</em></div>'; }).join('') + '</div>' +
      '<h4 class="fxh4">Your action plan</h4><ul class="fxplan">' + [['Within 7 days', a.action7], ['Next 30 days', a.skill30], ['Next 60 days', a.project60], ['Next 90 days', a.credential90]].map(function (p) { return '<li><b>' + p[0] + '</b><span>' + esc(p[1]) + '</span></li>'; }).join('') + '</ul>' +
      '<div class="fxcta"><div><b>Want to level up your skills even more? 🚀</b><p class="meta" style="margin:4px 0 0">Your next big opportunity is one click away.</p></div><a class="btn" href="#courses">Explore courses →</a></div>';
  }
  w.crReset = function () { CR.step = 0; CR.a = {}; CR.bad = {}; CR.done = null; if (w.US && w.US.role != 'a') { CR.a.name = w.US.name || ''; CR.a.email = EMAIL.test(w.US.email || '') ? w.US.email : ''; } crDraw(); };

  /* ---------- styles ---------- */
  var css = '.fxw{max-width:880px}.fxo{margin:0 0 8px;color:#4a7a10;font:800 13px Inter,sans-serif;letter-spacing:.1em;text-transform:uppercase}.fxt{margin:0 0 14px;line-height:1.15}.fxt em{font-style:normal}' +
    '.fxl{color:#3d4a5c;font-size:16.5px;line-height:1.65;margin:0 0 14px;max-width:62ch}.fxcard{margin-top:22px;padding:28px;border-radius:22px;background:#fff}' +
    '.fxph{margin:0 0 18px;font-size:26px}.fxph em{font-style:normal;color:#5f8f1a}' +
    '.fxpath{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(8,1fr);gap:8px;counter-reset:p}.fxpath li{position:relative;display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px;padding:12px 4px;border-radius:16px;background:color-mix(in srgb,var(--c) 7%,#fff)}' +
    '.fxpath li+li:before{content:"›";position:absolute;left:-9px;top:34px;width:16px;height:16px;border-radius:50%;background:#0f1f3d;color:#fff;font:700 12px/15px Inter,sans-serif;z-index:1}' +
    '.fxpi{width:54px;height:54px;border-radius:50%;display:grid;place-items:center;font-size:24px;background:var(--c);box-shadow:0 0 0 5px color-mix(in srgb,var(--c) 18%,#fff)}.fxpn{margin-top:-14px;background:#fff;color:var(--c);border:2px solid var(--c);border-radius:999px;font:800 11px Inter,sans-serif;padding:1px 8px}' +
    '.fxpath b{font-size:12.5px;line-height:1.25;color:#0f1f3d}.fxpath small{font-size:11px;color:#6b7686}' +
    '@media(max-width:900px){.fxpath{grid-template-columns:repeat(4,1fr);row-gap:14px}.fxpath li:nth-child(5):before{display:none}}@media(max-width:520px){.fxpath{grid-template-columns:repeat(2,1fr)}.fxpath li:nth-child(odd):before{display:none}}' +
    '.fxreq{color:#55606e;margin:0 0 18px}.fxreq i,.fxq i{color:#c62828;font-style:normal}' +
    '.fxq{margin:0 0 14px;padding:18px 20px;border:1px solid #e3e8ef;border-radius:16px;background:#fff;min-width:0}.fxq legend,.fxq>label{float:left;width:100%;padding:0;margin:0 0 10px;font-weight:700;font-size:15.5px;color:#0f1f3d;text-transform:none;letter-spacing:0;line-height:1.45}.fxq legend+*,.fxq>label+*{clear:both}' +
    '.fxq.bad{border-color:#e57373;box-shadow:inset 0 4px 0 #fde3e3}.fxq input:not([type=radio]):not([type=checkbox]),.fxq select,.fxq textarea{width:100%;margin:0}' +
    '.fxn{display:inline-grid;place-items:center;min-width:26px;height:26px;padding:0 6px;margin-right:10px;border-radius:8px;background:#eef6e2;color:#3d6b0e;font:800 13px Inter,sans-serif;vertical-align:1px}' +
    '.fxh{clear:both;margin:0 0 12px;color:#6b7686;font-size:14px;line-height:1.55}.fxopts{display:flex;flex-wrap:wrap;gap:8px}' +
    '.fxpick{display:inline-flex;align-items:center;gap:8px;margin:0;padding:9px 14px;border:1.5px solid #dfe5ec;border-radius:12px;cursor:pointer;font:500 14px Inter,sans-serif;color:#1f2d44;text-transform:none;letter-spacing:0;background:#fff}' +
    '.fxpick input{width:auto;margin:0;accent-color:#5f8f1a}.fxpick:has(input:checked){border-color:#7fae2e;background:#f3f9ea}' +
    '.fxother{margin:10px 0 0!important}.fxother[hidden]{display:none!important}.fxfile{display:block;margin:0;padding:16px;border:2px dashed #cfd8e3;border-radius:14px;text-align:center;cursor:pointer;color:#3d4a5c;font-weight:600;text-transform:none;letter-spacing:0}.fxfile:hover{border-color:#7fae2e;background:#f8fbf3}.fxfile input{display:none}.fxq>label.fxfile{float:none;clear:both;width:auto;margin:0;padding:18px 16px;font-size:15px;line-height:1.4}.fxq::after{content:"";display:block;clear:both}' +
    '.fxsub{margin-top:8px}.fxok{padding:16px 18px;margin:0 0 18px;border-radius:14px;background:#e7f6d6;color:#24480a;line-height:1.55}' +
    '.fxsteps{list-style:none;margin:0 0 22px;padding:0;display:grid;grid-template-columns:repeat(5,1fr)}.fxsteps li{position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center}' +
    '.fxsteps li+li:before{content:"";position:absolute;top:15px;right:50%;width:100%;height:2px;background:#e3e8ef}.fxsteps li.done:before,.fxsteps li.fxcur:before{background:#7fae2e}' +
    '.fxsteps span{position:relative;z-index:1;width:32px;height:32px;border-radius:50%;display:grid;place-items:center;font:700 14px Inter,sans-serif;background:#fff;border:2px solid #cfd8e3;color:#6b7686}' +
    '.fxsteps .done span{background:#7fae2e;border-color:#7fae2e;color:#0f1f3d}.fxsteps .fxcur span{border-color:#7fae2e;color:#3d6b0e;box-shadow:0 0 0 4px rgba(127,174,46,.15)}.fxsteps b{font-size:12px;color:#6b7686}.fxsteps .fxcur b{color:#0f1f3d}' +
    '.fxstep{margin:0;color:#6b7686;font-size:13px;font-weight:600}.fxsh{margin:2px 0 4px;font-size:22px}' +
    '.fxscale{display:flex;gap:8px}.fxscale label{flex:1;margin:0}.fxscale input{position:absolute;opacity:0}.fxscale span{display:grid;place-items:center;height:44px;border:1.5px solid #dfe5ec;border-radius:12px;font-weight:800;cursor:pointer;background:#fff}.fxscale input:checked+span{background:#7fae2e;border-color:#7fae2e;color:#0f1f3d}.fxscale input:focus-visible+span{outline:2px solid #0b3272}' +
    '.fxends{display:flex;justify-content:space-between;gap:8px;margin-top:6px;font-size:12px;color:#6b7686}' +
    '.fxact{display:flex;justify-content:space-between;gap:10px;margin-top:8px}' +
    '.fxres{display:flex;gap:22px;align-items:center;flex-wrap:wrap}.fxring{width:150px;height:150px;border-radius:50%;flex:none;display:grid;place-items:center;background:conic-gradient(#7fae2e calc(var(--p)*1%),#e8edf3 0)}' +
    '.fxring>div{width:118px;height:118px;border-radius:50%;background:#fff;display:grid;place-items:center;align-content:center}.fxring b{font-size:36px;line-height:1;color:#0f1f3d}.fxring span{font-size:12px;color:#6b7686}' +
    '.fxh4{margin:26px 0 12px;font-size:16px}.fxbars{display:grid;gap:8px}.fxbars div{display:grid;grid-template-columns:140px 1fr 40px;gap:10px;align-items:center;font-size:14px}.fxbars i{height:10px;border-radius:999px;background:#e8edf3;overflow:hidden}.fxbars i b{display:block;height:100%;background:#7fae2e;border-radius:999px}.fxbars em{font-style:normal;font-weight:700;text-align:right}' +
    '.fxplan{list-style:none;margin:0;padding:0;display:grid;gap:8px}.fxplan li{display:grid;grid-template-columns:120px 1fr;gap:12px;padding:12px 14px;border:1px solid #e3e8ef;border-radius:12px}.fxplan b{color:#3d6b0e}' +
    '.fxcta{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;margin-top:24px;padding:18px 20px;border-radius:16px;background:#0f1f3d;color:#fff}.fxcta .meta{color:#cbd5e1}' +
    '@media(max-width:600px){.fxcard{padding:18px}.fxq{padding:14px}.fxbars div{grid-template-columns:100px 1fr 36px}.fxplan li{grid-template-columns:1fr}.fxsteps b{font-size:10.5px}}';
  try { var st = d.createElement('style'); st.textContent = css; d.head.appendChild(st); } catch (e) { /* no head */ }

  // College Registration (crx-…): the website's navy and green, hero, steps and two-column card
  try { var cs = d.createElement('style'); cs.textContent = "#college-registration,#career-readiness,#register{padding:0!important;background:#f4f7fc}html.emb #college-registration,html.emb #career-readiness,html.emb #register{padding-top:0!important}.crx-body{min-width:0}.crx-body .fxq{margin:0 0 16px;padding:0;border:0;border-radius:0;background:none;box-shadow:none}.crx-body .fxq legend{display:block;width:100%;float:none;margin:0 0 6px;padding:0;font:700 15px Inter,system-ui,sans-serif;color:#0a192f;text-transform:none;letter-spacing:0}.crx-body .fxn{min-width:22px;height:22px;margin-right:8px;border-radius:6px;background:#e8eefa;color:#15428f;font-size:12px}.crx-body .fxq.bad{box-shadow:none}.crx-body .fxq.bad input,.crx-body .fxq.bad select,.crx-body .fxq.bad textarea{border-color:#e11d48!important;background:#fff7f8}.crx-body .fxq input:not([type=radio]):not([type=checkbox]),.crx-body .fxq select,.crx-body .fxq textarea{box-sizing:border-box;min-height:46px;padding:10px 14px;border:1.5px solid #cfd8e6!important;border-radius:10px;background:#fff;font:500 15px Inter,system-ui,sans-serif;color:#0f172a}.crx-body .fxq input:focus,.crx-body .fxq select:focus,.crx-body .fxq textarea:focus{outline:none;border-color:#15428f!important;box-shadow:0 0 0 4px rgba(21,66,143,.12)}.crx-body .fxpick{border-radius:10px}.crx-body .fxpick input{accent-color:#15428f}.crx-body .fxpick:has(input:checked){border-color:#15428f;background:#f1f5fd}.crx-body .fxsteps .done span{background:#15428f;border-color:#15428f;color:#fff}.crx-body .fxsteps .fxcur span{border-color:#15428f;color:#15428f;box-shadow:0 0 0 4px rgba(21,66,143,.15)}.crx-body .btn:not(.o):not(.lk){border-radius:12px;background:linear-gradient(180deg,#1a4fa8,#15428f);color:#fff;box-shadow:0 10px 24px -12px rgba(21,66,143,.8)}.crx-body .btn.o{border-radius:12px;border-color:#cfd8e6;color:#15428f}.crx{padding-top:28px;--nv:#15428f;--nvd:#0f3370;--nvx:#0a192f;--gr:#76b82a;--ln:#dde5f0;--tx:#0f172a;--mu:#475569;font-family:Inter,system-ui,sans-serif;color:var(--tx);padding-bottom:56px}.crx-w{max-width:1180px;margin:0 auto;padding:0 28px}.crx-card{display:grid;grid-template-columns:330px 1fr;gap:34px;background:#fff;border-radius:20px;padding:22px;box-shadow:0 18px 50px -24px rgba(15,51,112,.28);border:1px solid #e7edf6}.crx-side{position:relative;overflow:hidden;border-radius:16px;padding:34px 26px 44px;text-align:center;background:linear-gradient(180deg,#eef3fb,#e4ecf8)}.crx-side:after{content:\"\";position:absolute;left:-10%;right:-10%;bottom:-60px;height:120px;border-radius:50%;background:rgba(21,66,143,.09)}.crx-big{display:inline-grid;place-items:center;width:84px;height:84px;color:var(--nv)}.crx-big svg{width:84px;height:84px}.crx-side h3{margin:14px 0 10px;font-size:26px;font-weight:800;color:var(--nvx)}.crx-side p{margin:0 auto 20px;max-width:270px;font-size:16px;line-height:1.55;color:#334155}.crx-side ul{position:relative;z-index:1;list-style:none;margin:0 auto;padding:0;display:inline-grid;gap:14px;text-align:left}.crx-side li{display:flex;align-items:center;gap:12px;font-size:15.5px;color:#1e293b}.crx-side li svg{width:22px;height:22px;color:var(--nv);flex:none}.crx-main{padding:16px 10px 8px 0;min-width:0}.crx-main h2{margin:0;font-size:clamp(24px,2.6vw,32px);font-weight:800;color:var(--nvx);letter-spacing:-.01em}.crx-sub{margin:4px 0 18px;font-size:17px;color:#334155}.crx-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px 22px}.crx-f{min-width:0}.crx-f.wide{grid-column:1/-1}#college-registration .crx-f>label{display:block;margin:0 0 6px;font-size:15px;font-weight:700;color:var(--nvx);text-transform:none;letter-spacing:0}#college-registration .crx-f>label.crx-chk{display:flex;font-size:15px;font-weight:500;color:#1e293b}.crx-f>label i{color:#e11d48;font-style:normal}.crx-in,.crx-sel{position:relative}.crx-in svg{position:absolute;left:14px;top:50%;width:19px;height:19px;transform:translateY(-50%);color:#334155;pointer-events:none}.crx-in input,.crx-sel select{width:100%;box-sizing:border-box;height:46px;border:1.5px solid #cfd8e6;border-radius:10px;background:#fff;font:500 15px Inter,system-ui,sans-serif;color:var(--tx);transition:border-color .15s,box-shadow .15s}.crx-in input{padding:0 14px 0 48px}.crx-in input::placeholder{color:#64748b}.crx-sel select{appearance:none;-webkit-appearance:none;padding:0 42px 0 18px;cursor:pointer}.crx-sel:after{content:\"\";position:absolute;right:18px;top:50%;width:8px;height:8px;border-right:2px solid #0f172a;border-bottom:2px solid #0f172a;transform:translateY(-70%) rotate(45deg);pointer-events:none}.crx-in input:focus,.crx-sel select:focus{outline:none;border-color:var(--nv);box-shadow:0 0 0 4px rgba(21,66,143,.12)}.crx-f.bad input,.crx-f.bad select{border-color:#e11d48;background:#fff7f8}.crx-err{margin:6px 0 0;font-size:13px;font-weight:600;color:#be123c}.crx-foot{display:flex;align-items:flex-start;justify-content:space-between;gap:18px;flex-wrap:wrap;margin-top:22px}.crx-chk{display:flex;align-items:center;gap:12px;cursor:pointer;font-size:15px;color:#1e293b;font-weight:500!important}.crx-chk input{width:20px;height:20px;margin:0;accent-color:var(--nv);flex:none;cursor:pointer}.crx-chk a{color:var(--nv);font-weight:600;text-decoration:none}.crx-chk a:hover{text-decoration:underline}.crx-go{display:inline-flex;align-items:center;gap:10px;height:48px;padding:0 28px;border:0;border-radius:12px;background:linear-gradient(180deg,#1a4fa8,var(--nv));color:#fff;font:700 16px Inter,system-ui,sans-serif;cursor:pointer;box-shadow:0 10px 24px -12px rgba(21,66,143,.8);transition:transform .15s,box-shadow .15s}.crx-go svg{width:20px;height:20px}.crx-go:hover{transform:translateY(-1px);box-shadow:0 14px 28px -12px rgba(21,66,143,.9)}.crx-go:disabled{opacity:.7;cursor:wait;transform:none}.crx-go:focus-visible,.crx-ghost:focus-visible{outline:3px solid rgba(118,184,42,.6);outline-offset:2px}.crx-ghost{height:48px;padding:0 22px;border:1.5px solid #cfd8e6;border-radius:12px;background:#fff;color:var(--nv);font:700 15px Inter,system-ui,sans-serif;cursor:pointer}.crx-done{display:flex;flex-direction:column;justify-content:center}.crx-tick{display:grid;place-items:center;width:58px;height:58px;margin-bottom:14px;border-radius:50%;background:var(--gr);color:#fff;font-size:30px;font-weight:800;animation:crxpop .45s cubic-bezier(.2,1.4,.4,1)}.crx-done p{margin:6px 0;font-size:16px;line-height:1.6;color:#1e293b}.crx-no{color:var(--nv);letter-spacing:.02em}.crx-act{display:flex;gap:12px;flex-wrap:wrap;margin-top:18px}@keyframes crxpop{from{transform:scale(.3);opacity:0}to{transform:none;opacity:1}}@media(max-width:960px){.crx-card{grid-template-columns:1fr}.crx-side{padding:24px 20px 34px}.crx-side ul{grid-template-columns:repeat(3,auto);gap:10px 18px}.crx-main{padding:4px}}@media(max-width:640px){.crx-w{padding-left:16px;padding-right:16px}.crx-grid{grid-template-columns:1fr}.crx-card{padding:14px;gap:18px}.crx-side ul{grid-template-columns:1fr}.crx-go{width:100%;justify-content:center}.crx-foot{flex-direction:column;align-items:stretch}.crx-act{flex-direction:column}}@media(prefers-reduced-motion:reduce){.crx *{animation:none!important;transition:none!important}}"; d.head.appendChild(cs); } catch (e) { /* no head */ }

  /* ---------- stand-alone form pages ----------
   * Inside the website the three form links open without the site header and footer; a small logo on top of each
   * form leads back to the website. On the portal itself (its own header is shown) the logo stays hidden. */
  var brandCss = '.fxbrand{display:none}html.emb .fxbrand{display:flex;align-items:center;justify-content:space-between;gap:12px;max-width:880px;box-sizing:border-box;margin:0 auto 26px;padding:0 24px 18px;border-bottom:1px solid #e3e8ef}' +
    'html.emb #college-registration,html.emb #career-readiness,html.emb #register,html.emb #set-password{padding-top:24px!important}' +
    '.fxbrand a.fxlogo{display:inline-flex;flex-direction:column;line-height:1;text-decoration:none;font:800 24px/1 Inter,sans-serif;letter-spacing:-.02em}.fxbrand a.fxlogo b{color:#8cc63f;font-weight:800}.fxbrand a.fxlogo span{color:#0b3272;font-size:20px}' +
    '.fxbrand .fxhome{font:600 13.5px Inter,sans-serif;color:#0b3272;text-decoration:none}.fxbrand .fxhome:hover{text-decoration:underline}';
  try { var bs = d.createElement('style'); bs.textContent = brandCss; d.head.appendChild(bs); } catch (e) { /* no head */ }
  function brand() {
    ['career-readiness', 'register', 'set-password'].forEach(function (id) { // College Registration shows the website header
      var s = $(id); if (!s || s.querySelector(':scope>.fxbrand')) return;
      var b = d.createElement('div'); b.className = 'fxbrand';
      b.innerHTML = '<a class="fxlogo" href="/" target="_top" aria-label="ingage EduTech home"><b>ingage</b><span>EduTech</span></a><a class="fxhome" href="/" target="_top">← Back to website</a>';
      s.insertBefore(b, s.firstChild);
    });
  }
  w.addEventListener('hashchange', function () { setTimeout(brand, 0); crOptions(); });

  /* ---------- start ---------- */
  function init() {
    collegePage(); readinessPage();
    if ($('crf') && !$('crf').innerHTML) { collegeForm(); crOptions(); }
    if ($('crc') && !$('crc').innerHTML) w.crReset();
    brand();
  }
  init();
  w.addEventListener('load', function () { init(); if (/^#(college-registration|career-readiness)$/.test(location.hash) && w.route) w.route(); });
  if (/^#(college-registration|career-readiness)$/.test(location.hash) && w.route) w.route();
})(window);
