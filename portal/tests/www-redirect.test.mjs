// www.ingageedutech.com moves to ingageedutech.com before anything loads: Google sign-in is allowed only there
// (on www Google answers "Access blocked: Error 400: origin_mismatch").
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const FILES = ['../index.html', 'public/index.html'].map((f) => new URL('../' + f, import.meta.url));
const run = (src, href) => {
  const u = new URL(href); let to = null;
  const loc = { hostname: u.hostname, host: u.host, protocol: u.protocol, pathname: u.pathname, search: u.search, hash: u.hash, replace: (x) => { to = x; } };
  new Function('location', src)(loc);
  return to;
};
for (const f of FILES) {
  test('www goes to the main address, keeping the page: ' + f.pathname.split('/').slice(-3).join('/'), () => {
    const html = readFileSync(f, 'utf8');
    const m = /<script>(\/\* www\.ingageedutech\.com[\s\S]*?)<\/script>/.exec(html);
    assert.ok(m, 'the redirect is in the page');
    assert.ok(html.indexOf(m[0]) < html.indexOf('<script', html.indexOf(m[0]) + 1), 'before the other scripts');
    assert.equal(run(m[1], 'https://www.ingageedutech.com/courses?x=1#learn'), 'https://ingageedutech.com/courses?x=1#learn');
    assert.equal(run(m[1], 'https://WWW.ingageedutech.com/lms/index.html'), 'https://ingageedutech.com/lms/index.html');
    assert.equal(run(m[1], 'https://ingageedutech.com/courses'), null, 'the main address stays');
    assert.equal(run(m[1], 'http://localhost:5173/'), null, 'local development stays');
  });
}
