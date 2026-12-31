/* ingage EduTech – Admin → Courses → Edit: the full course editor (every course, course 1 included).
 * - A header (name, status, size, Save) and one tab per tab of the course page: Overview … Placement.
 * - Syllabus: modules (click one to fold or open it) with a table of lessons (type, title, duration, AWS upload or link (required) /
 *   reading text), edited in their row and moved by dragging; module explanation and video; and an MCQ test with settings
 *   (pass mark %, shuffle questions, shuffle options, 2–6 options per question).
 * - Lesson materials and module materials (optional): extra files of one lesson, or of a whole module (notes, lab files, sheets, pictures, videos), many at once; learners see
 *   them under the lessons of that module.
 * - Course materials: PPT / PDF / Word / Excel files for the whole course (learners: My Learning → Resources, view only).
 * - Jobs & internships: tick the listings this course leads to, edit their details, or add a new one.
 * - IT Network System Administrator (course 1) can be switched from its course files to this editor; lesson and test
 *   ids stay the same, so learners keep their progress and scores.
 * Saving works as before (cxSave): learners get the change from the backend (site_courses, see course-sync.js).
 */
(function (w) {
  'use strict';
  var esc = function (v) { return w.esc(v); };
  var FOLD = {}; // modules the admin folded in this visit (open by default)
  var DOCS = '.ppt,.pptx,.pdf,.doc,.docx,.xls,.xlsx', MATS = DOCS + ',.zip,.jpg,.jpeg,.png,.webp,.mp4,.m4v,.webm,.mov';

  function up(path, acc, lbl) {
    return '<label class="btn o cxup" title="Upload a file from this computer">⬆ ' + lbl + '<input type="file" accept="' + acc + '" hidden onchange="cxUp(this,\'' + path + '\')"></label>';
  }
  function inp(path, v, ph, ex) { return '<input value="' + esc(v == null ? '' : v) + '" oninput="cxSet(\'' + path + '\',this.value)"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + (ex || '') + '>'; }
  function btn(a, args, txt, title, cls) { return '<button type="button" class="btn ' + (cls || 'o') + '"' + (title ? ' title="' + title + '" aria-label="' + title + '"' : '') + ' onclick="cxAct2(\'' + a + '\'' + (args.length ? ',' + args.join(',') : '') + ')">' + txt + '</button>'; }
  function pmOf(m, n) { var p = +m.pmk || 60; return Math.max(1, Math.min(n, Math.ceil(n * p / 100))); }

  /* ---------- the editor's header and tabs ---------- */
  // one line icons (24 × 24, currentColor)
  var IC = {
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>', save: '<path d="M5 3h11l5 5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M7 3v6h8V3M7 21v-7h10v7"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>', plus: '<path d="M12 5v14M5 12h14"/>', down: '<path d="m6 9 6 6 6-6"/>', pen: '<path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/>', ok: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    more: '<circle cx="12" cy="5" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="12" cy="19" r="1.3"/>', drag: '<circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/>',
    video: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3V9Z"/>', doc: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20h8M8 9h8M8 12h5"/>', read: '<path d="M6 3h9l4 4v14H6V3Z"/><path d="M9 11h7M9 15h7M9 7h3"/>',
    clip: '<path d="m20 11-8.5 8.5a5 5 0 0 1-7-7L13 4a3.3 3.3 0 0 1 4.7 4.7l-8.400 8.400a1.700 1.700 0 0 1-2.400-2.400L14.500 7"/>', link: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>',
    test: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 12l2 2 4-4"/>', up: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>', fold: '<path d="m7 14 5-5 5 5"/>'
  };
  function ic(n) { return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[n] + '</svg>'; }
  function ibtn(icon, title, on, cls) { return '<button type="button" class="cxi' + (cls ? ' ' + cls : '') + '" title="' + title + '" aria-label="' + title + '" onclick="' + on + '">' + ic(icon) + '</button>'; }
  // "20 min", "1h 20m", "1 hr 5 min", "12:30" → minutes (0: no time in it, e.g. "12 slides")
  function mins(v) {
    v = String(v || '').toLowerCase(); var c = /^\s*(\d+):(\d\d)\s*$/.exec(v); if (c) return +c[1] + (+c[2] >= 30 ? 1 : 0);
    var h = /(\d+(?:\.\d+)?)\s*h/.exec(v), m = /(\d+(?:\.\d+)?)\s*m/.exec(v); return Math.round((h ? h[1] * 60 : 0) + (m ? +m[1] : 0));
  }
  function hm(n) { return n >= 60 ? Math.floor(n / 60) + 'h ' + ('0' + n % 60).slice(-2) + 'm' : n + ' min'; }
  function sumMin(m) { return m.ls.reduce(function (a, x) { return a + mins(x.du); }, mins(m.evd)); }
  function many(n, one) { return n + ' ' + one + (n == 1 ? '' : 's'); }
  function sizeText(c) {
    if (w.CE == 1 && !(c.cur && c.cur.length)) return many(w.MD.length, 'module') + ' (course files)';
    var L = c.cur || [], t = L.reduce(function (a, m) { return a + sumMin(m); }, 0);
    return L.length ? many(L.length, 'module') + ' • ' + many(L.reduce(function (a, m) { return a + m.ls.length; }, 0), 'lesson') + (t ? ' • ' + hm(t) : '') : 'Lessons from the outline';
  }
  w.CXT = 'ov'; // the open tab
  w.cxHead = function (c) {
    if (DEF.__obj !== c) openedNow(c);
    var isNew = w.CE == 'new', st = isNew ? ['Draft', 'd'] : c.hid ? ['Hidden', 'h'] : c.soon ? ['Coming soon', 's'] : ['Live', 'l'];
    return '<div class="cxhd"><div class="cxhd-t"><h2>' + esc(c.t || 'New course') + ' <span class="cxst ' + st[1] + '">' + st[0] + '</span></h2><p>' + sizeText(c) + '</p></div>' +
      '<div class="cxhd-b"><button type="button" class="btn o" title="Saves the course, then opens its page" onclick="cxSave(1)">' + ic('eye') + ' Save &amp; preview</button><button type="button" class="btn" onclick="cxSave(0)">' + ic('save') + ' Save course</button>' +
      '<button type="button" class="cxi cxhd-x" title="Close" aria-label="Close" onclick="CE=null;CED=null;adRender()">' + ic('x') + '</button></div></div>' +
      '<div class="cxtabs" role="tablist" aria-label="Course page tabs">' + TABS.map(function (t) { var on = w.CXT == t[0]; return '<button type="button" role="tab" id="cxtab_' + t[0] + '" aria-selected="' + on + '" aria-controls="cx_pane_' + t[0] + '" class="' + (on ? 'on' : '') + '" onclick="cxTabGo(\'' + t[0] + '\')">' + t[2] + '</button>'; }).join('') + '</div>';
  };
  w.cxTabGo = function (id) {
    w.CXT = id;
    TABS.forEach(function (t) {
      var p = w.$('cx_pane_' + t[0]), b = w.$('cxtab_' + t[0]), on = t[0] == id;
      if (p) p.hidden = !on; if (b) { b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); }
    });
  };
  // the tab that holds a field (used before a script focuses it)
  w.cxTabFor = function (el) { var p = el && el.closest && el.closest('.cxpane'); if (p && p.hidden) w.cxTabGo(p.id.replace('cx_pane_', '')); };
  // a save was stopped: open the tab (and the module) that has to be fixed. er: [id of the field or null, message]
  w.cxShowErr = function (er) {
    var el = er[0] && w.$(er[0]); if (el) return w.cxTabFor(el);
    w.cxTabGo(/^Jobs/.test(er[1]) ? 'car' : 'syl');
    var k = /^Module (\d+)(?:, (lesson|question) (\d+))?/.exec(er[1]), m = k && w.CED.cur && w.CED.cur[k[1] - 1]; if (!m) return;
    delete FOLD[m.u];
    if (k[2] == 'lesson') EDL = { u: m.ls[k[3] - 1].u, was: null }; else if (k[2] == 'question' || /MCQ/.test(er[1])) SUB[m.u + 'q'] = 1; else if (/explanation/.test(er[1])) SUB[m.u + 'd'] = 1;
    var msg = w.$('cx_err').textContent; w.adRender(); var b = w.$('cx_err'); b.textContent = msg; b.style.display = 'block';
  };

  /* ---------- Syllabus: modules, their lessons in a table, and the MCQ test (Assessment) ---------- */
  var EDL = null, SUB = {}; // the lesson being edited { u, was: as it was, isNew }, and the open "details" / "MCQ" boxes
  var TY = { video: 'Video', doc: 'Slides', read: 'Reading' };
  function resName(x) {
    if (x.ty == 'read') { var n = String(x.tx || '').trim().split(/\s+/).filter(Boolean).length; return n ? many(n, 'word') : ''; }
    var u = String(x.url || '').trim(); if (!u) return '';
    if (/youtu\.?be/i.test(u)) return 'YouTube video'; if (/vimeo/i.test(u)) return 'Vimeo video'; if (/(drive|docs)\.google/i.test(u)) return 'Google Drive';
    var f = u.split(/[?#]/)[0].split('/').pop().replace(/\+/g, ' '); try { f = decodeURIComponent(f); } catch (e) { /* as it is */ }
    return f.replace(/^[a-z0-9]{6,14}-(?=.*\.\w+$)/i, '') || u;
  }
  function typeSel(Q, x) {
    return '<select class="cxty" aria-label="Lesson type" onchange="cxSet(\'' + Q + '.ty\',this.value);adRender()">' + Object.keys(TY).map(function (k) { return '<option value="' + k + '"' + (x.ty == k ? ' selected' : '') + '>' + TY[k] + '</option>'; }).join('') + '</select>';
  }
  function menu(items) {
    return '<details class="cxmn"><summary class="cxi" title="More" aria-label="More">' + ic('more') + '</summary><div>' + items.map(function (i) { return '<button type="button"' + (i[2] ? ' class="' + i[2] + '"' : '') + ' onclick="' + i[1] + '">' + i[0] + '</button>'; }).join('') + '</div></details>';
  }
  function awsFix(path) { return ' onchange="this.value=cxAws(this.value);cxSet(\'' + path + '\',this.value)"'; } // a pasted S3 link becomes the plain address
  function lsFile(Q, x) { return '<input type="file" accept="' + (x.ty == 'video' ? 'video/*' : DOCS) + '" hidden onchange="cxUp(this,\'' + Q + '.url\')">'; }
  function lessonRow(m, mi, x, li) {
    var Q = 'cur.' + mi + '.ls.' + li, ed = EDL && EDL.u == x.u, res = resName(x), at = mi + ',' + li;
    var h = '<div class="cxg cxgr' + (ed ? ' ed' : '') + '" data-m="' + mi + '" data-l="' + li + '"><span class="cxdg" draggable="true" title="Drag to move" aria-hidden="true">' + ic('drag') + '</span><span class="cxic ' + x.ty + '">' + ic(x.ty) + '</span>';
    var nm = (x.mat || []).length;
    if (!ed) return h + '<span class="cxgt cxgm"><b>' + esc(x.t || 'Untitled lesson') + '</b><button type="button" class="cxlm" title="Extra files of this lesson (optional)" onclick="cxLs(' + at + ')">' + ic('clip') + ' ' + (nm ? many(nm, 'material') : 'Add materials') + '</button></span>' + typeSel(Q, x) + '<span class="cxpl' + (x.du ? '' : ' no') + '">' + esc(x.du || 'No time') + '</span>' +
      (res || x.ty == 'read' ? '<span class="cxpl f' + (res ? '' : ' no') + '" title="' + esc(x.ty == 'read' ? '' : x.url) + '">' + esc(res || 'No text yet') + '</span>' : '<label class="cxpl f cxup cxadd" title="Required: upload the file of this lesson">' + ic('up') + ' Upload file' + lsFile(Q, x) + '</label>') +
      '<span class="cxac">' + ibtn('pen', 'Edit lesson', 'cxLs(' + at + ')') + menu([['Move up', "cxAct2('upl'," + at + ')'], ['Move down', "cxAct2('dnl'," + at + ')'], ['Remove', "cxAct2('dell'," + at + ')', 'del']]) + '</span></div>';
    return h + inp(Q + '.t', x.t, 'Lesson title', ' class="cxgt" aria-label="Lesson title" id="cx_le"') + typeSel(Q, x) + inp(Q + '.du', x.du, '20 min', ' aria-label="Duration"') +
      (x.ty == 'read' ? '<span class="meta">Write the lesson below</span>' : '<span class="cxpl f' + (res ? '' : ' no') + '">' + esc(res || 'No file yet') + '</span>') +
      '<span class="cxac">' + ibtn('ok', 'Done', 'cxLsOk()', 'yes') + ibtn('x', 'Undo the changes', 'cxLsX(' + at + ')', 'no') + '</span>' +
      (x.ty == 'read' ? '<textarea class="cxtx" rows="5" aria-label="Lesson text" oninput="cxSet(\'' + Q + '.tx\',this.value)" placeholder="Write the lesson. Leave an empty line between paragraphs.">' + esc(x.tx) + '</textarea>' :
        '<div class="cxtx cxaws"><label for="cx_lurl">' + (x.ty == 'video' ? 'Video' : 'File') + ' from AWS *</label><div class="cxrs"><input id="cx_lurl" value="' + esc(x.url || '') + '" oninput="cxSet(\'' + Q + '.url\',this.value)"' + awsFix(Q + '.url') + ' placeholder="Paste an AWS S3 link' + (x.ty == 'video' ? ', YouTube, Vimeo or Drive link' : ', Google Docs or Drive link') + '">' +
        '<label class="btn cxup">' + ic('up') + ' Upload to AWS' + lsFile(Q, x) + '</label></div></div>') + '<div class="cxtx">' + matBlock(x, mi, li) + '</div></div>';
  }
  function mcqBlock(m, mi) {
    var P = 'cur.' + mi, n = m.qs.length;
    var h = '<div class="cxq"><div class="cxq-set"><label>Pass mark (%)<input type="number" min="1" max="100" value="' + (+m.pmk || 60) + '" oninput="cxSet(\'' + P + '.pmk\',+this.value)"></label>' +
      '<label class="cxck"><input type="checkbox"' + (m.shq ? ' checked' : '') + ' onchange="cxSet(\'' + P + '.shq\',this.checked?1:0)"> Shuffle questions</label>' +
      '<label class="cxck"><input type="checkbox"' + (m.sho ? ' checked' : '') + ' onchange="cxSet(\'' + P + '.sho\',this.checked?1:0)"> Shuffle options</label></div>' +
      (n ? '<p class="meta" style="margin:0 0 6px">Learners need <b>' + pmOf(m, n) + ' of ' + n + '</b> to pass and unlock the next module. Tick the correct answer of each question.</p>' : '<p class="meta" style="margin:0">No questions: learners move on after the lessons.</p>');
    h += m.qs.map(function (q, qi) {
      var R = P + '.qs.' + qi;
      return '<div class="cxl"><div class="jb"><b>Question ' + (qi + 1) + '</b>' + btn('delq', [mi, qi], '✕ Remove', '') + '</div>' + inp(R + '.q', q.q, 'Question text *') +
        '<div class="cxopts">' + q.o.map(function (o, oi) {
          return '<div class="cxo"><input type="radio" name="cxq_' + mi + '_' + qi + '"' + (q.a == oi ? ' checked' : '') + ' onchange="cxSet(\'' + R + '.a\',' + oi + ')" title="Correct answer" aria-label="Option ' + 'ABCDEF'[oi] + ' is correct">' +
            inp(R + '.o.' + oi, o, 'Option ' + 'ABCDEF'[oi] + ' *') + (q.o.length > 2 ? btn('delo', [mi, qi, oi], '✕', 'Remove option') : '') + '</div>';
        }).join('') + '</div>' + (q.o.length < 6 ? btn('addo', [mi, qi], '+ Option', '') : '') + '</div>';
    }).join('');
    return h + btn('addq', [mi], '+ Add question', '') + '</div>';
  }
  // the files of one lesson, or of one module (no li): upload many at once (or drop them here), or add a link
  function fileKind(u) {
    u = String(u || '').trim(); var x = (/\.([a-z0-9]{2,5})(?:[?#]|$)/i.exec(u) || [])[1]; x = x ? x.toLowerCase() : '';
    if (/youtu|vimeo/i.test(u) || /^(mp4|m4v|webm|mov|og[gv])$/.test(x)) return ['VIDEO', 'v']; if (/^pptx?$/.test(x)) return ['PPT', 'p']; if (/^docx?$/.test(x)) return ['DOC', 'd'];
    if (/^xlsx?$/.test(x)) return ['XLS', 'x']; if (x == 'pdf') return ['PDF', 'f']; if (x == 'zip') return ['ZIP', 'z']; if (/^(jpe?g|png|webp|gif)$/.test(x)) return ['IMG', 'i']; return ['LINK', 'l'];
  }
  function kindTag(u) { var k = fileKind(u); return '<span class="mk ' + k[1] + '" aria-hidden="true">' + k[0] + '</span>'; }
  function matBlock(m, mi, li) {
    var L = m.mat || [], one = li != null, S = one ? mi + ',' + li : '' + mi, K = one ? 'lm' : 'mm', R = 'cur.' + mi + (one ? '.ls.' + li : '') + '.mat.';
    return '<div class="cxmm' + (one ? ' lsnm' : '') + '" ondragover="cxMatOver(event,this)" ondragleave="this.classList.remove(\'on\')" ondrop="cxMatDrop(event,this,' + S + ')"><div class="cxmm-h"><div><b>' + ic('clip') + (one ? ' Lesson materials' : ' Module materials') + ' <i class="cxopt">optional</i>' + (L.length ? ' <span class="cxmm-n">' + L.length + '</span>' : '') + '</b><p class="meta">' + (one ? 'Notes, lab files, sheets, pictures or videos for this lesson only.' : 'Files for every lesson of this module. For one lesson only, add them in that lesson.') + '</p></div>' +
      '<div class="cxmm-b"><button type="button" class="cxlk" onclick="cxAct2(\'add' + K + '\',' + S + ')">' + ic('link') + ' Add link</button><label class="btn cxup">' + ic('up') + ' Upload files<input type="file" multiple accept="' + MATS + '" hidden onchange="var f=[].slice.call(this.files);this.value=\'\';cxMatUp(f,' + S + ')"></label></div></div>' +
      (L.length ? L.map(function (x, k) {
        var P = R + k, at = S + ',' + k, up1 = String(x.url || '').trim(), stored = /^sbm:|amazonaws\.com/i.test(up1);
        return '<div class="cxmr">' + kindTag(x.url) + inp(P + '.t', x.t, 'Name learners see', ' aria-label="Material name"') +
          (stored ? '<span class="cxpl f" title="' + esc(resName({ ty: 'doc', url: up1 })) + '">' + esc(resName({ ty: 'doc', url: up1 })) + '</span>' : inp(P + '.url', x.url, 'AWS or other https:// link', ' aria-label="Link of the material"' + awsFix(P + '.url'))) +
          menu([['Move up', "cxAct2('up" + K + "'," + at + ')'], ['Move down', "cxAct2('dn" + K + "'," + at + ')'], ['Remove', "cxAct2('del" + K + "'," + at + ')', 'del']]) + '</div>';
      }).join('') : '<p class="cxmm-e">No materials yet. Upload files or drop them here.</p>') + '</div>';
  }
  function hasFiles(e) { var t = e.dataTransfer && e.dataTransfer.types; return !!t && [].indexOf.call(t, 'Files') > -1; }
  w.cxMatOver = function (e, el) { if (!hasFiles(e)) return; e.preventDefault(); el.classList.add('on'); };
  w.cxMatDrop = function (e, el, mi, li) { el.classList.remove('on'); if (!hasFiles(e)) return; e.preventDefault(); w.cxMatUp(e.dataTransfer.files, mi, li); };
  function modCard(m, mi) {
    var P = 'cur.' + mi, open = !FOLD[m.u], t = sumMin(m), n = m.qs.length, qo = !!SUB[m.u + 'q'], dOn = !!SUB[m.u + 'd'], u = esc(m.u);
    return '<details class="cxm"' + (open ? ' open' : '') + ' ontoggle="cxFoldOne(\'' + u + '\',this.open)">' +
      '<summary><span class="cxno">' + ('0' + (mi + 1)).slice(-2) + '</span><b class="cxm-t">' + esc(m.t || 'Untitled module') + '</b><span class="cxm-n">' + many(m.ls.length, 'lesson') + (t ? ' • ' + hm(t) : '') + ((m.mat || []).length ? ' • ' + many(m.mat.length, 'file') : '') + '</span><span class="cxch">' + ic('down') + '</span></summary>' +
      '<div class="cxm-b"><div class="cxm-act"><button type="button" class="cxlk" aria-expanded="' + dOn + '" onclick="cxSub(\'' + u + 'd\')">' + ic('pen') + ' Module details</button><button type="button" class="cxlk" onclick="cxAct2(\'addl\',' + mi + ')">' + ic('plus') + ' Add lesson</button>' +
      menu([['Move module up', "cxAct2('upm'," + mi + ')'], ['Move module down', "cxAct2('dnm'," + mi + ')'], ['Remove module', "cxAct2('delm'," + mi + ')', 'del']]) + '</div>' +
      '<div class="cxmd"' + (dOn ? '' : ' hidden') + '><label>Module title *</label>' + inp(P + '.t', m.t, 'e.g. Getting started') +
      '<label>Module explanation <span class="meta cxsm">(learners see it at the start of the module)</span></label><textarea rows="3" oninput="cxSet(\'' + P + '.ex\',this.value)" placeholder="What this module covers and what learners will be able to do">' + esc(m.ex || '') + '</textarea>' +
      '<div class="cxev"><b class="cxh">Module explanation video</b> <span class="meta cxsm">optional · learners watch it first; this module’s slides become view-only attachments</span>' +
      '<div class="two"><div><label>Video title</label>' + inp(P + '.evt', m.evt, 'e.g. Module ' + (mi + 1) + ' explained') + '</div><div><label>Duration</label>' + inp(P + '.evd', m.evd, '12 min') + '</div></div>' +
      '<label>Video link or upload</label><div class="cxrow">' + inp(P + '.ev', m.ev, 'AWS, YouTube, Vimeo, Drive link or upload', awsFix(P + '.ev')) + up(P + '.ev', 'video/*', 'Upload video') + '</div></div></div>' +
      '<div class="cxgw"><div class="cxg cxgh"><span></span><span></span><span>Lesson</span><span>Type</span><span>Duration</span><span>Resource</span><span>Actions</span></div>' +
      (m.ls.length ? '' : '<p class="meta" style="margin:12px">No lessons yet. Use “Add lesson”.</p>') + m.ls.map(function (x, li) { return lessonRow(m, mi, x, li); }).join('') +
      // the module's MCQ test is the last step of the module
      '<div class="cxg cxgr as"><span></span><span class="cxic test">' + ic('test') + '</span><b class="cxgt">MCQ test</b><span class="cxtyx">Assessment</span><span class="cxpl' + (n ? '' : ' no') + '">' + (n ? 'Pass ' + pmOf(m, n) + ' of ' + n : '—') + '</span><span class="cxpl f' + (n ? '' : ' no') + '">' + (n ? many(n, 'question') : 'No questions') + '</span>' +
      '<span class="cxac"><button type="button" class="cxi' + (qo ? ' yes' : '') + '" aria-expanded="' + qo + '" title="' + (qo ? 'Close the questions' : 'Edit the questions') + '" aria-label="' + (qo ? 'Close the questions' : 'Edit the questions') + '" onclick="cxSub(\'' + u + 'q\')">' + ic(qo ? 'fold' : 'pen') + '</button></span></div>' +
      '</div><div class="cxqw"' + (qo ? '' : ' hidden') + '>' + mcqBlock(m, mi) + '</div>' + matBlock(m, mi) + '</div></details>';
  }
  w.cxCurEd = function (c) {
    (c.cur || []).forEach(function (m) { if (!m.u) m.u = w.cxUid(); m.ls = m.ls || []; m.qs = m.qs || []; m.ls.forEach(function (x) { if (!x.u) x.u = w.cxUid(); }); });
    var auto = w.CE != 'new' && w.CE != 1 && !c.cur.length, anyOpen = c.cur.some(function (m) { return !FOLD[m.u]; });
    return '<div class="cxsh"><div><h3 id="cx_cur">Syllabus</h3><p class="meta">Lessons unlock in order. A module’s MCQ test must be passed before the next module.</p></div><div class="cxtools">' +
      (c.cur.length > 1 ? '<button type="button" class="cxlk" onclick="cxFoldAll(' + (anyOpen ? 1 : 0) + ')">' + ic(anyOpen ? 'fold' : 'down') + (anyOpen ? ' Collapse all' : ' Expand all') + '</button>' : '') +
      '<button type="button" class="cxlk" onclick="cxAct2(\'addm\')">' + ic('plus') + ' Add module</button></div></div>' +
      (auto ? '<div class="cxbox" style="background:var(--soft)"><b>This course’s syllabus is generated from its outline.</b><p class="meta" style="margin:4px 0 0">Learners now see these modules, each with a walkthrough, a guided lab and a practice task:</p><ol style="margin:8px 0 10px;padding-left:20px;font-size:14px">' + (c.l || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>' +
        '<button type="button" class="btn" onclick="cxSylLoad()">✏️ Make the syllabus editable</button> <span class="meta" style="font-size:13px">Learners keep their progress.</span></div>' : '') +
      c.cur.map(modCard).join('');
  };
  w.cxFoldOne = function (u, open) { if (open) delete FOLD[u]; else FOLD[u] = 1; };
  w.cxFoldAll = function (fold) { (w.CED.cur || []).forEach(function (m) { if (fold) FOLD[m.u] = 1; else delete FOLD[m.u]; }); w.adRender(); };
  w.cxSub = function (k) { if (SUB[k]) delete SUB[k]; else SUB[k] = 1; w.adRender(); };
  // a course was just opened (or its lessons loaded): only the first module is open
  function foldRest(c) { FOLD = {}; SUB = {}; EDL = null; (c.cur || []).forEach(function (m, n) { if (!m.u) m.u = w.cxUid(); if (n) FOLD[m.u] = 1; }); }
  function openedNow(c) { DEF.__obj = c; xStart(c, w.CE == 'new'); foldRest(c); w.CXT = 'ov'; if (w.CE == 'new' && c.cur && c.cur[0]) SUB[c.cur[0].u + 'd'] = 1; }

  // one lesson at a time is edited in its row: ✓ keeps, ✕ puts back what it was (a lesson just added goes away)
  w.cxLs = function (mi, li) { var x = w.CED.cur[mi].ls[li]; EDL = { u: x.u, was: JSON.stringify(x) }; w.adRender(); focusLesson(); };
  w.cxLsOk = function () { EDL = null; w.adRender(); };
  w.cxLsX = function (mi, li) { var L = w.CED.cur[mi].ls, E = EDL; EDL = null; if (E && E.isNew) L.splice(li, 1); else if (E && E.was) L[li] = JSON.parse(E.was); w.adRender(); };
  function focusLesson() { var e = w.$('cx_le'); if (e) { e.focus({ preventScroll: true }); if (e.scrollIntoView) e.scrollIntoView({ block: 'nearest' }); } }
  // drag a lesson by its handle to another place, also in another open module
  var DRAG = null;
  function rowOf(e) { return e.target && e.target.closest ? e.target.closest('.cxgr[data-l]') : null; }
  w.document.addEventListener('dragstart', function (e) { var h = e.target && e.target.closest && e.target.closest('.cxdg'), r = h && rowOf(e); if (!r) return; DRAG = [+r.dataset.m, +r.dataset.l]; if (e.dataTransfer) { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', 'lesson'); if (e.dataTransfer.setDragImage) e.dataTransfer.setDragImage(r, 10, 10); } });
  w.document.addEventListener('dragover', function (e) { var r = DRAG && rowOf(e); if (!r) return; e.preventDefault(); mark(r); });
  w.document.addEventListener('dragend', function () { DRAG = null; mark(null); });
  w.document.addEventListener('drop', function (e) { var r = DRAG && rowOf(e); if (!r) return; e.preventDefault(); var f = DRAG; DRAG = null; w.cxLsMove(f[0], f[1], +r.dataset.m, +r.dataset.l); });
  function mark(r) { [].forEach.call(w.document.querySelectorAll('.cxgr.over'), function (x) { if (x !== r) x.classList.remove('over'); }); if (r) r.classList.add('over'); }
  w.cxLsMove = function (m0, l0, m1, l1) { var c = w.CED.cur, x = c[m0].ls.splice(l0, 1)[0]; if (x) c[m1].ls.splice(l1, 0, x); w.adRender(); };
  // a click elsewhere closes an open ⋮ menu
  w.document.addEventListener('click', function (e) { [].forEach.call(w.document.querySelectorAll('.cxmn[open]'), function (x) { if (!x.contains(e.target)) x.open = false; }); });

  /* ---------- extra editor actions ---------- */
  w.cxAct2 = function (a, mi, x, y) {
    var c = w.CED, cur = c.cur, m = cur && cur[mi];
    if (a == 'addo') { var q = m.qs[x]; if (q.o.length < 6) q.o.push(''); }
    else if (a == 'delo') { var q2 = m.qs[x]; if (q2.o.length > 2) { q2.o.splice(y, 1); if (q2.a == y) q2.a = 0; else if (q2.a > y) q2.a--; } }
    // materials of one lesson: mi, x = module and lesson, y = the material
    else if (/^(add|del|up|dn)lm$/.test(a)) {
      var ls = m.ls[x], M = ls.mat = ls.mat || [];
      if (a == 'addlm') M.push({ u: w.cxUid(), t: '', url: '' });
      else if (a == 'dellm') { if (!w.confirmDel('material')) return; M.splice(y, 1); }
      else if (a == 'uplm') { if (y > 0) M.splice(y - 1, 0, M.splice(y, 1)[0]); }
      else if (y < M.length - 1) M.splice(y + 1, 0, M.splice(y, 1)[0]);
    }
    else if (a == 'addmm') { (m.mat = m.mat || []).push({ u: w.cxUid(), t: '', url: '' }); delete FOLD[m.u]; }
    else if (a == 'delmm') { if (!w.confirmDel('material')) return; m.mat.splice(x, 1); }
    else if (a == 'upmm') { if (x > 0) m.mat.splice(x - 1, 0, m.mat.splice(x, 1)[0]); }
    else if (a == 'dnmm') { if (x < m.mat.length - 1) m.mat.splice(x + 1, 0, m.mat.splice(x, 1)[0]); }
    else if (a == 'addmat') { (c.mat = c.mat || []).push({ u: w.cxUid(), t: '', url: '' }); }
    else if (a == 'delmat') { if (!w.confirmDel('material')) return; c.mat.splice(mi, 1); }
    else if (a == 'upmat' && mi > 0) c.mat.splice(mi - 1, 0, c.mat.splice(mi, 1)[0]);
    else if (a == 'dnmat' && mi < c.mat.length - 1) c.mat.splice(mi + 1, 0, c.mat.splice(mi, 1)[0]);
    else {
      var fresh = a == 'addl' || a == 'addm';
      w.cxAct(a, mi, x); // module / lesson / question actions
      if (!fresh) return;
      // a new lesson opens for editing; a new module opens on its details
      m = a == 'addm' ? c.cur[c.cur.length - 1] : m;
      if (a == 'addm') SUB[m.u + 'd'] = 1; else EDL = { u: m.ls[m.ls.length - 1].u, isNew: 1 };
      delete FOLD[m.u];
    }
    w.adRender(); if (a == 'addl') focusLesson();
  };

  /* ---------- course materials ---------- */
  w.cxMatEd = function (c) {
    var L = c.mat || [];
    return '<section class="cxbox"><h3>Course materials</h3><p class="meta" style="margin:0 0 8px">PPT, PDF, Word or Excel files for the whole course. Learners open them in <b>My Learning → Resources</b>, view only (no download).</p>' +
      L.map(function (x, k) {
        var P = 'mat.' + k;
        return '<div class="cxl"><div class="cxlr" style="display:grid;grid-template-columns:1fr auto;gap:8px;align-items:end"><div><label>Title *</label>' + inp(P + '.t', x.t, 'e.g. Lab manual') + '</div>' +
          '<div style="display:flex;gap:4px">' + btn('upmat', [k], '↑', 'Move up') + btn('dnmat', [k], '↓', 'Move down') + btn('delmat', [k], '✕', 'Remove material') + '</div></div>' +
          '<label>File link or upload *</label><div class="cxrow">' + inp(P + '.url', x.url, 'https://… or upload') + up(P + '.url', DOCS + ',.zip', 'Upload') + '</div></div>';
      }).join('') + btn('addmat', [], '+ Add material', '') + '</section>';
  };

  /* ---------- jobs & internships ---------- */
  // CEJ / CEJR: working copies of JOBS / JR while a course is open in the editor; written back when the course is saved
  function jobRow(ji) {
    var j = w.CEJ[ji];
    return '<div class="cxl"><div class="two"><div><label>Title *</label><input value="' + esc(j[0]) + '" oninput="CEJ[' + ji + '][0]=this.value"></div>' +
      '<div><label>Type &amp; details *</label><input value="' + esc(j[1]) + '" oninput="CEJ[' + ji + '][1]=this.value" placeholder="Internship · 3 months · Stipend"></div></div>' +
      '<label>Description</label><input value="' + esc(j[2] || '') + '" oninput="CEJ[' + ji + '][2]=this.value" placeholder="What the role does"></div>';
  }
  w.cxJobsEd = function (c) {
    if (!w.CEJ || !w.CEJR) startJobs();
    var one = w.CE == 1, J = w.CEJ, mine;
    var h = '<section class="cxbox"><h3>Job roles this course prepares for</h3><p class="meta" style="margin:0 0 8px">Used for resumes and career guidance. Real openings are added in <b>Jobs &amp; internships</b>.</p>';
    if (one) {
      var R = w.CEJR, set = {};
      Object.keys(R).forEach(function (k) { (R[k] || []).forEach(function (i) { set[i] = 1; }); });
      mine = Object.keys(set).map(Number).filter(function (i) { return J[i]; });
      h += '<p class="meta" style="margin:0 0 8px">Each role unlocks when a learner completes its module. Edit the details here or add a new role.</p>';
    } else {
      mine = (c.jobs || []).filter(function (i) { return J[i]; });
      h += '<p class="meta" style="margin:0 0 8px">Tick the roles this course prepares for. Learners see them on the Career page and get an eligibility popup after each module.</p>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:6px">' + J.map(function (j, ji) {
          return j[3] ? '' : '<label class="cxck" style="font-size:14px"><input type="checkbox"' + (c.jobs.indexOf(ji) > -1 ? ' checked' : '') + ' onchange="cxJobTick(' + ji + ',this.checked)">' + esc(j[0]) + '</label>';
        }).join('') + '</div>';
    }
    h += (mine.length ? '<details class="cxjd" open><summary><b>Edit details of this course’s roles (' + mine.length + ')</b></summary>' + mine.map(jobRow).join('') + '</details>' : '');
    var mods = one ? (w.CED.cur && w.CED.cur.length ? w.CED.cur.map(function (m) { return m.t; }) : w.MD.map(function (m) { return m.t; })) : null;
    h += '<div class="cxl cxjadd"><b>+ Add a new role</b><div class="two"><div><label for="cxj_t">Title *</label><input id="cxj_t" placeholder="e.g. Junior QA Tester"></div>' +
      '<div><label for="cxj_k">Type *</label><select id="cxj_k"><option>Internship</option><option>Full-time</option><option>Part-time</option><option>Traineeship</option><option>Contract</option></select></div></div>' +
      '<div class="two"><div><label for="cxj_x">Details</label><input id="cxj_x" placeholder="3 months · Chennai / Remote · Stipend"></div><div><label for="cxj_d">Description</label><input id="cxj_d" placeholder="What the role does"></div></div>' +
      (one ? '<label for="cxj_m">Unlocks after module</label><select id="cxj_m">' + mods.map(function (t, n) { return '<option value="' + (n + 1) + '">Module ' + (n + 1) + ': ' + esc(t) + '</option>'; }).join('') + '</select>' : '') +
      '<button type="button" class="btn" style="margin-top:10px" onclick="cxJobAdd()">Add to this course</button></div>';
    return h + '</section>';
  };
  w.cxJobTick = function (ji, on) { var a = w.CED.jobs, p = a.indexOf(ji); if (on && p < 0) a.push(ji); if (!on && p > -1) a.splice(p, 1); };
  w.cxJobAdd = function () {
    var g = function (id) { var e = w.$(id); return e ? String(e.value || '').trim() : ''; };
    var t = g('cxj_t'), k = g('cxj_k'), x = g('cxj_x'), d = g('cxj_d');
    if (!t) { w.sw({ icon: 'warning', title: 'Add a job title', confirmButtonText: 'OK' }); return; }
    var i = w.CEJ.push([t, k + (x ? ' · ' + x : ''), d]) - 1;
    if (w.CE == 1) { var m = +g('cxj_m') || 1, R = w.CEJR; (R[m] = R[m] || []).push(i); }
    else w.CED.jobs.push(i);
    w.adRender();
    w.sw({ toast: true, position: 'top-end', icon: 'success', title: 'Added. Save the course to publish it.', timer: 2200, showConfirmButton: false });
  };

  /* ---------- the texts of every tab of the course page (Overview … Placement) ---------- */
  // Extra course fields (saved with the course, synced like the rest): ov (overview intro), biz (how it is used in
  // business), tech (technologies & tools), why (industry relevance), apps (real-world applications), caps (capstone
  // projects) and plc (placement: stats, points, note). The editor opens with what the course page shows now; a field
  // is stored only when the admin changes it, so built-in texts keep working for the rest.
  var XK = ['ov', 'biz', 'tech', 'why', 'apps', 'caps', 'plc'], DEF = {};
  var TABS = [['ov', '📘', 'Overview'], ['learn', '🎯', 'Learn'], ['syl', '📄', 'Syllabus'], ['caps', '🛠️', 'Capstones'], ['ind', '🏭', 'Industry'], ['out', '✅', 'Outcomes'], ['car', '💼', 'Careers'], ['plc', '🚀', 'Placement']];
  function cp(v) { return JSON.parse(JSON.stringify(v == null ? null : v)); }
  function now(c, isNew) { // what the course page shows for this course today
    var I = (w.COURSE_INFO || {})[c.i] || {}, O = (w.COURSE_OVERVIEW || {})[c.i] || {}, P = w.PLACEMENT || { stats: [], points: [], note: '' };
    if (isNew) I = O = {};
    var caps = isNew ? [] : (c.caps && c.caps.length ? c.caps : (w.capList ? w.capList(c.i) : []));
    return {
      ov: c.ov || O.intro || '', biz: c.biz || O.biz || I.why || '', tech: c.tech && c.tech.length ? c.tech : (I.tech || []),
      why: c.why || I.why || '', apps: c.apps && c.apps.length ? c.apps : (I.apps || []),
      caps: cp(caps).map(function (x) { return { id: x.id, e: x.e || '🛠️', t: x.t || '', brief: x.brief || '', out: x.out || [], tools: x.tools || [], mods: x.mods || [], steps: x.steps || [] }; }),
      plc: cp(c.plc || { stats: P.stats, points: P.points, note: P.note })
    };
  }
  function xStart(c, isNew) { var v = now(isNew ? c : (w.cf(c.i) || c), isNew); XK.forEach(function (k) { w.CED[k] = v[k]; DEF[k] = JSON.stringify(v[k]); }); }
  // cxSave (index.html) calls this while building the saved course: only changed fields are written
  w.cxExtra = function (c, o) {
    XK.forEach(function (k) {
      if (c[k] === undefined || JSON.stringify(c[k]) === DEF[k]) return;
      var v = c[k];
      if (typeof v == 'string') v = v.trim();
      if (k == 'caps') v = v.filter(function (x) { return String(x.t).trim(); }).map(function (x) { x.t = String(x.t).trim(); x.brief = String(x.brief || '').trim(); return x; });
      if (k == 'plc') v = { stats: v.stats || [], points: v.points || [], note: String(v.note || '').trim() };
      o[k] = v;
    });
  };
  w.cxCheck2 = function (c) {
    var L = c.caps || [];
    for (var k = 0; k < L.length; k++) {
      var x = L[k], n = 'Capstone project ' + (k + 1);
      if (!String(x.t || '').trim()) return ['cx_cap' + k + '_t', n + ': add a title (or remove the project).'];
      if (!String(x.brief || '').trim()) return ['cx_cap' + k + '_b', n + ': add a short description.'];
    }
    return null;
  };
  var lines = function (v) { return String(v || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean); };
  var commas = function (v) { return String(v || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean); };
  w.cxX = function (k, how, v) { w.CED[k] = how == 'lines' ? lines(v) : how == 'commas' ? commas(v) : v; };
  w.cxPlc = function (part, v) {
    var P = w.CED.plc = w.CED.plc || { stats: [], points: [], note: '' };
    if (part == 'note') P.note = v;
    if (part == 'stats') P.stats = lines(v).map(function (l) { var p = l.split('|').map(function (x) { return x.trim(); }); return p[0] && p[1] ? [p[0], p[1]] : null; }).filter(Boolean);
    if (part == 'points') P.points = lines(v).map(function (l) { var p = l.split('|').map(function (x) { return x.trim(); }); return p.length >= 3 && p[1] ? [p[0] || '•', p[1], p.slice(2).join(' | ')] : null; }).filter(Boolean);
  };
  w.cxCap = function (k, f, v) {
    var x = w.CED.caps[k]; if (!x) return;
    if (f == 'out' || f == 'steps') x[f] = lines(v); else if (f == 'tools') x[f] = commas(v);
    else if (f == 'mods') x[f] = String(v || '').split(/[\s,]+/).map(Number).filter(function (n) { return n > 0; });
    else x[f] = v;
  };
  w.cxCapAct = function (a, k) {
    var L = w.CED.caps = w.CED.caps || [];
    if (a == 'add') L.push({ id: 'p' + w.cxUid(), e: '🛠️', t: '', brief: '', out: [], tools: [], mods: [], steps: [] });
    if (a == 'del') { if (!w.confirmDel('capstone project')) return; L.splice(k, 1); }
    if (a == 'up' && k > 0) L.splice(k - 1, 0, L.splice(k, 1)[0]);
    if (a == 'dn' && k < L.length - 1) L.splice(k + 1, 0, L.splice(k, 1)[0]);
    w.adRender(); var e = w.$('cxp_caps'); if (e) e.scrollIntoView({ block: 'start' });
  };
  // a course whose syllabus is generated from its outline: load that syllabus into the Syllabus tab
  w.cxSylLoad = function () {
    var c = w.cf(w.CE); if (!c) return;
    w.CED.cur = w.mods(c).map(function (m) {
      return { u: w.cxUid(), t: String(m.t).replace(/^Module \d+:\s*/, ''), ex: '', qs: [],
        ls: (m.ls || []).map(function (l) { return { u: l.id || w.cxUid(), id: l.id, ty: 'read', t: l.t, du: String(l.m || '').replace(/^[^·]*·\s*/, ''), url: '', tx: (l.p || []).join('\n') || l.t }; }) };
    });
    foldRest(w.CED); w.CXT = 'syl'; w.adRender(); var e = w.$('cx_cur'); if (e) e.scrollIntoView({ block: 'start' });
    w.sw({ toast: true, position: 'top-end', icon: 'success', title: 'Syllabus loaded: edit it, then save', timer: 2600, showConfirmButton: false });
  };

  function ta(id, lbl, val, on, rows, ph, help) {
    return '<label for="' + id + '">' + lbl + '</label>' + (help ? '<p class="meta cxhelp">' + help + '</p>' : '') +
      '<textarea id="' + id + '" rows="' + (rows || 3) + '" oninput="' + on + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + '>' + esc(val) + '</textarea>';
  }
  function panel(id, body, sub) {
    var t = TABS.filter(function (x) { return x[0] == id; })[0];
    return '<section class="cxp" id="cxp_' + id + '"><h4>' + t[1] + ' ' + t[2] + '</h4>' + (sub ? '<p class="meta cxhelp">' + sub + '</p>' : '') + body + '</section>';
  }
  function capEd(x, k) {
    var on = function (f) { return 'cxCap(' + k + ',\'' + f + '\',this.value)'; };
    return '<div class="cxl"><div class="jb"><b>Project ' + (k + 1) + '</b><span style="display:flex;gap:4px">' +
      '<button type="button" class="btn o" title="Move up" aria-label="Move up" onclick="cxCapAct(\'up\',' + k + ')">↑</button><button type="button" class="btn o" title="Move down" aria-label="Move down" onclick="cxCapAct(\'dn\',' + k + ')">↓</button>' +
      '<button type="button" class="btn o" onclick="cxCapAct(\'del\',' + k + ')">✕ Remove</button></span></div>' +
      '<div class="cxcap"><div><label for="cx_cap' + k + '_e">Icon</label><input id="cx_cap' + k + '_e" maxlength="4" value="' + esc(x.e) + '" oninput="' + on('e') + '"></div>' +
      '<div><label for="cx_cap' + k + '_t">Project title *</label><input id="cx_cap' + k + '_t" value="' + esc(x.t) + '" oninput="' + on('t') + '" placeholder="e.g. Smart irrigation controller"></div></div>' +
      ta('cx_cap' + k + '_b', 'Short description *', x.brief, on('brief'), 2, 'What the learner builds') +
      '<div class="two"><div>' + ta('cx_cap' + k + '_o', 'What learners can show at the end (one per line)', (x.out || []).join('\n'), on('out'), 3) + '</div>' +
      '<div>' + ta('cx_cap' + k + '_s', 'Steps (one per line)', (x.steps || []).join('\n'), on('steps'), 3) + '</div></div>' +
      '<div class="two"><div><label for="cx_cap' + k + '_tl">Tools (comma separated)</label><input id="cx_cap' + k + '_tl" value="' + esc((x.tools || []).join(', ')) + '" oninput="' + on('tools') + '"></div>' +
      '<div><label for="cx_cap' + k + '_m">Modules it uses (numbers, e.g. 1, 3, 4)</label><input id="cx_cap' + k + '_m" value="' + esc((x.mods || []).join(', ')) + '" oninput="' + on('mods') + '"></div></div></div>';
  }
  // the texts of one tab (id: see TABS)
  w.cxPanel = function (id) {
    var c = w.CED, P = c.plc || { stats: [], points: [], note: '' }, h = {};
    h.ov = panel('ov',
      ta('cx_ov', 'Course introduction', c.ov, 'cxX(\'ov\',\'\',this.value)', 3, 'A few sentences at the top of the course page', 'Empty: the short summary is shown.') +
      ta('cx_biz', 'How it is used in business', c.biz, 'cxX(\'biz\',\'\',this.value)', 3, 'Why companies need these skills'),
      '“Main topics” come from the syllabus modules and “You will be able to” from the first 3 learning outcomes.');
    h.learn = panel('learn',
      ta('cx_l', 'What you will learn * (one per line)', c.l.join('\n'), 'cxSet(\'l\',cxLines(this.value))', 5) +
      '<div class="two"><div><label for="cx_k">Skills / tags (comma separated)</label><input id="cx_k" value="' + esc(c.k.join(', ')) + '" oninput="cxSet(\'k\',this.value.split(\',\').map(function(x){return x.trim()}).filter(Boolean))" placeholder="e.g. AWS, EC2, S3"></div>' +
      '<div><label for="cx_tech">Technologies &amp; tools (comma separated)</label><input id="cx_tech" value="' + esc((c.tech || []).join(', ')) + '" oninput="cxX(\'tech\',\'commas\',this.value)" placeholder="e.g. Python, Excel, Power BI"></div></div>',
      '“Topics covered” lists the syllabus modules.');
    h.syl = panel('syl',
      '<div class="two"><div>' + ta('cx_pre', 'Prerequisites (one per line)', (c.pre || []).join('\n'), 'cxSet(\'pre\',cxLines(this.value))', 3, 'e.g. Basic computer skills') + '</div>' +
      '<div><label for="cx_mode">Mode (optional)</label><input id="cx_mode" value="' + esc(c.mode || '') + '" oninput="cxSet(\'mode\',this.value)" placeholder="e.g. Online / Self-paced">' +
      '<label for="cx_start">Schedule start date (optional)</label><input id="cx_start" type="date" value="' + esc(c.start || '') + '" onchange="cxSet(\'start\',this.value)"><p class="meta">Learners can enroll and pay now. Lessons open on this day; until then they see a countdown.</p></div></div>');
    h.caps = panel('caps',
      (c.caps || []).map(capEd).join('') + '<button type="button" class="btn o" onclick="cxCapAct(\'add\')">+ Add capstone project</button>',
      'Learners pick one project in My Learning; it shows only the lessons of its modules. Learners who already picked a project keep it.' + (c.caps && c.caps.length ? '' : ' No projects: the course page leaves this tab out.'));
    h.ind = panel('ind',
      ta('cx_why', 'Industry relevance', c.why, 'cxX(\'why\',\'\',this.value)', 3, 'Why this skill matters to employers', 'Empty: the Industry tab is hidden.') +
      '<div class="two"><div>' + ta('cx_apps', 'Real-world applications (one per line)', (c.apps || []).join('\n'), 'cxX(\'apps\',\'lines\',this.value)', 4) + '</div>' +
      '<div>' + ta('cx_ind', 'Industries that hire (one per line)', (c.ind || []).join('\n'), 'cxSet(\'ind\',cxLines(this.value))', 4, 'e.g. IT services') + '</div></div>');
    h.out = panel('out', ta('cx_o', 'Learning outcomes (one per line)', c.o.join('\n'), 'cxSet(\'o\',cxLines(this.value))', 5));
    h.car = panel('car',
      ta('cx_jr', 'Job roles (one per line)', (c.jr || []).join('\n'), 'cxSet(\'jr\',cxLines(this.value))', 4, 'e.g. Cloud Support Associate') +
      ta('cx_sal', 'Fresher salary ranges (one per line: Role | min LPA | max LPA)', (c.sal || []).map(function (x) { return x[0] + ' | ' + x[1] + ' | ' + x[2]; }).join('\n'), 'cxSet(\'sal\',cxSal(this.value))', 4, 'e.g. Cloud Support Associate | 3 | 5',
        'LPA = lakhs per year. A role’s range shows under it; the assistant shows monthly and yearly pay.'));
    h.plc = panel('plc',
      ta('cx_pst', 'Highlight numbers (one per line: number | label)', (P.stats || []).map(function (x) { return x[0] + ' | ' + x[1]; }).join('\n'), 'cxPlc(\'stats\',this.value)', 4, '100% | Placement assistance') +
      ta('cx_ppt', 'Support points (one per line: icon | title | description)', (P.points || []).map(function (x) { return x[0] + ' | ' + x[1] + ' | ' + x[2]; }).join('\n'), 'cxPlc(\'points\',this.value)', 6, '📄 | Resume & portfolio | Build an ATS-friendly resume') +
      ta('cx_pnote', 'Note under the section', P.note || '', 'cxPlc(\'note\',this.value)', 2),
      'Starts with the placement text every course uses; changes here apply to this course only.');
    return h[id] || '';
  };

  /* ---------- course 1: switch to the editable curriculum ---------- */
  w.cx1Convert = function () {
    var DM = w.DRIVE_MEDIA, mv = (w.CED && w.CED.mv) || {};
    var slide = function (f) { var k = String(f).replace(/\.pptx?$/i, ''); return DM && DM.s3Slide ? DM.s3Slide(k) : 'slides/' + f; };
    var vid = function (p) { return DM && DM.s3Video ? DM.s3Video(p) : p + '.mp4'; };
    w.CED.cur = w.MD.map(function (x, n) {
      var k = n + 1, ls = [];
      x.p.forEach(function (p, j) {
        var id = 'm' + k + 'p' + (j + 1);
        ls.push({ u: id, id: id, ty: 'doc', t: p[2], du: p[1] + ' slides', url: slide(p[0]), tx: '' });
        var parts = p[3] ? [].concat(p[3]) : [];
        parts.forEach(function (v, q) {
          var vid0 = 'm' + k + 'v' + (j + 1), vid1 = q ? vid0 + '-' + (q + 1) : vid0;
          ls.push({ u: vid1, id: vid1, ty: 'video', t: p[2] + (parts.length > 1 ? ' (part ' + (q + 1) + ')' : ''), du: q ? '' : (p[4] || ''), url: vid(v), tx: '' });
        });
      });
      var qs = ((w.NQ && w.NQ[k]) || w.QSET['m' + k + 'q'] || []).map(function (q) { return { q: q[0], o: q[1].slice(), a: q[2] }; });
      return { u: 'm' + k, t: x.t, ls: ls, qs: qs, qid: 'm' + k + 'q', evid: 'm' + k + 'ev', ev: mv[n] || '', pmk: 60 };
    });
    foldRest(w.CED); w.CXT = 'syl'; w.adRender();
    w.sw({ icon: 'success', title: 'Curriculum is now editable', html: 'All ' + w.CED.cur.length + ' modules, their slides, videos and MCQ tests are loaded into the editor.<br>Learners keep their progress. Click <b>Save course</b> to publish your changes.', confirmButtonText: 'OK' });
  };

  /* ---------- editor state: materials and job copies ---------- */
  function wrap(n, after) { var f = w[n]; if (typeof f != 'function') return; w[n] = function () { var r = f.apply(this, arguments); after.apply(this, arguments); return r; }; }
  function startJobs() { w.CEJ = JSON.parse(JSON.stringify(w.JOBS)); w.CEJR = JSON.parse(JSON.stringify(w.JR || {})); }
  wrap('cxEdit', function (i) {
    var c = w.cf(i); if (!w.CED || !c) return;
    w.CED.mat = JSON.parse(JSON.stringify(c.mat || []));
    (w.CED.cur || []).forEach(function (m) { if (!m.u) m.u = w.cxUid(); });
    startJobs(); w.adRender();
  });
  wrap('cxNew', function () { if (w.CED) { w.CED.mat = []; startJobs(); w.adRender(); } });
  var _save = w.cxSave;
  if (_save) w.cxSave = function () {
    var cej = w.CEJ, cejr = w.CEJR, ced = w.CED;
    var r = _save.apply(this, arguments);
    if (w.CED == null && ced && cej) { // saved: publish the edited job listings too
      var chJ = JSON.stringify(cej) != JSON.stringify(w.JOBS), chR = JSON.stringify(cejr) != JSON.stringify(w.JR || {});
      if (chJ) { w.JOBS = cej; w.sv('sf_jobs', cej); }
      if (chR) { w.JR = cejr; w.sv('sf_jr', cejr); }
      w.CEJ = null; w.CEJR = null;
      if ((chJ || chR) && w.courseSyncPush) setTimeout(function () { w.courseSyncPush(true); }, 120);
    }
    return r;
  };

  /* ---------- learner side ---------- */
  // module explanation text above the first step of the module
  var _player = w.cxPlayer;
  if (_player) w.cxPlayer = function (l) {
    var h = _player.apply(this, arguments);
    return l && l.ex ? '<div class="card mex"><b>📘 About this module</b><p>' + esc(l.ex).replace(/\n{2,}/g, '</p><p>').replace(/\n/g, '<br>') + '</p></div>' + h : h;
  };
  // course materials in My Learning → Resources; the files of a lesson, then of its module, under the lesson
  function mats(c, mi, li) { var o = mi == null ? c : c && c.cur && c.cur[mi]; if (li != null) o = o && o.ls[li]; return (o && o.mat || []).filter(function (x) { return x && String(x.url || '').trim(); }); }
  w.matHtml = function (c) {
    var L = mats(c); if (!L.length) return '';
    return '<h4 style="margin:16px 0 8px">📎 Course materials</h4><p class="meta" style="margin:0 0 8px">Open a file to read it here. View only.</p>' +
      L.map(function (x, k) { return '<details class="matd" ontoggle="matOpen(this,' + c.i + ',' + k + ')"><summary>' + esc(x.t || 'Material ' + (k + 1)) + '</summary><div class="matb"></div></details>'; }).join('');
  };
  w.modMatN = function (c, mi) { return mi == null ? 0 : mats(c, mi).length; };
  w.lsMat = function (c, l) {
    var m = l && l.cx && l.cmi != null && c && c.cur && c.cur[l.cmi], li = m ? m.ls.findIndex(function (x) { return x.u === l.cx.u; }) : -1;
    return li < 0 ? '' : matList(c, l.cmi, li);
  };
  w.modMat = function (c, mi) { return mi == null ? '' : matList(c, mi); };
  function matList(c, mi, li) {
    var L = mats(c, mi, li), at = li == null ? mi : mi + ',' + li, name = 'Materials for this ' + (li == null ? 'module' : 'lesson'); if (!L.length) return '';
    return '<section class="card modm' + (li == null ? '' : ' lsnm') + '" aria-label="' + name + '"><h4>' + ic('clip') + ' ' + name + ' <span class="cxmm-n">' + L.length + '</span></h4>' +
      L.map(function (x, k) { return '<details class="matd" ontoggle="matOpen(this,' + c.i + ',' + k + ',' + at + ')"><summary>' + kindTag(x.url) + '<span>' + esc(x.t || 'Material ' + (k + 1)) + '</span></summary><div class="matb"></div></details>'; }).join('') + '</section>';
  }
  w.matOpen = function (el, ci, k, mi, li) {
    if (!el.open) return;
    var b = el.querySelector('.matb'); if (!b || b.getAttribute('data-on')) return; b.setAttribute('data-on', '1');
    var x = mats(w.cf(ci), mi, li)[k]; if (!x) return;
    if (fileKind(x.url)[1] == 'i') {
      var pic = function (u) { b.innerHTML = u ? '<img class="mati" draggable="false" oncontextmenu="return false" src="' + esc(u) + '" alt="' + esc(x.t || '') + '">' : '<p class="meta">🔒 This file opens only for enrolled learners. Please log in again.</p>'; };
      var pk = w.sbmKey && w.sbmKey(x.url);
      if (pk && w.sbmSigned) { b.innerHTML = '<p class="meta">⏳ Opening the picture…</p>'; w.sbmSigned(pk, pic); } else pic(String(x.url).trim());
      return;
    }
    // a .zip (lab files, code) cannot be shown in the page: the learner downloads it
    if (/\.zip(\?|#|$)/i.test(x.url) || /\.zip$/i.test(String(x.t || ''))) {
      var url = String(x.url).trim(), key = w.sbmKey && w.sbmKey(url);
      var a = function (u) { b.innerHTML = '<p class="meta" style="margin:8px 0">ZIP file: download it and open it on your computer.</p><a class="btn" href="' + esc(u) + '" download target="_blank" rel="noopener">⬇ Download ' + esc(x.t || 'ZIP') + '</a>'; };
      if (!key) return a(url);
      b.innerHTML = '<p class="meta">⏳ Preparing the download…</p>';
      return w.sbmSigned ? w.sbmSigned(key, function (u) { if (u) a(u); else b.innerHTML = '<p class="meta">🔒 This file opens only for enrolled learners. Please log in again.</p>'; }) : null;
    }
    var v = /\.(mp4|m4v|webm|mov|ogg)(\?|#|$)/i.test(x.url) || /youtu|vimeo/i.test(x.url);
    b.innerHTML = w.cxPlayer({ id: 'mat_' + ci + (mi == null ? '' : '_m' + mi) + (li == null ? '' : '_l' + li) + '_' + k, t: x.t, cx: { ty: v ? 'video' : 'doc', url: String(x.url).trim() } });
  };

  var G = '#admin #cx_top ', css = '#cx_top{padding:0!important;overflow:visible}#cx_top>.cxpane,#cx_top>#cx_err{margin:18px 22px}.cxpane[hidden],.cxmd[hidden],.cxqw[hidden]{display:none!important}' +
    // header: name, status, size, buttons on a soft wave
    '.cxhd{display:flex;gap:16px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:24px 22px;border-radius:16px 16px 0 0;background:radial-gradient(120% 160% at 78% 130%,rgba(11,50,114,.13) 0 38%,transparent 39%),radial-gradient(90% 150% at 98% -40%,rgba(141,198,63,.2) 0 46%,transparent 47%),linear-gradient(100deg,#fff 30%,#eaf0fa)}' +
    '.cxhd-t{min-width:0;flex:1 1 300px}.cxhd h2{margin:0;font-size:24px;color:#0f1f3d;overflow-wrap:anywhere}.cxhd p{margin:4px 0 0;color:#55606e;font-size:14px}.cxhd-b{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.cxhd-b .btn{display:inline-flex;gap:8px;align-items:center}.cxhd-b .btn.o{background:#fff}' +
    '.cxst{display:inline-block;vertical-align:4px;margin-left:6px;border-radius:8px;padding:3px 10px;font:700 12px Inter,sans-serif;background:#eef1f5;color:#4b5768}.cxst.l{background:#e4f4d3;color:#3d6b0e}.cxst.s{background:#fff0d6;color:#8a5200}.cxst.h{background:#fde3e3;color:#a12626}' +
    '.cxtabs{position:sticky;top:0;z-index:4;display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;padding:0 14px;background:#fff;border-bottom:1px solid #e3e8ef}.cxtabs button{flex:none;border:0;border-bottom:3px solid transparent;background:none;padding:14px 14px 11px;font:600 14.5px Inter,sans-serif;color:#55606e;cursor:pointer}.cxtabs button:hover{color:#0b3272}.cxtabs button.on{color:#0b3272;border-bottom-color:#76b82a}' +
    '.cxi{display:inline-grid;place-items:center;width:34px;height:34px;flex:none;border:1px solid transparent;border-radius:9px;background:none;color:#4b5768;cursor:pointer;padding:0;margin:0}.cxi:hover{background:#eaf0fa;color:#0b3272}.cxi.yes{background:#e8f7ee;color:#12803c}.cxi.no{background:#fdeeee;color:#b42318}.cxhd-x{background:#fff;border-color:#dfe6ee}' +
    '.cxlk{display:inline-flex;align-items:center;gap:6px;border:0;background:none;color:#0b3272;font:600 14px Inter,sans-serif;padding:8px 10px;border-radius:9px;cursor:pointer}.cxlk:hover{background:#eaf0fa}' +
    '.cxbox{border:1px solid #e3e8ef;border-radius:14px;padding:16px 18px;margin:0 0 14px;background:#fff}.cxbox>h3{margin:0 0 4px;font-size:17px}.cxbox>h3+p.meta{margin-bottom:12px!important}' +
    // syllabus
    '.cxsh{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 12px}.cxsh h3{margin:0;font-size:19px}.cxsh p{margin:2px 0 0;font-size:13px}' +
    '.cxm{border:1px solid #e3e8ef;border-radius:14px;margin:0 0 12px;background:#fff}.cxm>summary{display:flex;align-items:center;gap:14px;padding:13px 16px;cursor:pointer;list-style:none;border-radius:14px}.cxm>summary::-webkit-details-marker,.cxmn>summary::-webkit-details-marker{display:none}.cxm[open]>summary{border-bottom:1px solid #e8edf3;border-radius:14px 14px 0 0;background:#f6f8fc}' +
    '.cxno{display:grid;place-items:center;width:38px;height:38px;flex:none;border-radius:10px;background:#eef1f5;color:#4b5768;font:700 14px Inter,sans-serif}.cxm[open] .cxno{background:#0b3272;color:#fff}.cxm-t{flex:1;min-width:0;font-size:15.5px;color:#0f1f3d;overflow-wrap:anywhere}.cxm-n{font-size:13px;color:#55606e;white-space:nowrap}.cxch{display:grid;color:#55606e;transition:transform .2s}.cxm[open] .cxch{transform:rotate(180deg)}' +
    '.cxm-b{padding:8px 16px 16px;container-type:inline-size}.cxm-act{display:flex;justify-content:flex-end;align-items:center;gap:2px;flex-wrap:wrap}.cxmd{border:1px solid #e3e8ef;border-radius:12px;padding:4px 14px 14px;margin:4px 0 14px;background:#fbfcfe}' +
    '.cxgw{border:1px solid #e8edf3;border-radius:12px}.cxg{display:grid;grid-template-columns:20px 38px minmax(150px,1fr) 128px 108px minmax(130px,210px) 76px;gap:12px;align-items:center;padding:9px 12px}.cxgh{background:#f6f8fb;border-radius:12px 12px 0 0;font:600 12.5px Inter,sans-serif;color:#55606e}.cxgr{border-top:1px solid #eef1f5}.cxgr.ed{background:#f4f7fc;box-shadow:inset 3px 0 0 #0b3272}.cxgr.over{box-shadow:inset 0 2px 0 #0b3272}' +
    '.cxdg{display:grid;color:#a3adba;cursor:grab}.cxic{display:grid;place-items:center;width:36px;height:36px;border-radius:10px;background:#eaf0fa;color:#0b3272}.cxic.doc{background:#ffeedd;color:#c25a07}.cxic.read{background:#eef1f5;color:#4b5768}.cxic.test{background:#eff7e1;color:#4a7a10}.cxgr b.cxgt{font-size:14.5px;font-weight:600;color:#0f1f3d;min-width:0;overflow-wrap:anywhere}' +
    G + '.cxg input,' + G + '.cxg select{margin:0;padding:8px 10px;font-size:13.5px;min-height:0;height:38px;width:100%;min-width:0;box-sizing:border-box}' + G + '.cxg select{padding-right:28px;background:#fff url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2712%27 height=%2712%27 fill=%27none%27 stroke=%27%2355606e%27 stroke-width=%272%27%3E%3Cpath d=%27m2 4 4 4 4-4%27/%3E%3C/svg%3E") no-repeat right 9px center}.cxtyx{font-size:13.5px;padding:8px 10px;color:#1f2d44}.cxpl{justify-self:start;max-width:100%;box-sizing:border-box;padding:5px 11px;border-radius:8px;background:#f1f4f8;color:#334155;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cxpl.f{background:#eaf0fa;color:#0b3272}.cxpl.no{background:none;padding-left:0;color:#8a94a3}' +
    '.cxac{display:flex;gap:4px;justify-content:flex-end}.cxgh span:last-child{text-align:right}.cxrs{display:flex;gap:4px;min-width:0}.cxrs .cxi{border-color:#dfe6ee;background:#fff}.cxtx{grid-column:3/-1;margin:0}.cxaws>label{display:block;margin:0 0 6px;font:600 13px Inter,sans-serif;letter-spacing:0;text-transform:none;color:#334155}.cxopt{font:500 12px Inter,sans-serif;font-weight:500;color:#55606e;background:#e8eef8;border-radius:6px;padding:2px 7px;margin-left:4px}.cxaws .cxrs{gap:8px;flex-wrap:wrap}.cxaws .cxrs input[type]{display:none}.cxaws .cxrs>input{flex:1 1 220px;width:auto}.cxaws .btn{flex:none;display:inline-flex;gap:8px;align-items:center;margin:0;padding:0 16px;min-height:38px;font-size:13.5px}.cxadd{display:inline-flex;gap:6px;align-items:center;cursor:pointer;background:#e8eef8!important;color:#0b3272!important;font-weight:600!important}.cxadd svg{width:15px;height:15px;flex:none}.cxadd:hover{background:#d9e4f5!important}' +
    '.cxmn{position:relative;display:inline-block}.cxmn>summary{list-style:none}.cxmn>div{position:absolute;right:0;top:38px;z-index:6;min-width:170px;padding:6px;background:#fff;border:1px solid #e3e8ef;border-radius:12px;box-shadow:0 14px 34px -12px rgba(15,31,61,.35)}.cxmn button{display:block;width:100%;text-align:left;border:0;background:none;border-radius:8px;padding:9px 12px;font:500 14px Inter,sans-serif;color:#1f2d44;cursor:pointer}.cxmn button:hover{background:#f1f5fb}.cxmn button.del{color:#b42318}' +
    '.cxgr.as .cxac{padding-right:38px}.cxqw{margin-top:12px}.cxbar{position:sticky;bottom:0;z-index:5;display:flex;gap:10px;background:#fff;padding:14px 22px;border-top:1px solid #e3e8ef;border-radius:0 0 16px 16px}' +
    // narrow: each lesson is a small card (icon, title, actions; then type, time and file)
    '@container (max-width:760px){.cxgh{display:none}.cxg{grid-template-columns:38px minmax(0,1fr) minmax(0,1fr) auto;gap:8px 10px}.cxgr:first-of-type{border-top:0}.cxdg,.cxgr.as>span:first-child{display:none}.cxic{grid-row:1}.cxgt{grid-column:2/4;grid-row:1}.cxac{grid-column:4;grid-row:1}.cxg>.cxty,.cxg>.cxtyx{grid-column:1/3}.cxg>.cxty~*:not(.cxac):not(.cxtx){grid-column:3/-1}.cxg>.cxty~.cxpl.f,.cxg>.cxty~.cxrs,.cxg>.cxtyx~.cxpl.f{grid-column:1/-1!important}.cxg>.cxtyx~.cxpl:not(.f){grid-column:3/-1}.cxtx{grid-column:1/-1}}' +
    '.cxsd{width:150px;min-width:150px;margin:0}.cxl{border:1px solid var(--ln);border-radius:12px;padding:12px;margin:8px 0;background:var(--sf)}.cxh{font-size:15px}.cxsm{text-transform:none;letter-spacing:0;font-weight:500;font-size:12.5px}' +
    '.cxev{border:1px dashed var(--ln2,var(--ln));border-radius:12px;padding:12px;margin:14px 0 4px}.cxq{margin-top:18px}' +
    '.cxq-set{display:flex;gap:14px;flex-wrap:wrap;align-items:flex-end;margin:6px 0 8px}.cxq-set label{margin:0}.cxq-set input[type=number]{width:110px;display:block;margin-top:4px}' +
    '.cxck{display:flex;gap:8px;align-items:center;text-transform:none;letter-spacing:0;font-weight:500;margin:0}.cxck input{width:auto;margin:0}' +
    '.cxopts{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:8px;margin:8px 0}.cxo{display:flex;gap:6px;align-items:center}.cxo input[type=radio]{width:auto;flex:none}.cxo input:not([type]){flex:1;min-width:0}.cxo .btn{padding:6px 10px}' +
    '.cxup{text-transform:none;letter-spacing:0}.cxtools{display:flex;gap:2px;flex-wrap:wrap;align-items:center}.cxjd{margin:12px 0}.cxjd>summary{cursor:pointer;margin-bottom:4px}.cxjadd{margin-top:14px;background:var(--sf2)}' +
    '.mex{background:var(--soft);margin:0 0 12px;line-height:1.65}.mex p{margin:6px 0 0}' +
    '.matd{border:1px solid var(--ln);border-radius:12px;margin:8px 0;background:var(--sf)}.matd>summary{cursor:pointer;padding:12px 14px;font-weight:600}.matb{padding:0 12px 12px}' +
    '.cxmm{border:1px dashed #b9c7dc;border-radius:12px;padding:14px;margin-top:14px;background:#fbfcfe;transition:background .15s,border-color .15s}.cxmm.on{background:#eff7e1;border-color:#76b82a}.cxmm-h{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap}.cxmm-h>div:first-child{flex:1 1 260px;min-width:0}.cxmm-h b,.modm h4{display:flex;align-items:center;gap:8px;font-size:15px;color:#0f1f3d}.cxmm-h p{margin:2px 0 0;font-size:13px}.cxmm-b{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.cxmm-b .btn{display:inline-flex;gap:8px;align-items:center;margin:0}.cxmm-n{display:inline-grid;place-items:center;min-width:22px;height:22px;padding:0 6px;box-sizing:border-box;border-radius:999px;background:#e8eef8;color:#0b3272;font:700 12px Inter,sans-serif}.cxmm-e{margin:12px 0 0;padding:16px;text-align:center;font-size:13.5px;color:#55606e;background:#f4f7fc;border-radius:10px}' +
    '.cxmm.lsnm{margin-top:4px;background:#fff}.cxgm{min-width:0}.cxgm b{display:block;font:inherit;overflow-wrap:anywhere}.cxlm{display:inline-flex;align-items:center;gap:5px;margin:3px 0 0;padding:0;border:0;background:none;color:#15428f;font:600 12.5px Inter,sans-serif;cursor:pointer}.cxlm svg{width:13px;height:13px;flex:none}.cxlm:hover{text-decoration:underline}' +
    '.cxmr{display:grid;grid-template-columns:52px minmax(0,1.2fr) minmax(0,1fr) 34px;gap:10px;align-items:center;margin-top:10px}.mk{display:grid;place-items:center;width:52px;height:30px;box-sizing:border-box;flex:none;border-radius:8px;background:#eef1f5;color:#4b5768;font:800 11px Inter,sans-serif;letter-spacing:.03em}.mk.p{background:#ffeedd;color:#b04f04}.mk.f{background:#fde8e8;color:#a12626}.mk.d,.mk.v{background:#e8eef8;color:#0b3272}.mk.x,.mk.i{background:#eff7e1;color:#43700d}' + G + '.cxmr input{margin:0;padding:8px 10px;font-size:13.5px;min-height:0;height:38px;width:100%;min-width:0;box-sizing:border-box}@container (max-width:560px){.cxmr{grid-template-columns:52px minmax(0,1fr) 34px}.cxmr>:nth-child(3){grid-column:2/3;grid-row:2}.cxmr>.cxmn{grid-column:3;grid-row:1}}' +
    '.modm{margin:16px 0;padding:16px}.modm h4{margin:0 0 10px}.modm .matd>summary{display:flex;align-items:center;gap:12px;list-style:none}.modm .matd>summary::-webkit-details-marker{display:none}.modm .matd>summary>span:last-child{min-width:0;overflow-wrap:anywhere}.modm .matd>summary:after{content:"";width:8px;height:8px;flex:none;margin:0 4px 0 auto;border:solid #55606e;border-width:0 2px 2px 0;transform:rotate(45deg)}.modm .matd[open]>summary:after{transform:rotate(-135deg)}.modm .matd:last-child{margin-bottom:0}.matv,.mati{display:block;width:100%;height:auto;border-radius:10px;background:#0f1f3d}.mati{background:none}' +
    '.cxp{border:1px solid var(--ln);border-radius:16px;padding:16px 18px;margin:0 0 14px;background:var(--sf);scroll-margin-top:80px}.cxp>h4{margin:0 0 4px;font-size:17px}.cxhelp{margin:0 0 8px;font-size:12.5px}.cxp label{margin-top:10px}.cxp>label:first-of-type{margin-top:4px}' +
    '.cxcap{display:grid;grid-template-columns:90px 1fr;gap:10px}#cx_cur{scroll-margin-top:90px}' +
    '@media(max-width:600px){#cx_top>.cxpane,#cx_top>#cx_err{margin:12px}.cxhd{padding:16px 14px;position:relative}.cxhd-t{padding-right:44px}.cxhd-x{position:absolute;top:14px;right:14px}.cxhd h2{font-size:20px}.cxtabs{padding:0 4px}.cxp,.cxbox{padding:12px}.cxm>summary{padding:11px 10px;gap:10px;flex-wrap:wrap}.cxm-n{order:5;width:100%;padding-left:48px;margin-top:-8px}.cxm-b{padding:4px 8px 12px}.cxl{padding:10px}.cxev{padding:10px}.cxbar{padding:12px 14px}.cxbar .btn{flex:1}}';
  try { var st = w.document.createElement('style'); st.textContent = css; w.document.head.appendChild(st); } catch (e) { /* no head */ }
})(window);
