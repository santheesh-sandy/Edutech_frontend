// State and City lists of the checkout and My Profile (public/india-places.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadSite, pick, sleep } from './helpers.mjs';
import { placesFile } from '../scripts/india-places.mjs';

const email = 'asha@test.in';
const opts = (w, id) => [...w.$(id).options].map((o) => o.value);
async function checkout(user = {}) {
  const s = await loadSite({ storage: { sf_sess: JSON.stringify({ email, name: 'Asha R', role: 's' }), sf_users: JSON.stringify({ [email]: { n: 'Asha R', ...user } }) } });
  const { w } = s;
  w.CK = w.C.filter((x) => !x.soon && !x.hid)[2].i;
  w.ckPre(); w.ckView(); w.$('ck').classList.add('on');
  return s;
}

test('the list in public/ is the one of the installed library', async () => {
  assert.equal(readFileSync(new URL('../public/india-places-data.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n'), await placesFile());
});

test('checkout: 36 states, and the city list follows the state', async () => {
  const { w, errors } = await checkout();
  assert.equal(opts(w, 'rs').length, 37);
  assert.equal(w.$('rc').disabled, true, 'no city before a state');
  pick(w, 'rs', 'Tamil Nadu');
  assert.equal(w.$('rc').disabled, false);
  assert.ok(opts(w, 'rc').includes('Coimbatore') && !opts(w, 'rc').includes('Kochi'));
  pick(w, 'rc', 'Coimbatore');
  assert.deepEqual([w.CKF.rs, w.CKF.rc], ['Tamil Nadu', 'Coimbatore']);
  pick(w, 'rs', 'Kerala');
  assert.ok(opts(w, 'rc').includes('Kochi') && !opts(w, 'rc').includes('Coimbatore'));
  assert.deepEqual([w.CKF.rs, w.CKF.rc], ['Kerala', ''], 'a city of another state is not kept');
  pick(w, 'rc', 'Kochi'); w.ckView();
  assert.deepEqual([w.$('rs').value, w.$('rc').value], ['Kerala', 'Kochi'], 'kept when the form is drawn again');
  assert.deepEqual(errors, []);
});

test('checkout: a place that is not listed can be typed', async () => {
  const { w } = await checkout();
  pick(w, 'rs', 'Tamil Nadu'); pick(w, 'rc', '__other');
  assert.equal(w.$('rc_o').hidden, false);
  assert.equal(w.CKF.rc, '', '"Other" itself is never the city');
  w.$('rc_o').value = 'Small <Village>'; w.$('rc_o').dispatchEvent(new w.Event('input', { bubbles: true }));
  assert.equal(w.CKF.rc, 'Small <Village>');
  w.ckFill();
  assert.equal(w.$('rc_o').value, 'Small <Village>', 'the box stays while typing');
  w.ckView();
  assert.equal(w.$('rc').value, 'Small <Village>');
});

test('checkout: the saved address, also with old names or without a state', async () => {
  let { w } = await checkout({ state: 'Karnataka', city: 'bangalore' });
  assert.deepEqual([w.$('rs').value, w.$('rc').value], ['Karnataka', 'Bengaluru']);
  ({ w } = await checkout({ city: 'Chennai' }));
  assert.deepEqual([w.$('rs').value, w.$('rc').value], ['', 'Chennai']);
  pick(w, 'rs', 'Tamil Nadu');
  assert.equal(w.CKF.rc, 'Chennai', 'kept: it is a city of the chosen state');
  ({ w } = await checkout({ state: 'Other', city: 'My Village' }));
  assert.deepEqual([w.$('rs').value, w.$('rc').value], ['', 'My Village']);
});

test('checkout: a profile that arrives late does not mix two states', async () => {
  const { w } = await checkout();
  pick(w, 'rs', 'Kerala');
  const us = w.ld('sf_users', {}); Object.assign(us[email], { state: 'Tamil Nadu', city: 'Chennai' }); w.sv('sf_users', us);
  w.ckFill();
  assert.deepEqual([w.$('rs').value, w.$('rc').value, w.CKF.rc], ['Kerala', '', '']);
});

test('My Profile keeps a saved city that is not listed', async () => {
  const s = await loadSite({ url: 'https://site.test/#learn', storage: { sf_sess: JSON.stringify({ email, name: 'Asha R', role: 's' }), sf_users: JSON.stringify({ [email]: { n: 'Asha R', state: 'Tamil Nadu', city: 'My Village' } }) } });
  const { w } = s;
  const sent = []; w.cloudSaveAccount = (a) => { sent.push(a); return Promise.resolve({ full_name: a.name, city: a.city, state: a.state }); };
  w.CFG.api.url = 'https://api.test';
  w.sdTab('profile'); await sleep(20);
  assert.equal(w.$('sd_c').value, 'My Village');
  w.sdSave(); await sleep(30);
  assert.deepEqual([sent[0].state, sent[0].city], ['Tamil Nadu', 'My Village']);
  pick(w, 'sd_s', 'Kerala');
  assert.equal(w.placeValue('sd_c'), '');
});
