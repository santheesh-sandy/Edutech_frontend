// The IT Network System Administrator course (course 1) has its module tests (MD + NQ) written in public/index.html,
// not in Admin → Courses. This writes them to data/built-in-quizzes.json in the ingage-backend project; its
// `npm run setup` keeps them in MongoDB (builtInQuizQuestions), so course 1 test results show each question and answer.
// It also writes data/course1-curriculum.json: course 1's modules (slides, videos and MCQ test on Amazon S3) in the form
// Admin → Courses saves, for the backend's `npm run restore-course1` (the 9 modules that have videos).
//   node scripts/export-built-in-quizzes.mjs        (run again after changing those questions or lessons)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { BACKEND_DIR } from '../server/backend-dir.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
function built() {
  const line = readFileSync(join(root, 'public/index.html'), 'utf8').split('\n').find((l) => l.startsWith('var MD=[') && l.includes(',NQ='));
  if (!line) throw new Error('var MD=[…],NQ={…} not found in public/index.html');
  const ctx = vm.createContext({});
  vm.runInContext(line, ctx);
  return ctx;
}
const S3 = 'https://ingage-lms.s3.ap-south-1.amazonaws.com/IT+Network+System+Administrator/';
const s3enc = (p) => String(p).split('/').map((x) => encodeURIComponent(x).replace(/%20/g, '+')).join('/');
// the same lessons and ids as Admin's "switch course 1 to the editor" (course-admin.js cx1Convert): learners keep progress
export function builtInCurriculum() {
  const ctx = built();
  return ctx.MD.map((x, n) => {
    const k = n + 1, lessons = [];
    x.p.forEach((p, j) => {
      const id = 'm' + k + 'p' + (j + 1);
      lessons.push({ lessonCode: id, id, type: 'doc', title: p[2], duration: p[1] + ' slides', fileUrl: S3 + 'slides/' + String(p[0]).replace(/\.pptx?$/i, '') + '.pptx', text: '' });
      const parts = p[3] ? [].concat(p[3]) : [];
      parts.forEach((v, q) => {
        const v0 = 'm' + k + 'v' + (j + 1), vid = q ? v0 + '-' + (q + 1) : v0;
        lessons.push({ lessonCode: vid, id: vid, type: 'video', title: p[2] + (parts.length > 1 ? ' (part ' + (q + 1) + ')' : ''), duration: q ? '' : (p[4] || ''), fileUrl: S3 + s3enc(v) + '.mp4', text: '' });
      });
    });
    return { moduleCode: 'm' + k, title: x.t, lessons, quiz: (ctx.NQ[k] || []).map((q) => ({ question: q[0], options: q[1].slice(), correctOption: q[2] })),
      qid: 'm' + k + 'q', evid: 'm' + k + 'ev', ev: '', pmk: 60 };
  });
}
export function builtInQuizzes() {
  const ctx = built();
  return ctx.MD.map((m, n) => ({
    courseNumber: 1, moduleNumber: n + 1, quizKey: 'course1_module' + (n + 1) + '_quiz', moduleTitle: m.t,
    questions: (ctx.NQ[n + 1] || []).map((q, i) => ({ questionNumber: i + 1, question: q[0], options: q[1], correctOption: q[2] })),
  }));
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const out = join(BACKEND_DIR, 'data', 'built-in-quizzes.json'), list = builtInQuizzes();
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify(list, null, 1) + '\n');
  console.log(`Wrote ${list.length} module tests (${list.reduce((a, m) => a + m.questions.length, 0)} questions) to ${out}`);
  const cur = builtInCurriculum(), out2 = join(BACKEND_DIR, 'data', 'course1-curriculum.json');
  writeFileSync(out2, JSON.stringify(cur, null, 1) + '\n');
  console.log(`Wrote ${cur.length} course 1 modules (${cur.reduce((a, m) => a + m.lessons.length, 0)} lessons) to ${out2}`);
}
