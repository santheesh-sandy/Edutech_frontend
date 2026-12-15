// The pre-assessment page (skill-plans.js): after sign-in a learner with no skill report gets it before the dashboard.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSite, sleep } from './helpers.mjs';

const user = { id: 'learner1', email: 'learner@example.test', details: { fullName: 'Asha Kumar' }, signInMethod: 'email' };
const expiresAt = Math.floor(Date.now() / 1000) + 3600;
const QUESTIONS = {
  maxAreas: 3, qualifications: ['10th / 12th', 'Bachelor’s degree (UG)'], genders: ['Female', 'Male'],
  profile: [{ code: 'stage', text: 'Which best describes you?', options: ['College student', 'Working professional'] }],
  areas: [{ area: 'cyber', title: 'Cyber security', icon: '🛡️', questions: [{ code: 'cy1', text: 'A firewall…', options: ['Filters traffic', 'Cools the CPU'] }] }],
};
const REPORT = { createdAt: new Date().toISOString(), overallPercent: 55, overallLevel: 'Intermediate', profile: { goal: 'Get my first job' },
  personal: { fullName: 'Asha Kumar' }, scores: [{ area: 'cyber', title: 'Cyber security', icon: '🛡️', percent: 55, level: 'Intermediate', right: 1, total: 1, selfRating: 3 }],
  recommendedCourses: [], recommendedPackage: null };

// enrollments: the learner's courses; latest: what the server says about the skill report (or an error status)
async function page({ enrollments = {}, latest = { report: null } } = {}) {
  const sent = [];
  const s = await loadSite({
    url: 'https://site.test/#learn', api: { url: 'https://api.test', key: 'public' },
    storage: { sf_sess: JSON.stringify({ email: user.email, name: 'Asha Kumar', role: 's' }), 'ingage-auth': JSON.stringify({ user, expires_at: expiresAt }) },
    net: async (url, init) => {
      const name = new URL(url).pathname.split('/').pop();
      if (init && init.method == 'POST' && name == 'skills') sent.push(JSON.parse(init.body));
      if (name == 'latest' && typeof latest == 'number') return { ok: false, status: latest, json: async () => ({}), text: async () => '{}' };
      const data = {
        user: { ...user, role: 'student' }, latest, questions: QUESTIONS, skills: REPORT,
        'learner-dashboard': { data: { profile: { fullName: 'Asha Kumar' }, progress: { enrollments, lmsData: {} }, student: { details: { email: user.email } }, payments: [] } },
        'course-catalog': [],
      }[name] || { data: [] };
      return { ok: true, status: 200, json: async () => data, text: async () => JSON.stringify(data) };
    },
  });
  s.w.renderLearn();
  await sleep(250);
  return { ...s, sent, gate: () => s.w.document.getElementById('spgate') };
}

test('a learner with no skill report gets the pre-assessment first: details, questions, report, then the dashboard', async () => {
  const { w, gate, sent } = await page();
  assert.ok(gate(), 'the pre-assessment opens over the dashboard');
  assert.match(gate().textContent, /welcome to InGage/);
  assert.doesNotMatch(gate().textContent, /Do it later/, 'a new learner cannot skip it');
  w.spBegin();
  // name comes from the account; a bad mobile number is refused on the spot
  assert.equal(w.$('pa1_n').value, 'Asha Kumar');
  w.$('pa1_p').value = '12345';
  w.spGo(1);
  assert.match(gate().textContent, /valid 10-digit mobile/);
  w.$('pa1_p').value = '9876543210';
  w.$('pa1_s').value = 'Tamil Nadu'; w.$('pa1_s').dispatchEvent(new w.Event('change', { bubbles: true }));
  await sleep(20);
  if (w.$('pa1_c').tagName == 'SELECT') w.$('pa1_c').value = 'Chennai'; else w.$('pa1_c').value = 'Chennai';
  w.spPick('ql', 1);
  w.spGo(1);
  assert.match(gate().textContent, /Which best describes you/);
  w.spPick('p', 0); await sleep(320);
  w.spPick('a', 0); w.spGo(1);
  w.spPick('r', 3); await sleep(320);
  w.spPick('q', 0);
  w.spGo(1);
  await sleep(100);
  assert.equal(sent.length, 1);
  assert.deepEqual({ ...sent[0].personal }, { fullName: 'Asha Kumar', phone: '9876543210', gender: '', state: 'Tamil Nadu', city: 'Chennai',
    qualification: 'Bachelor’s degree (UG)', institution: '', passingYear: '' });
  assert.deepEqual(sent[0].areas, ['cyber']);
  assert.match(gate().textContent, /Building your skill report/);
  await sleep(2700);
  assert.match(gate().textContent, /Your skill report is ready/);
  assert.match(gate().textContent, /Intermediate/);
  w.spFinish();
  assert.equal(gate(), null, 'the dashboard opens after it');
  assert.match(w.document.body.textContent, /Your skill level: 55%/);
});

test('a learner who already has courses may do the pre-assessment later', async () => {
  const { w, gate } = await page({ enrollments: { 7: { txn: 'T1', inv: 'I1', date: '1/2/2026', amt: 499, pm: 'UPI', done: [], t: 'Cyber Security Essentials' } } });
  assert.ok(gate());
  assert.match(gate().textContent, /Do it later/);
  w.spLater();
  assert.equal(gate(), null);
  w.sdTab('home'); await sleep(50);
  assert.equal(gate(), null, 'not asked again in this visit');
});

test('no pre-assessment when the learner has a report, or when the server cannot say', async () => {
  const done = await page({ latest: { report: REPORT } });
  assert.equal(done.gate(), null);
  const down = await page({ latest: 500 });
  assert.equal(down.gate(), null);
});

test('one time only: with a report there is no Retake, and starting again opens nothing', async () => {
  const { w, gate } = await page({ latest: { report: REPORT } });
  w.sdTab('skills'); await sleep(50);
  assert.match(w.document.body.textContent, /Your skill report/);
  assert.doesNotMatch([...w.document.querySelectorAll('.spw, .sdsh, .sprep')].map((e) => e.textContent).join(' ') + w.document.body.innerText, /Retake/);
  w.spStart(); await sleep(20);
  assert.equal(gate(), null);
});

test('a server without the assessment (not updated yet): no start buttons, and the tab says why', async () => {
  const { w, gate } = await page({ latest: 404 });
  assert.equal(gate(), null);
  const shown = () => [...w.document.querySelectorAll('.sphome, .spw, .spq')].map((e) => e.textContent).join(' ');
  assert.doesNotMatch(shown(), /Take your free skill assessment/);
  w.spStart(); await sleep(50);
  assert.equal(gate(), null, 'nothing opens');
  w.sdTab('skills'); await sleep(50);
  assert.match(shown(), /Skill assessment unavailable/);
  assert.match(shown(), /Why: the InGage server has not been updated with it/);
});
