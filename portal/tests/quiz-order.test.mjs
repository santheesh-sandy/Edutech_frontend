// The server matches a learner's answers to a shuffled module test the same way the portal shuffled it
// (backend src/models/quiz-order.js = qzShuf in public/index.html), and course 1's tests exported for MongoDB
// (backend data/built-in-quizzes.json) are the ones in the portal.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import vm from 'node:vm';
import { BACKEND_DIR } from '../server/backend-dir.mjs';
import { builtInQuizzes } from '../scripts/export-built-in-quizzes.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(root, 'public/index.html'), 'utf8');
const serverFile = join(BACKEND_DIR, 'src/models/quiz-order.js');
const skip = !existsSync(serverFile) && 'ingage-backend not found next to ingage-frontend';

function portalShuffle(email, id, set, o) {
  const a = html.indexOf('function qzShuf('), b = html.indexOf('r.ord={q:qo,o:oa};return r}', a);
  assert.ok(a > 0 && b > a, 'qzShuf found in index.html');
  const ctx = vm.createContext({ US: { email }, QOPT: { [id]: o } });
  vm.runInContext(html.slice(a, b + 'r.ord={q:qo,o:oa};return r}'.length), ctx);
  return ctx.qzShuf(id, set);
}

test('server and portal shuffle a test the same way, for every learner and setting', { skip }, async () => {
  const { quizOrder } = await import(pathToFileURL(serverFile).href);
  const set = Array.from({ length: 7 }, (_, i) => ['Q' + i, ['a', 'b', 'c', 'd'].slice(0, 2 + (i % 3)), i % 2]);
  for (const email of ['ana@x.test', 'Ravi.Kumar@Example.com', 'ப@x.in', '']) {
    for (const o of [{ shq: 1, sho: 0 }, { shq: 0, sho: 1 }, { shq: 1, sho: 1 }]) {
      for (const id of ['c6_m2q', 'c12_m10q', 'custom_q']) {
        const shown = portalShuffle(email, id, set, o);
        const srv = quizOrder(email, id, set.map((q) => ({ options: q[1] })), o);
        assert.deepEqual(srv.questionOrder, Array.from(shown.ord.q));
        assert.deepEqual(srv.optionOrder, Array.from(shown.ord.o, (x) => Array.from(x)));
        // what the learner saw lines up with the original question through that order
        shown.forEach((q, i) => {
          const orig = set[srv.questionOrder[i]];
          assert.equal(q[0], orig[0]);
          assert.deepEqual(Array.from(q[1]), srv.optionOrder[i].map((j) => orig[1][j]));
          assert.equal(srv.optionOrder[i][q[2]], orig[2], 'the shown right answer is the original right answer');
        });
      }
    }
  }
  assert.equal(quizOrder('a@x.test', 'c6_m2q', [], {}), null, 'not shuffled: no order');
});

test('course 1 tests exported for MongoDB are the ones in the portal (run scripts/export-built-in-quizzes.mjs after a change)', { skip }, () => {
  const file = join(BACKEND_DIR, 'data/built-in-quizzes.json');
  assert.ok(existsSync(file), 'data/built-in-quizzes.json is in ingage-backend');
  assert.deepEqual(JSON.parse(readFileSync(file, 'utf8')), JSON.parse(JSON.stringify(builtInQuizzes())));
});
