/* Names: the InGage API ↔ this portal.
 * The API (and MongoDB) use one rule for every field: full, clear names (courseTitle, transactionId, completedLessons …).
 * The portal's own pages and the copies saved in the browser use short names (t, txn, done …). Every translation between
 * the two is in this file; only api-client.js and course-sync.js (the two places that talk to the data API) use it.
 * A name without an entry here is the same on both sides.
 *   API_NAMES.toApi(table, data)    → data to send (one row or a list) with the API's names
 *   API_NAMES.field(table, name)    → the API's name of one field
 *   API_NAMES.rows(table, data)     → an answer (one row or a list) with the portal's names
 *   API_NAMES.content / fromContent → one course; used by scripts/export-courses.mjs
 */
(function (w) {
  'use strict';
  var isObj = function (v) { return !!v && typeof v == 'object' && !Array.isArray(v); };

  // map('t:title ls:lessons', { ls: LESSONS }) → { to(portal object), from(API object), name(portal name) }
  function map(text, inner) {
    var to = {}, from = {};
    text.trim().split(/\s+/).forEach(function (p) { var x = p.split(':'); to[x[0]] = x[1] || x[0]; from[x[1] || x[0]] = x[0]; });
    function change(names, dir) {
      return function (o) {
        if (!isObj(o)) return o;
        var out = {};
        Object.keys(o).forEach(function (k) {
          var portal = dir == 'to' ? k : has(from, k) ? from[k] : k, f = inner && has(inner, portal) && inner[portal];
          out[has(names, k) ? names[k] : k] = f ? f[dir](o[k]) : o[k];
        });
        return out;
      };
    }
    return { to: change(to, 'to'), from: change(from, 'from'), name: function (k) { return has(to, k) ? to[k] : k; } };
  }
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  // the same change for every item of a list, or every value of an object
  function each(m) { var f = function (d) { return function (v) { return Array.isArray(v) ? v.map(m[d]) : v; }; }; return { to: f('to'), from: f('from') }; }
  function values(m) {
    var f = function (d) { return function (v) { if (!isObj(v)) return v; var o = {}; Object.keys(v).forEach(function (k) { o[k] = m[d](v[k]); }); return o; }; };
    return { to: f('to'), from: f('from') };
  }
  // a small list with fixed places (['Trainer', 2, 5]) ↔ an object with names
  function tuple(names) {
    return {
      to: function (a) { if (!Array.isArray(a)) return a; var o = {}; names.forEach(function (n, i) { if (a[i] !== undefined) o[n] = a[i]; }); return o; },
      from: function (o) { return isObj(o) ? names.map(function (n) { return o[n]; }) : o; },
    };
  }

  /* ---------- courses ---------- */
  var QUESTION = map('q:question o:options a:correctOption locked:isLocked');
  var MATERIAL = map('u:materialCode t:title url:fileUrl');
  var LESSON = map('u:lessonCode ty:type t:title du:duration url:fileUrl tx:text alt:alternateUrl mat:materials', { mat: each(MATERIAL) });
  // (a name given twice: the first is the old one, still read; the last is the one saved)
  var MODULE = map('u:moduleCode t:title ls:lessons qs:quiz ex:exercise ex:explanation ev:explanationVideoUrl evt:explanationVideoTitle evd:explanationVideoDuration ' +
    'evid:explanationVideoCode qid:quizCode pmk:passMarkPercent shq:shuffleQuestions sho:shuffleOptions pr:isPractical mat:materials', { ls: each(LESSON), qs: each(QUESTION), mat: each(MATERIAL) });
  var CAPSTONE = map('id:capstoneCode e:icon t:title mods:moduleNumbers out:outcomes');
  var COURSE = map('t:title d:category e:icon img:coverImage s:summary h:durationHours f:fee mode:deliveryMode soon:comingSoon hid:isHidden ' +
    'k:skills l:learningOutcomes o:projectOutcomes jr:jobRoles ind:industries pre:prerequisites sal:salaryRanges jobs:jobIndexes ' +
    'caps:capstoneProjects mediaBase:mediaBaseUrl cur:curriculum cx:isAddedByAdmin pk:packageCodes nocap:noCapstones start:learningStartsOn ' +
    'iv:introVideoUrl mat:courseMaterials mv:moduleExplanationVideos ov:introduction biz:businessUse tech:toolsCovered why:industryRelevance apps:applicationAreas ' +
    'plc:placementSupport rm:isRemoved rmHid:wasHiddenBeforeRemoval',
    { cur: each(MODULE), caps: each(CAPSTONE), sal: each(tuple(['jobRole', 'minLakhs', 'maxLakhs'])) });
  // two rows of the course list are not courses: the job listings and the hackathons
  var JOBS = map('kind:listType jobs:jobs jr:jobIndexesByCourse', { jobs: each(tuple(['title', 'jobType', 'description'])) });
  var HACKATHONS = map('kind:listType list:hackathons', { list: each(map('t:title d:date team:teamSize prize:prizes link:registrationLink sample:isSample')) });
  function special(type) { return type == 'jobs' ? JOBS : type == 'hackathons' ? HACKATHONS : COURSE; }
  var CONTENT = {
    to: function (d) { if (!isObj(d)) return d; var o = Object.assign({}, d); delete o.i; return special(o.kind).to(o); }, // i = the row's own courseNumber
    from: function (d) { return isObj(d) ? special(d.listType).from(d) : d; },
  };

  /* ---------- learners ---------- */
  var RESUME = map('nm:fullName role:targetRole em:email ph:phone loc:location ln:profileLink sum:summary sk:skills pr:projects ex:experience ed:education ed2:educationOld ce:certifications la:languages');
  var PROFILE = map('id:userId full_name:fullName avatar:profilePhoto situation:currentSituation goal:careerGoal hours_per_week:hoursPerWeek addr:address pin:pinCode ' +
    'resume_path:resumeFilePath resume_name:resumeFileName resume_fields:resumeDetails updated_at:updatedAt', { resume_fields: RESUME });
  var BILLING = map('addr:address pin:pinCode co:companyName gstin:gstNumber'), billTo = BILLING.to;
  // boxes left empty (company name, GST number …) are not sent
  BILLING.to = function (b) { var o = billTo(b); if (isObj(o)) Object.keys(o).forEach(function (k) { if (o[k] === '' || o[k] == null) delete o[k]; }); return o; };
  var ENROLLMENT = map('txn:transactionId inv:invoiceNumber date:enrolledOn amt:amountPaid list:listPrice cp:couponCode pm:paymentMethod ' +
    'done:completedLessons bill:billing t:courseTitle cap:capstoneCode reg:isRegistration', { bill: BILLING });
  // the portal keeps enrolments by course number ({ "2": {…} }); the API sends a list ([{ courseNumber: 2, … }])
  var ENROLLMENTS = {
    to: function (o) { return isObj(o) ? Object.keys(o).map(function (n) { return Object.assign({ courseNumber: +n }, ENROLLMENT.to(o[n] || {})); }) : o; },
    from: function (a) {
      if (!Array.isArray(a)) return a; var o = {};
      a.forEach(function (e) { if (!e || e.courseNumber == null) return; var x = ENROLLMENT.from(e); delete x.courseNumber; o[e.courseNumber] = x; });
      return o;
    },
  };
  // o: the order a shuffled test was shown in (original question numbers, and option numbers of each shown question)
  var QUIZ_RESULT = map('s:score a:answers o:shownOrder', { o: map('q:questionOrder o:optionOrder') });
  // module quizzes are kept by lesson id in the portal (m3q = IT Network module 3, c6_m2q = course 6 module 2);
  // the API names them in full: course1_module3_quiz, course6_module2_quiz. Other ids (and old saved copies) stay as they are.
  function quizKey(k) {
    var m = /^m(\d+)q$/.exec(k); if (m) return 'course1_module' + m[1] + '_quiz';
    m = /^c(\d+)_m(\d+)q$/.exec(k); return m && m[1] != '1' ? 'course' + m[1] + '_module' + m[2] + '_quiz' : k;
  }
  function quizId(k) { var m = /^course(\d+)_module(\d+)_quiz$/.exec(k); return !m ? k : m[1] == '1' ? 'm' + m[2] + 'q' : 'c' + m[1] + '_m' + m[2] + 'q'; }
  function byQuiz(inner) {
    var f = function (key, d) { return function (v) { if (!isObj(v)) return v; var o = {}; Object.keys(v).forEach(function (k) { o[key(k)] = inner ? inner[d](v[k]) : v[k]; }); return o; }; };
    return { to: f(quizKey, 'to'), from: f(quizId, 'from') };
  }
  // progress of the learning pages (quizzes, resume builder, job applications …)
  var LMS = map('apps:jobApplications appSt:applicationStatus posts:alumniPosts resume:resume task:practicalTask prep:interviewPreparation cds:certificateDates ' +
    'cd:certificateDate joined:hasJoinedAlumni lq:lessonQuizResults lqt:lessonQuizAttempts mcq:finalQuizResult', {
    resume: RESUME, lq: byQuiz(QUIZ_RESULT), lqt: byQuiz(), mcq: QUIZ_RESULT, posts: each(map('n:name t:text d:postedOn')), task: map('st:status d:submittedOn url:fileUrl'),
  });

  /* ---------- sign-in account ---------- */
  var DETAILS = map('full_name:fullName situation:currentSituation goal:careerGoal hours_per_week:hoursPerWeek');

  // what a student paid for each course: { 'Course name': 4999 } ↔ [{ courseTitle, amount }]
  var FEES = {
    to: function (o) { return isObj(o) ? Object.keys(o).map(function (t) { return { courseTitle: t, amount: +o[t] || 0 }; }) : o; },
    from: function (l) { if (!Array.isArray(l)) return l; var o = {}; l.forEach(function (p) { o[p.courseTitle] = p.amount; }); return o; },
  };

  /* ---------- tables of the data API ---------- */
  var TABLES = {
    profiles: PROFILE,
    learner_state: map('user_id:userId lms:lmsData updated_at:updatedAt', { enrollments: ENROLLMENTS, lms: LMS }),
    staff: map('user_id:userId created_at:createdAt'),
    doubts: map('id:questionNumber user_id:userId course:courseName source:askedFrom created_at:askedAt answer:answerText answered_by:answeredBy answered_at:answeredAt'),
    site_courses: map('id:courseNumber data:content deleted:isDeleted builtin:isBuiltIn updated_at:updatedAt updated_by:updatedBy', { data: CONTENT }),
    // Admin lists: student records (Admin → Learners), college registrations and batches
    student_records: map('code:studentCode name:fullName batch:batchName login:loginMethod note:notes fees:coursePayments created_at:createdAt updated_at:updatedAt', { fees: FEES }),
    college_registrations: map('code:registrationNumber college:collegeName rep:contactPersonName email:collegeEmail phone:mobileNumber students:studentCount interest:trainingInterest ' +
      'year:studyYear webinar:webinarDate note:notes created_at:createdAt updated_at:updatedAt'),
    course_batches: map('code:batchCode batch:batchName course:courseTitle trainer:trainerName starts:startsOn tz:timeZone note:notes created_at:createdAt updated_at:updatedAt'),
  };
  var FUNCTIONS = {
    hub_accounts: map('full_name:fullName provider:signInMethod created_at:createdAt last_sign_in_at:lastSignInAt confirmed_at:emailConfirmedAt staff_role:staffRole'),
  };
  var all = function (f, v) { return Array.isArray(v) ? v.map(f) : f(v); };

  w.API_NAMES = {
    field: function (table, name) { return TABLES[table] ? TABLES[table].name(name) : name; },
    toApi: function (table, v) { return TABLES[table] ? all(TABLES[table].to, v) : v; },
    rows: function (table, d) { var T = TABLES[table]; return T ? all(T.from, d) : d; },
    answer: function (fn, d) { var F = FUNCTIONS[fn]; return F ? all(F.from, d) : d; },
    content: CONTENT.to, fromContent: CONTENT.from,
    billing: BILLING.to,
    // the signed-in account as the portal's pages read it
    user: function (u) {
      if (!isObj(u) || u.user_metadata) return u;
      var linked = u.linkedAccounts || [];
      return { id: u.id, email: u.email, role: u.role, isStaff: u.isStaff === true, user_metadata: DETAILS.from(u.details || {}), app_metadata: { provider: u.signInMethod || 'email', providers: linked }, identities: linked.map(function (p) { return { provider: p }; }) };
    },
    details: DETAILS.to,
  };
})(window);
