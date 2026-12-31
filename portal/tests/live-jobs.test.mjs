// Live openings matched to the courses (live-jobs.js): Internships page, Dashboard → Internships & Jobs, Admin. No network.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSite, sleep } from './helpers.mjs';

const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const inDays = (n) => new Date(Date.now() + n * 864e5).toISOString();
const job = (id, title, courseNumbers, o = {}) => ({ id, title, courseNumbers, jobType: 'Internship', companyName: 'Acme', location: 'Chennai', cities: ['Chennai'], applyLink: 'https://jobs.test/' + id, ...o });
const DATA = [
  job('a', 'Cyber Security Internship', [6], { payText: 'Rs 9,000 a month', monthlyPay: 9000, closesAt: inDays(2) }),
  job('b', 'SEO Internship', [17], { payText: 'Rs 12,000 a month', monthlyPay: 12000, location: 'Remote', cities: ['Remote'], closesAt: inDays(9) }),
  job('c', '<img src=x onerror=alert(1)>', [17], { jobType: 'Fresher job', applyLink: 'javascript:alert(1)' }),
];
const COURSES = [{ courseNumber: 6, title: 'Cyber Security Essentials' }, { courseNumber: 17, title: 'Digital Marketing' }];

async function site(o = {}) {
  const s = await loadSite({ api: { url: 'https://api.test', key: 'k' } }), w = s.w, calls = [];
  w.sbOn = () => true;
  const answer = o.answer || { data: { data: o.data || DATA, courses: COURSES, updatedAt: inDays(-1) } };
  let admin = { added: o.added || [], data: DATA.map((j, i) => ({ ...j, isHidden: i == 1 })), courses: COURSES, status: { isOn: true, updatedAt: inDays(-1), found: 1000, matched: 3, error: '' } };
  w.sbGet = (cb) => cb({ liveJobs: { list: (ids) => { calls.push(['list', ids && ids.join()]); return Promise.resolve(answer.error || !ids ? answer : { data: { ...answer.data, data: answer.data.data.filter((j) => j.courseNumbers.some((n) => ids.includes(n))).map((j) => ({ ...j, courseNumbers: j.courseNumbers.filter((n) => ids.includes(n)) })), courses: COURSES.filter((c) => ids.includes(c.courseNumber)) } }); }, hide: (id, h) => { calls.push([id, h]); return Promise.resolve({ data: {} }); }, save: (id, b) => { calls.push(['save', id, b]); return Promise.resolve(s.fail ? { error: { message: s.fail } } : { data: {} }); }, remove: (id) => { calls.push(['remove', id]); return Promise.resolve({ data: {} }); }, refresh: () => { calls.push(['refresh']); return Promise.resolve(o.refresh || { data: {} }); } }, admin: () => Promise.resolve({ data: admin }) });
  const box = w.document.createElement('div'); w.document.body.appendChild(box);
  return Object.assign(s, { calls, box });
}
const rows = (box) => [...box.querySelectorAll('.ljl h4')].map(text);

test('visitors: every opening with its courses and last date, without pay or an apply button; filters work', async () => {
  const s = await site(), w = s.w, b = s.box;
  b.innerHTML = w.ljPanel(); assert.match(text(b), /Loading/); await sleep(30);
  assert.match(text(b), /Live openings for our courses.*3 open now/);
  assert.equal(rows(b).length, 3);
  assert.equal(b.querySelector('img'), null, 'text from the list is never HTML');
  assert.equal(b.querySelectorAll('.ljl a, .ljl button').length, 0); assert.doesNotMatch(text(b), /apply|pay|Rs /i);
  assert.deepEqual(rows(b).slice(0, 2), ['Cyber Security Internship', 'SEO Internship'], 'closing soon first');
  assert.match(text(b), /Cyber Security Essentials/); assert.match(text(b), /2 days left/);
  w.ljSet('type', 'Fresher job'); assert.equal(rows(b).length, 1);
  w.ljSet('type', ''); w.ljSet('course', '17'); assert.equal(rows(b).length, 2);
  w.ljSet('city', 'Remote'); assert.deepEqual(rows(b), ['SEO Internship']);
  w.ljSet('course', ''); w.ljSet('city', '');
  w.ljSet('q', 'remote seo'); assert.deepEqual(rows(b), ['SEO Internship']);
  w.ljSet('q', 'zzz'); assert.match(text(b), /Nothing matches/);
  assert.deepEqual(s.errors, []);
});

test('a learner sees only the openings and names of the courses they have', async () => {
  const as = async (own) => { const s = await site({ data: [...DATA, job('d', 'Security and SEO Intern', [6, 17])] }), w = s.w; w.US = { email: 'asha@test.in', name: 'Asha', role: 's' }; w.myE = () => own; s.box.innerHTML = w.ljPanel(); await sleep(30); s.box.innerHTML = w.ljPanel(); await sleep(10); asked = s.calls; return s.box; }; let asked;
  const b = await as({ 6: {} });
  assert.deepEqual(asked, [['list', '6']], 'one request, for the own course only');
  assert.deepEqual(rows(b), ['Cyber Security Internship', 'Security and SEO Intern']); assert.match(text(b), /for your courses.*2 open now/);
  assert.doesNotMatch(text(b), /Digital Marketing|All courses/); assert.deepEqual([...b.querySelectorAll('#lj_c option')].map(text), ['All my courses', 'Cyber Security Essentials']);
  assert.match(text(await as({ 3: {} })), /No internships or jobs for your courses right now/);
  assert.match(text(await as({})), /once you have a course/); assert.deepEqual(asked, [], 'no course: no request');
});

test('nothing is shown when the server has no openings or is not updated yet; a failure can be tried again', async () => {
  for (const o of [{ data: [] }, { answer: { status: 404, error: { message: 'Not found' } } }]) {
    const s = await site(o); s.box.innerHTML = s.w.ljPanel(); await sleep(30);
    assert.equal(text(s.box), ''); assert.ok(s.box.firstChild.hidden);
  }
  const s = await site({ answer: { status: 500, error: { message: 'x' } } }); s.box.innerHTML = s.w.ljPanel(); await sleep(30);
  assert.match(text(s.box), /could not load.*Try again/);
});

test('it is on the Internships page and in Admin → Jobs & internships, and a failed update says why', async () => {
  const s = await site(), w = s.w;
  w.renderIntern(); await sleep(30);
  assert.match(text(w.document.getElementById('internship')), /Live openings for our courses/);
  assert.deepEqual(s.errors, []);
  const f = await site({ refresh: { status: 502, error: { message: 'Not updated: The openings list answered 503' } } });
  f.box.innerHTML = f.w.ljAdmin(); await sleep(30); f.w.ljUpdate(); await sleep(30);
  assert.match(text(f.box), /answered 503/);
});

const ADDED = { id: 'n1', clientCompany: 'Nova <Robotics>', industrySector: 'Robotics', employmentType: 'Internship', roleDomain: 'Robot Operator', vacancies: 5, eligibility: 'B.E', experience: 'Fresher', location: 'Coimbatore', salaryStipend: '₹12,000 a month', perksBenefits: 'Certificate', courseNumbers: [17], isHidden: false };
const heads = (b) => [...b.querySelectorAll('.ljct')].map(text);
test('Admin → Jobs & internships: every course with its openings; hide, update, search', async () => {
  const s = await site({ added: [ADDED] }), w = s.w, b = s.box;
  b.innerHTML = w.ljAdmin(); await sleep(30);
  assert.deepEqual(heads(b), ['Cyber Security Essentials0 added1 automatic', 'Digital Marketing1 added2 automatic']);
  assert.equal(b.querySelectorAll('table').length, 0, 'closed at first');
  w.ljAOpen(17);
  assert.deepEqual([...b.querySelectorAll('.ljtb.wide th')].map(text), ['Client Company', 'Industry / Sector', 'Employment Type', 'Role / Domain', 'Vacancies', 'Eligibility', 'Experience', 'Location', 'Salary / Stipend', 'Perks & Benefits', 'Status']);
  assert.match(text(b), /Nova <Robotics>.*₹12,000 a month.*Visible/);
  assert.deepEqual([...b.querySelectorAll('td a')].map((x) => x.getAttribute('href')), ['https://jobs.test/b'], 'an unsafe link gets no button');
  w.ljHide('n1'); await sleep(10); w.ljHide('c'); await sleep(10);
  assert.deepEqual(s.calls, [['n1', true], ['c', true]]); assert.equal(b.querySelectorAll('.ljs.off').length, 3);
  w.ljASet('src', 'added'); assert.deepEqual(heads(b), ['Digital Marketing1 added0 automatic']);
  w.ljASet('src', ''); w.ljASet('q', 'cyber'); assert.deepEqual(heads(b), ['Cyber Security Essentials0 added1 automatic']);
  w.ljASet('q', 'zzz'); assert.match(text(b), /Nothing matches/); w.ljASet('q', '');
  w.ljUpdate(); assert.match(text(b), /Updating/); await sleep(30); assert.deepEqual(s.calls[2], ['refresh']);
  assert.deepEqual(s.errors, []);
});

test('Admin adds, changes and deletes an opening of a course; an error keeps the form and what was typed', async () => {
  const s = await site({ added: [ADDED] }), w = s.w, d = w.document, b = s.box; let pop;
  w.Swal.fire = (o) => { pop = o; d.getElementById('pop')?.remove(); const e = d.createElement('div'); e.id = 'pop'; e.innerHTML = o.html; d.body.appendChild(e); return new Promise((ok) => { pop.ok = ok; }); };
  w.Swal.showValidationMessage = (m) => { pop.bad = m; }; w.sw = (o) => { pop = o; return Promise.resolve({ isConfirmed: true }); };
  const press = async () => { const p = pop; p.bad = ''; const v = await p.preConfirm(); if (v) { p.ok({ isConfirmed: true, value: v }); await sleep(30); } return p.bad; };
  b.innerHTML = w.ljAdmin(); await sleep(30); s.calls.length = 0;
  w.ljEdit('', 6); assert.deepEqual([...d.querySelectorAll('.ljfc input:checked')].map((x) => x.value), ['6'], 'the course is chosen already');
  assert.match(await press(), /Client Company/);
  for (const [k, v] of Object.entries({ clientCompany: 'Acme', employmentType: 'Full-time', roleDomain: 'SOC Analyst', vacancies: '2.5' })) d.getElementById('ljf_' + k).value = v;
  assert.match(await press(), /whole number/); d.getElementById('ljf_vacancies').value = '3';
  s.fail = 'This opening is no longer there'; assert.match(await press(), /no longer there/); assert.equal(d.getElementById('ljf_clientCompany').value, 'Acme'); s.fail = '';
  assert.equal(await press(), ''); assert.deepEqual(s.calls.at(-1).slice(0, 2), ['save', '']); assert.deepEqual([s.calls.at(-1)[2].vacancies, [...s.calls.at(-1)[2].courseNumbers]], [3, [6]]);
  assert.ok(d.querySelector('#ljc6.on'), 'its course is open');
  w.ljEdit('n1'); assert.equal(d.getElementById('ljf_clientCompany').value, 'Nova <Robotics>'); assert.equal(d.getElementById('ljf_employmentType').value, 'Internship');
  assert.equal(await press(), ''); assert.equal(s.calls.at(-1)[1], 'n1');
  w.ljDel('n1'); await sleep(30); assert.deepEqual(s.calls.at(-1), ['remove', 'n1']);
  assert.deepEqual(s.errors, []);
});

test('learners see an added opening first, with vacancies and perks and never the salary', async () => {
  const s = await site({ data: [...DATA, { id: 'cn1', isAdded: true, title: 'Robot Operator', companyName: 'Nova', jobType: 'Fresher job', employmentType: 'Part-time', industrySector: 'Robotics', location: 'Coimbatore', cities: ['Coimbatore'], vacancies: 5, eligibility: 'B.E', perksBenefits: 'Certificate', courseNumbers: [17] }] });
  s.box.innerHTML = s.w.ljPanel(); await sleep(30);
  assert.equal(rows(s.box)[0], 'Robot Operator'); assert.match(text(s.box.querySelector('.ljl')), /Nova.*Robotics · Coimbatore.*Part-time.*Perks: Certificate.*Eligibility: B.E.*5 vacancies/);
});
