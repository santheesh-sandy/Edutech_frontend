/* maintenance.html (planned maintenance, nginx): the screen at once; the site is back when the home page is no longer
   this page (the backend may be running all along, so /health does not tell) */
(function (w) {
  var M = w.ingageMaintenance;
  if (!M) return;
  M.check = function () {
    return w.fetch('/', { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; })
      .then(function (t) { return !!t && t.indexOf('maintenance-page.js') < 0; }, function () { return false; });
  };
  M.show('planned maintenance');
})(window);
