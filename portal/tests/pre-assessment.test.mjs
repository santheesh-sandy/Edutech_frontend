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

test('a learner with no skill report gets the pre-assessment first: one question per screen, then the report, then the dashboard', async () => {
  const { w, gate, sent } = await page({ enrollments: { 7: { txn: 'T1', inv: 'I1', date: '1/2/2026', amt: 499, pm: 'UPI', done: [], t: 'Cyber Security Essentials' } } });
  const text = () => gate().textContent;
  assert.ok(gate(), 'the pre-assessment opens over the dashboard');
  assert.match(text(), /Welcome to InGage/);
  assert.doesNotMatch(text(), /Do it later/, 'it cannot be skipped, even with courses');
  w.spBegin();
  // one field per screen: the name comes from the account
  assert.equal(w.$('pa1_n').value, 'Asha Kumar');
  assert.equal(w.$('pa1_p'), null, 'the mobile number has its own screen');
  w.spGo(1);
  assert.match(text(), /Nice to meet you, Asha/);
  w.$('pa1_p').value = '12345'; w.spGo(1);
  assert.match(text(), /valid 10-digit mobile/);
  assert.ok(w.$('pa1_p').classList.contains('bad'));
  w.$('pa1_p').value = '9876543210'; w.spGo(1);
  assert.match(text(), /Where are you joining us from/);
  w.$('pa1_s').value = 'Tamil Nadu'; w.$('pa1_s').dispatchEvent(new w.Event('change', { bubbles: true }));
  await sleep(20);
  w.$('pa1_c').value = 'Chennai';
  w.spGo(1);
  assert.match(text(), /highest you’ve studied/);
  w.spPick('ql', 1);
  assert.match(text(), /Got it/);
  await sleep(650);
  assert.match(text(), /Which college or company/);
  assert.equal(gate().querySelector('[onclick^="spSkip"]'), null, 'no Skip button');
  w.spGo(1);
  assert.match(text(), /Please type your college/, 'every detail is needed');
  w.$('pa1_o').value = 'Anna University'; w.spGo(1);
  assert.match(text(), /When did you/);
  w.spGo(1);
  assert.match(text(), /tap or type your year/);
  w.spPick('yr', 2026); await sleep(650);
  assert.match(text(), /How do you identify/);
  w.spGo(1);
  assert.match(text(), /Tap the one that fits you/);
  w.spPick('g', 0); await sleep(650);
  // about you, skills, rating, a question (each its own look)
  assert.match(text(), /sounds most like you/);
  assert.ok(gate().querySelector('.sptiles'));
  w.spPick('p', 0); await sleep(650);
  assert.match(text(), /level up/);
  w.spPick('a', 0); w.spGo(1);
  assert.ok(gate().querySelector('.spemo'), 'the self-rating is an emoji scale');
  w.spPick('r', 3); await sleep(650);
  assert.match(text(), /A firewall/);
  w.spPick('q', 0);
  w.spGo(1);
  await sleep(100);
  assert.equal(sent.length, 1);
  assert.deepEqual({ ...sent[0].personal }, { fullName: 'Asha Kumar', phone: '9876543210', gender: 'Female', state: 'Tamil Nadu', city: 'Chennai',
    qualification: 'Bachelor’s degree (UG)', institution: 'Anna University', passingYear: '2026' });
  assert.deepEqual(sent[0].areas, ['cyber']);
  assert.match(text(), /Building your skill report/);
  await sleep(2700);
  assert.match(text(), /Your skill report is ready/);
  assert.match(text(), /Intermediate/);
  w.spFinish();
  assert.equal(gate(), null, 'the dashboard opens after it');
  assert.match(w.document.body.textContent, /Your skill level: 55%/);
});

test('a question cannot be skipped: there is no "Not sure" option and Next needs an answer', async () => {
  const { w, gate } = await page();
  w.spBegin();
  w.spGo(1); w.$('pa1_p').value = '9876543210'; w.spGo(1);
  w.$('pa1_s').value = 'Tamil Nadu'; w.$('pa1_s').dispatchEvent(new w.Event('change', { bubbles: true })); await sleep(20); w.$('pa1_c').value = 'Chennai'; w.spGo(1);
  w.spPick('ql', 0); await sleep(650);
  w.$('pa1_o').value = 'Anna University'; w.spGo(1);
  w.spPick('yr', 2025); await sleep(650);
  w.spPick('g', 3); await sleep(650);
  w.spPick('p', 0); await sleep(650);
  w.spPick('a', 0); w.spGo(1);
  w.spGo(1);
  assert.match(gate().textContent, /Choose an answer/, 'the rating is needed');
  w.spPick('r', 2); await sleep(650);
  assert.ok(gate().querySelector('.spo'), 'the first question is a list');
  assert.doesNotMatch(gate().textContent, /Not sure|Skip/);
  w.spPick('q', -1);
  w.spGo(1);
  assert.match(gate().textContent, /Choose an answer/);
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
