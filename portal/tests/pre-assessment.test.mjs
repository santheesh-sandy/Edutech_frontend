// The pre-assessment page (skill-plans.js): after sign-in a learner with no skill report gets it before the dashboard.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSite, sleep } from './helpers.mjs';

const user = { id: 'learner1', email: 'learner@example.test', details: { fullName: 'Asha Kumar' }, signInMethod: 'email' };
const expiresAt = Math.floor(Date.now() / 1000) + 3600;
const QUESTIONS = {
  maxAreas: 3, qualifications: ['10th / 12th', 'Bachelor’s degree (UG)'], genders: ['Female', 'Male'],
  profile: [{ code: 'stage', text: 'Which best describes you?', options: ['College student', 'Working professional'] },
    { code: 'mirpInterest', text: 'Are you interested in doing the Manufacturing Industry Readiness Program (MIRP)?', options: ['Interested', 'Not interested'] }],
  mirp: [{ code: 'mirpExperience', text: 'Have you worked or trained in a manufacturing plant before?', options: ['Yes, I have worked in one', 'Only an internship or plant visit', 'No, this will be my first time'] },
    { code: 'mirpRole', text: 'Which manufacturing job interests you most?', options: ['Production and assembly', 'Quality and inspection', 'Maintenance', 'Not sure yet'] },
    { code: 'mirpPractical', text: 'Can you attend the 3 practical days at a partner manufacturing facility?', options: ['Yes, I can attend', 'Yes, but I need travel and stay details', 'Not sure yet'] },
    { code: 'mirpStart', text: 'When can you start the program?', options: ['Right away', 'Within a month', 'After my exams or notice period'] }],
  workStyle: [{ code: 'learningStyle', text: 'How do you learn best?', options: ['Watching videos and demos', 'Hands-on labs and projects'] }],
  roles: [{ role: 'cyber-analyst', title: 'Cyber security analyst', icon: '🛡️', areas: ['cyber'] }, { role: 'explore', title: 'Not sure yet', icon: '🧭', areas: [] }],
  areas: [{ area: 'cyber', title: 'Cyber security', icon: '🛡️', questions: [] }, { area: 'data', title: 'Data & analytics', icon: '📊', questions: [] }],
};
// the adaptive round the mock server plays: two questions, the second harder
const Q1 = { code: 'cyber-1', area: 'cyber', text: 'A firewall…', options: ['Filters traffic', 'Cools the CPU', 'Prints', 'Stores files'], difficulty: 'medium', number: 1, areaTitle: 'Cyber security', areaIcon: '🛡️' };
const Q2 = { ...Q1, code: 'cyber-9', text: 'SQL injection targets…', difficulty: 'hard', number: 2 };
const att = (answered, question) => ({ attemptId: 'a'.repeat(24), areas: ['cyber'], total: 2, answered, done: !question, question });
const REPORT = { createdAt: new Date().toISOString(), overallPercent: 55, overallLevel: 'Intermediate', profile: { goal: 'Get my first job' },
  personal: { fullName: 'Asha Kumar' }, scores: [{ area: 'cyber', title: 'Cyber security', icon: '🛡️', percent: 55, level: 'Intermediate', right: 1, total: 1, selfRating: 3 }],
  recommendedCourses: [], recommendedPackage: null };

// enrollments: the learner's courses; latest: what the server says about the skill report (or an error status)
async function page({ enrollments = {}, latest = { report: null }, skills = REPORT } = {}) {
  const sent = [];
  const s = await loadSite({
    url: 'https://site.test/#learn', api: { url: 'https://api.test', key: 'public' },
    storage: { sf_sess: JSON.stringify({ email: user.email, name: 'Asha Kumar', role: 's' }), 'ingage-auth': JSON.stringify({ user, expires_at: expiresAt }) },
    net: async (url, init) => {
      const name = new URL(url).pathname.split('/').pop();
      const post = init && init.method == 'POST', body = post && init.body ? JSON.parse(init.body) : null;
      if (post && ['skills', 'start', 'answer'].includes(name)) sent.push({ name, ...body });
      if (post && name == 'start') return { ok: true, status: 201, json: async () => att(0, Q1), text: async () => JSON.stringify(att(0, Q1)) };
      if (post && name == 'answer') { const r = body.questionCode == 'cyber-1' ? att(1, Q2) : att(2, null); return { ok: true, status: 200, json: async () => r, text: async () => JSON.stringify(r) }; }
      if (name == 'latest' && typeof latest == 'number') return { ok: false, status: latest, json: async () => ({}), text: async () => '{}' };
      const data = {
        user: { ...user, role: 'student' }, latest, questions: QUESTIONS, skills,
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
  // the MIRP question: Interested / Not interested, its own screen, needed to go on
  assert.match(text(), /🏭 MIRP.*Are you interested in doing the Manufacturing Industry Readiness Program \(MIRP\)\?.*7 modules \+ 3 practical days.*Interested.*Not interested/);
  assert.equal(gate().querySelectorAll('.sptiles button').length, 2);
  w.spGo(1);
  assert.match(text(), /Choose an answer to continue/);
  w.spPick('p', 1); await sleep(650);
  // Not interested: career role, interests, work style
  assert.match(text(), /career role are you aiming for/);
  w.spGo(1);
  assert.match(text(), /Choose a career role/);
  w.spPick('role', 0); await sleep(650);
  assert.match(text(), /topics excite you/);
  w.spGo(1);
  assert.match(text(), /Choose at least one topic/);
  w.spPick('a', 1); w.spGo(1);
  assert.match(text(), /How do you learn best/);
  w.spPick('w', 1); await sleep(650);
  // a self-rating for the role's area, then the technical round
  assert.ok(gate().querySelector('.spemo'), 'the self-rating is an emoji scale');
  assert.match(text(), /Cyber security/);
  assert.match(text(), /Start the technical round/);
  w.spPick('r', 3); for (let i = 0; i < 100 && !sent.length; i++) await sleep(50); // up to 5 s: slower on a busy computer
  await sleep(50);
  assert.equal(sent[0].name, 'start');
  assert.deepEqual({ ...sent[0].personal }, { fullName: 'Asha Kumar', phone: '9876543210', gender: 'Female', state: 'Tamil Nadu', city: 'Chennai',
    qualification: 'Bachelor’s degree (UG)', institution: 'Anna University', passingYear: '2026' });
  assert.deepEqual([sent[0].careerRole, [...sent[0].interests], { ...sent[0].workStyle }, { ...sent[0].selfRatings }],
    ['cyber-analyst', ['data'], { learningStyle: 'Hands-on labs and projects' }, { cyber: 3 }]);
  assert.deepEqual({ ...sent[0].profile }, { stage: 'College student', mirpInterest: 'Not interested' }, 'the MIRP answer goes to the server with the profile');
  assert.match(text(), /A firewall/);
  assert.match(text(), /Medium/, 'the difficulty shows');
  assert.equal(gate().querySelector('[onclick="spGo(-1)"]'), null, 'no going back once the round has started');
  w.spPick('t', 0); await sleep(600);
  assert.deepEqual([sent[1].name, sent[1].questionCode, sent[1].chosen], ['answer', 'cyber-1', 0]);
  assert.match(text(), /SQL injection/);
  assert.match(text(), /Hard/, 'a right answer → a harder question (the server decides)');
  w.spPick('t', 2); await sleep(600);
  assert.deepEqual([sent[3].name, sent[3].attemptId], ['skills', 'a'.repeat(24)], 'the last answer finishes the assessment');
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
  w.spPick('g', 1); await sleep(650);
  w.spPick('p', 0); await sleep(650);
  w.spPick('p', 1); await sleep(650);
  w.spPick('role', 0); await sleep(650);
  w.spPick('a', 0); w.spGo(1);
  w.spGo(1);
  assert.match(gate().textContent, /Choose an answer/, 'the work style is needed');
  w.spPick('w', 0); await sleep(650);
  w.spGo(1);
  assert.match(gate().textContent, /Choose an answer/, 'the rating is needed');
  w.spPick('r', 2); await sleep(700);
  assert.ok(gate().querySelector('.spo'), 'the first question is a list');
  assert.doesNotMatch(gate().textContent, /Not sure|Skip/);
  w.spPick('t', -1);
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
  assert.match(w.document.querySelector('.sdpanel').textContent, /Skill assessment completed.*View my assessment score/, 'Skill Assessment: done, the report is on Assessment Score');
  w.sdTab('score'); await sleep(50);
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

test('the adaptive skill report: career role readiness, skill gaps with topics, courses with reasons, the suggested package', async () => {
  const gap = { area: 'cyber', title: 'Cyber security', icon: '🛡️', percent: 20, level: 'Beginner', correct: 1, total: 6, selfRating: 2, targetPercent: 75, gapPercent: 55, difficultyReached: 'easy', missedTopics: ['Cryptography', 'Malware'] };
  const ok = { area: 'networking', title: 'Networking & IT infrastructure', icon: '🌐', percent: 80, level: 'Advanced', correct: 5, total: 6, selfRating: 4, targetPercent: 70, gapPercent: 0, difficultyReached: 'hard', missedTopics: [] };
  const R = { ...REPORT, method: 'adaptive', scores: [gap, ok], overallPercent: 50, careerRole: { role: 'cyber-analyst', title: 'Cyber security analyst', icon: '🛡️' }, roleReadiness: 64,
    gaps: [gap], strengths: [ok], tips: ['Go straight to the labs.'], interests: [{ area: 'data', title: 'Data & analytics', icon: '📊' }],
    recommendedCourses: [{ courseNumber: 6, title: 'Cyber Security Essentials', area: 'cyber', fee: 4999, reason: 'Closes your Cyber security gap (20% of 75% needed)' }],
    recommendedPackage: 'platinum', packageReasons: ['Your goal is “Get my first job”: Platinum includes Full Placement Preparation.'],
    suggestedPackage: { packageCode: 'platinum', name: 'Platinum', stage: 'Specialise & Get Employed', price: 8999, skillCredit: 2000, features: [['Placement preparation', 'Full Placement Preparation'], ['Internship screening', null]] } };
  const { w, gate } = await page({ latest: { report: R } });
  assert.equal(gate(), null);
  assert.match(w.document.body.textContent, /Cyber security analyst · 64% ready/, 'the home card shows the role readiness');
  w.sdTab('score'); await sleep(50);
  const t = w.document.body.textContent;
  for (const x of [/Role readiness/, /Your skill gaps/, /55 points to go/, /Cryptography/, /target 70% reached/, /Closes your Cyber security gap/, /Suggested package for you/, /Specialise & Get Employed/, /₹8,999/, /Buy it: get ₹2,000 off your next upgrade/, /Full Placement Preparation/, /Go straight to the labs/]) assert.match(t, x);
  assert.doesNotMatch(t, /Internship screeningNot included/, 'the suggestion lists only what is included');
});

test('the menu grows with the learner: new → Skill Assessment, Profile; assessed → + Dashboard, Assessment Score, Packages; paid → + courses and career steps', async () => {
  const menu = (w) => [...w.document.querySelectorAll('.sdt button')].map((b) => b.textContent.trim());
  const fresh = await page();
  fresh.w.spGateClose(); await sleep(30);
  assert.deepEqual(menu(fresh.w), ['Skill Assessment', 'Profile']);
  fresh.w.sdTab('plans'); await sleep(20);
  assert.equal(fresh.w.document.querySelector('.sdt button.on').textContent.trim(), 'Skill Assessment', 'a menu not open yet opens the assessment');
  const done = await page({ latest: { report: REPORT } });
  assert.deepEqual(menu(done.w), ['Dashboard', 'Skill Assessment', 'Assessment Score', 'Packages', 'Profile']);
  assert.doesNotMatch(done.w.document.getElementById('lw').textContent, /Explore courses|Resume Builder/i, 'nothing bought: no way to Explore or the career tools');
  assert.ok([...done.w.document.querySelectorAll('#lw button')].some((b) => /View packages/.test(b.textContent)));
  assert.equal(done.w.document.querySelector('.dts'), null, 'the course search opens Explore: hidden too');
  done.w.sdTab('explore'); await sleep(20);
  assert.ok(done.w.document.querySelector('.sdwel'), 'an old Explore link opens the dashboard');
  done.w.sdTab('mine'); await sleep(20);
  assert.ok(done.w.document.querySelector('.sdwel'), 'My Courses waits for a payment: the dashboard opens');
  const paid = await page({ latest: { report: REPORT }, enrollments: { 1: { done: [] } } });
  assert.deepEqual(menu(paid.w).slice(0, 6), ['Dashboard', 'My Courses (1)', 'Explore Courses', 'Skill Assessment', 'Assessment Score', 'Packages']);
  assert.ok(paid.w.document.querySelector('.dts'));
  assert.match(menu(paid.w).join('|'), /Resume Builder🔒 30%\|Internships & Jobs🔒 50%\|Placement Preparation🔒 80%\|Certification🔒 100%\|Alumni Community🔒 100%\|Ambassador\|Profile/);
});

const MIRP_REPORT = { method: 'mirp', createdAt: new Date().toISOString(), overallPercent: null, overallLevel: null, profile: { goal: 'Get my first job', mirpInterest: 'Interested' },
  personal: { fullName: 'Asha Kumar' }, scores: [], recommendedCourses: [{ courseNumber: 27, title: 'Manufacturing Industry Readiness Program (MIRP)', fee: 4999, reason: 'The program you are interested in' }],
  recommendedPackage: 'silver', packageReasons: ['You are interested in the Manufacturing Industry Readiness Program (MIRP).'],
  suggestedPackage: { packageCode: 'silver', name: 'Silver', price: 4999, skillCredit: 1000, stage: 'Practise', features: [['Courses', '1 Core + 1 Supporting Module']] },
  mirp: QUESTIONS.mirp.map((q, i) => ({ code: q.code, text: q.text, answer: q.options[i == 1 ? 1 : 0] })) };

test('MIRP interested: 4 MIRP questions, no career role or technical round, then the report suggests Silver with the MIRP course only', async () => {
  const { w, gate, sent } = await page({ skills: MIRP_REPORT });
  const text = () => gate().textContent;
  w.spBegin();
  w.spGo(1); w.$('pa1_p').value = '9876543210'; w.spGo(1);
  w.$('pa1_s').value = 'Tamil Nadu'; w.$('pa1_s').dispatchEvent(new w.Event('change', { bubbles: true })); await sleep(20);
  w.$('pa1_c').value = 'Chennai'; w.spGo(1);
  w.spPick('ql', 1); await sleep(650);
  w.$('pa1_o').value = 'Anna University'; w.spGo(1);
  w.spPick('yr', 2026); await sleep(650);
  w.spPick('g', 0); await sleep(650);
  w.spPick('p', 0); await sleep(650);
  w.spPick('p', 0); await sleep(650); // Interested
  // the MIRP questions, one per screen; the career role and the technical round are skipped
  assert.match(text(), /🏭 MIRP.*manufacturing plant before/);
  assert.match(text(), /6 \/ 11|11 \/ 11|\d+ \/ 13/, 'the progress counts the MIRP questions, not a technical round');
  w.spGo(1);
  assert.match(text(), /Choose an answer to continue/);
  w.spPick('m', 0); await sleep(650);
  assert.match(text(), /manufacturing job interests you/);
  w.spPick('m', 1); await sleep(650);
  assert.match(text(), /3 practical days/);
  w.spPick('m', 0); await sleep(650);
  assert.match(text(), /When can you start/);
  assert.doesNotMatch(text(), /career role|technical round/);
  w.spPick('m', 0); await sleep(650);
  assert.match(text(), /Finish my assessment/, 'the last MIRP question finishes the assessment');
  assert.equal(sent.length, 0, 'nothing is sent until Finish');
  w.spGo(1); await sleep(100);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].name, 'skills', 'no technical round is started');
  assert.deepEqual({ ...sent[0].profile }, { stage: 'College student', mirpInterest: 'Interested' });
  assert.deepEqual({ ...sent[0].mirp }, { mirpExperience: 'Yes, I have worked in one', mirpRole: 'Quality and inspection', mirpPractical: 'Yes, I can attend', mirpStart: 'Right away' });
  assert.equal(sent[0].personal.phone, '9876543210');
  await sleep(2700);
  assert.match(text(), /Your report is ready/);
  assert.match(text(), /Manufacturing Industry Readiness Program \(MIRP\)/);
  assert.match(text(), /Your MIRP answers.*Quality and inspection/);
  assert.match(text(), /Suggested package for you.*Silver/);
  assert.equal(gate().querySelectorAll('.sprc .card').length, 1, 'the MIRP course only');
  assert.doesNotMatch(text(), /null%|Skills by area/);
  w.spFinish();
  assert.match(w.document.body.textContent, /Assessment complete: MIRP/);
});
