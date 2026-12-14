/* State and City lists for an Indian address (checkout and My Profile). Choosing a state shows that state's cities.
   A place that is not in the list can be typed with "Other". The names are in india-places-data.js. */
(function () {
  var w = window, d = document, P = w.INDIA_PLACES || {}, OTHER = '__other';
  var OLD_STATES = { orissa: 'Odisha', pondicherry: 'Puducherry', uttaranchal: 'Uttarakhand', newdelhi: 'Delhi' };
  var $ = function (id) { return d.getElementById(id); };
  function esc(v) { return String(v || '').replace(/[&<>"']/g, function (x) { return '&#' + x.charCodeAt(0) + ';'; }); }
  function norm(v) { return String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]/g, ''); }
  function cities(state) { return P[state] ? P[state].c.split('|') : []; }
  function match(list, v) { var n = norm(v); return (n && list.filter(function (x) { return norm(x) == n; })[0]) || ''; }

  /** the state's name as in the list ('' when it is not an Indian state) */
  w.placeState = function (v) { return match(Object.keys(P), v) || OLD_STATES[norm(v)] || ''; };
  /** the city's name as in the state's list; old names give the current one (Bangalore → Bengaluru); '' when not listed */
  w.placeCity = function (state, v) {
    var old = (P[state] || {}).o || {}, hit = match(cities(state), v) || match(Object.keys(old), v);
    return old[hit] || hit;
  };

  function opt(value, text, on) { return '<option value="' + esc(value) + '"' + (on ? ' selected' : '') + '>' + esc(text) + '</option>'; }
  function stateOpts(state) { return opt('', 'Select state', !state) + Object.keys(P).map(function (x) { return opt(x, x, x == state); }).join(''); }
  // a saved city that is not in the list (a village, or a profile without a state) stays as a choice of its own
  function cityOpts(state, city) {
    var known = w.placeCity(state, city) || city, list = cities(state);
    if (known && list.indexOf(known) < 0) list = [known].concat(list);
    return opt('', state ? 'Select city' : 'Select state first', !known) + list.map(function (x) { return opt(x, x, x == known); }).join('') +
      (state ? opt(OTHER, 'Other (type your city)') : '');
  }

  /** the two boxes. sid, cid: ids of the State and City lists; cb: name of a function told (state, city) on every change */
  w.placeBoxes = function (sid, cid, state, city, cb) {
    state = w.placeState(state);
    return '<div style="min-width:0"><label for="' + sid + '">State</label><select id="' + sid + '" autocomplete="address-level1" data-city="' + cid + '" data-cb="' + (cb || '') + '">' + stateOpts(state) + '</select></div>' +
      '<div style="min-width:0"><label for="' + cid + '">City</label><select id="' + cid + '" autocomplete="address-level2" data-state="' + sid + '"' + (state || city ? '' : ' disabled') + '>' + cityOpts(state, city) + '</select>' +
      '<input id="' + cid + '_o" data-typed="' + cid + '" maxlength="80" placeholder="Type your city" aria-label="Your city" style="margin-top:8px" hidden></div>';
  };
  /** the chosen or typed city */
  w.placeValue = function (cid) { var c = $(cid); return !c ? '' : c.value == OTHER ? $(cid + '_o').value.trim() : c.value; };
  /** shows a state and city in boxes that are already on the page */
  w.placeSet = function (sid, cid, state, city) {
    var s = $(sid), c = $(cid), o = $(cid + '_o'); if (!s || !c) return;
    state = w.placeState(state); s.value = state;
    c.innerHTML = cityOpts(state, city); c.disabled = !state && !city;
    o.hidden = true; o.value = '';
  };
  function tell(sid, cid) { var f = w[$(sid).getAttribute('data-cb')]; if (typeof f == 'function') f($(sid).value, w.placeValue(cid)); }

  d.addEventListener('change', function (e) {
    var t = e.target, cid = t.getAttribute && t.getAttribute('data-city'), sid = t.getAttribute && t.getAttribute('data-state');
    if (cid) { // another state: the city stays only when that state has it too
      w.placeSet(t.id, cid, t.value, w.placeCity(t.value, w.placeValue(cid)));
      tell(t.id, cid);
    } else if (sid) {
      var o = $(t.id + '_o'); o.hidden = t.value != OTHER; if (o.hidden) o.value = ''; else o.focus();
      tell(sid, t.id);
    }
  });
  d.addEventListener('input', function (e) {
    var cid = e.target.getAttribute && e.target.getAttribute('data-typed');
    if (cid) tell($(cid).getAttribute('data-state'), cid);
  });
})();
