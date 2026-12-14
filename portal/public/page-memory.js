/* ingage EduTech – a refresh stays on the same page.
 * The address only says which part of the portal is open (#learn, #course, #admin). The rest (dashboard tab, the open
 * course and lesson, the Admin page) is written here for this browser tab ("sf_here" in sessionStorage) and read once
 * when the page is loaded again. Opening the portal in any other way starts fresh: the Courses page
 * (src/components/Courses/LearningPortal.jsx) removes the note unless the browser really refreshed or went back.
 * Loaded before the portal's main script, which uses pageBack() for the open course.
 */
(function (w) {
  'use strict';
  var KEY = 'sf_here', note = null;
  function hash() { return w.location.hash || '#landing'; }
  function path() { try { return w.parent.location.pathname; } catch (e) { return w.location.pathname; } }
  try { note = JSON.parse(w.sessionStorage.getItem(KEY) || 'null'); } catch (e) { /* storage blocked */ }
  if (note && note.hash !== hash()) note = null; // the address asks for another page
  var who = null; try { who = (JSON.parse(w.localStorage.getItem('sf_sess') || 'null') || {}).email || ''; } catch (e) { who = ''; }
  if (note && (note.email || '') !== who) note = null; // another account

  // what was open before the refresh: 'course', 'dash' or 'admin' (undefined when the portal was not refreshed)
  w.pageBack = function (k) { return note ? note[k] : undefined; };
  w.pageKeep = function () {
    try {
      var h = hash(), o = { hash: h, path: path(), email: (w.US && w.US.email) || '' };
      if (h == '#course') o.course = w.CVI;
      if (h == '#learn' && w.dashHere) o.dash = w.dashHere();
      if (h == '#admin') o.admin = w.AT;
      w.sessionStorage.setItem(KEY, JSON.stringify(o));
    } catch (e) { /* storage blocked */ }
  };
  w.addEventListener('load', function () { w.pageKeep(); });
  w.addEventListener('hashchange', function () { setTimeout(w.pageKeep, 0); });
  w.addEventListener('pagehide', w.pageKeep);

  // a course from the backend can arrive after the page opened: show it as soon as it is there
  w.addEventListener('load', function () {
    var id = note && note.course, tries = 0;
    if (!id) return;
    (function again() {
      if (hash() != '#course' || w.CVI != id) return; // moved on
      var cv = w.document.getElementById('cv');
      if (w.cf && w.cf(id) && cv) { if (!cv.querySelector('.two') && w.cvHtml) cv.innerHTML = w.cvHtml(id); return; }
      if (++tries < 60) setTimeout(again, 200);
    })();
  });
})(window);
