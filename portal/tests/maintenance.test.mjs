// The "503 · Under maintenance" screen (public/maintenance.js): only when the server really does not answer /health,
// never for one slow or failed API call (it showed by mistake before).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { JSDOM } from 'jsdom';

const SRC = fs.readFileSync(new URL('../../public/maintenance.js', import.meta.url), 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function page(health) {
  const dom = new JSDOM('<!doctype html><html><head></head><body></body></html>', { url: 'https://site.test/courses', runScripts: 'outside-only' });
  const w = dom.window, calls = { health: 0 }, timers = new Set(); let stopped = false;
  // the 3 s re-check runs at once here; end() stops the screen's own "checking again" timer
  w.setTimeout = (fn, ms) => { if (stopped) return 0; const t = setTimeout(() => { timers.delete(t); if (!stopped) fn(); }, Math.min(ms, 20)); timers.add(t); return t; };
  w.clearTimeout = (t) => { clearTimeout(t); timers.delete(t); };
  w.fetch = (url) => {
    if (String(url).endsWith('/health')) { calls.health++; const ok = health(calls.health); return ok === 'throw' ? Promise.reject(new Error('net')) : Promise.resolve({ ok, status: ok ? 200 : 502 }); }
    return Promise.resolve({ status: 504, clone() { return this; }, json: () => Promise.resolve({}) });
  };
  w.eval(SRC);
  return { w, calls, shown: () => !!w.document.getElementById('ig-mnt'), end() { stopped = true; timers.forEach(clearTimeout); w.close(); } };
}

test('a slow API call (504) with the server up: no maintenance screen', async () => {
  const p = page(() => true);
  await p.w.fetch('/api/payments/ccavenue/banks'); await sleep(80);
  assert.equal(p.shown(), false); p.end();
});

test('one /health blip while the page opens: no screen, the second check passes', async () => {
  const p = page((n) => (n === 1 ? 'throw' : true));
  await sleep(80);
  assert.equal(p.shown(), false); assert.ok(p.calls.health >= 2, 'checked again before deciding'); p.end();
});

test('the server really down (/health fails twice): the screen shows', async () => {
  const p = page(() => false);
  await sleep(120);
  assert.equal(p.shown(), true);
  assert.match(p.w.document.getElementById('ig-mnt').textContent, /Under maintenance/); p.end();
});
