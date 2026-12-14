# ingage EduTech – website with a live‑AI chatbot

The chatbot answers from the site's **predefined Q&A first** (course cards, fees, salaries, enrolling, payments, the course knowledge base, 5 languages).
Anything those answers don't really cover goes to a **live AI API** through a small backend that keeps the API key secret.

```
public/
  index.html            the website (unchanged except the CHAT_API / CHAT_FN config and one <script> tag)
  chat-live.js          live‑AI routing layer for the chatbot
  site-features.js/.css course page sections, syllabus + review‑before‑enroll, Internships page, floating chatbot
  progress.js           progress %, milestone congratulations, internship recommendations, chatbot progress answers
  course-knowledge.js   IT Network course knowledge from the 30 slide decks: facts, software, hardware → chatbot
  drive-media.js        lesson slides (PDF/PPTX) and 25 videos played from Google Drive
  india-places.js       State and City lists (checkout, My Profile); names in india-places-data.js, made by `npm run places`
                        from @vishivish18/india-states-cities (data: countries-states-cities database, ODbL 1.0)
../backend/             Node.js + Express + MongoDB server: accounts, data, files, emails, AI chat (see ../backend/README.md)
  src/services/chat-engine.service.js  chatbot logic (Claude / OpenAI / Gemini), shared with the dev server and tests
server/dev-server.mjs   local server: site + /api/chat (reads .env)
scripts/check-ai.mjs    one live test call with your .env settings
.env                    👉 your AI_API_KEY goes here (git-ignored)
.env.example            copy of the template
scripts/build.mjs       makes dist/index.html, one self‑contained file to upload anywhere
tests/                  85 automated tests (node:test + jsdom)
```

## Website features

| # | Feature | Where | Details |
|---|---|---|---|
| 1 | **Course syllabus** | every course page | Module‑by‑module accordion (lessons, hours, MCQ tests, capstone), *Expand all*, *Download / Print*. **Enroll now** first shows a "Review syllabus" step (once per course per visit). |
| 2 | **What You'll Learn** | course page | Learning points + **Skills**, **Technologies & tools** and **Topics covered**. |
| 3 | **Industry Relevance** | course page | Why it matters in industry, real‑world applications, industries that hire. |
| 4 | **Learning Outcomes** | course page | Practical, industry‑ready outcomes as numbered cards. |
| 5 | **Career Opportunities** | course page | Job roles with typical fresher pay (₹ LPA). |
| 6 | **Internship & 100% Placement Assistance** | course page + Internships page | Stats, 6 support services, honest note (assistance, not a job guarantee). |
| 7 | **Progress tracking** | My Learning, course page, chatbot | Completion %, ring + bar with 30/50/60/80/100% markers, badges, and an automatic congratulation pop‑up when a milestone is reached (once each; waits if another pop‑up is open). |
| 8 | **Internship recommendations** | My Learning, Internships page, chatbot | Networking: each completed module unlocks its job‑board roles. Other courses: internship tracks unlock at 30%, 60%, 100%. Shows the next unlock. |
| 9 | **AI chatbot** | every page (floating) | Course modules, learning doubts, internships; "What is my progress?" and "Which internships am I eligible for?" are answered from the learner's data; the live AI also receives progress + recommendations. |
| 10 | **Career Readiness link** | top menu, footer, chatbot | The menu has **Career Readiness** and the footer links the three forms (Career Readiness, College registration, Fee payment). Everything stays on this website: nothing links or redirects to another portal. |
| 11 | **Scan QR & pay** | checkout, Admin → QR payments | Learner scans a UPI QR (exact amount filled in), pays in any UPI app and submits the 12‑digit UTR. The course stays locked ("Payment under verification") until an admin approves it; then it opens with a "UPI (QR)" invoice. Rejected learners are told and can pay again. Code: `public/qr-pay.js`. |

| 12 | **Module explanation videos** | My Learning, Admin → Courses → Edit | Each module can have an explanation video (link or upload). Learners watch it first; that module's slides become **Attached slides** (view only, optional). Modules a learner already passed stay complete, so nobody is re‑locked. Works for every course, including IT Network System Administrator (course 1: one field per module). |
| 13 | **Admin uploads** | Admin → Courses → Edit | **⬆ Upload video / ⬆ Upload** next to every module video and lesson link. Files go to the private server bucket `course-media` (`public/course-media.js`) and play through 1‑hour signed links, only for staff and learners enrolled in that course. Limit `CFG.maxUploadMB` (50 MB on the the backend Free plan). |
| 14 | **View‑only protection** | My Learning (`public/protect.js`) | Moving watermark with the learner's email on every video and slide viewer; no download / picture‑in‑picture / casting; full screen keeps the watermark; no right‑click, drag or selection on media; printing prints nothing; Save/Print/View‑source/DevTools shortcuts blocked; PrintScreen clears the clipboard; media blurs and pauses while the window is in the background. A website cannot fully block screenshots or screen recording (the operating system can always capture the screen); the watermark makes leaks traceable. |
| 15 | **Full course editor** | Admin → Courses → Edit (`public/course-admin.js`) | Module cards open by default (click a title to fold; Open all / Fold all). Each module: title, **module explanation** (shown to learners at the start of the module), explanation video with its own **title**, duration and link/upload; lessons with **type** (video, slides/docs, reading), title, duration and link/upload; an **MCQ test** with pass mark %, shuffle questions, shuffle options and 2–6 options per question. **Course materials** (PPT, PDF, Word, Excel) appear in My Learning → Resources, view only. **Jobs & internships**: tick, edit or add listings inside the course. Course 1 (IT Network System Administrator) has **Make lessons, slides and MCQs editable**: it loads all modules into the editor with the same lesson and test ids, so learners keep progress and scores. |
| 16 | **Live sync to learners** | `public/course-sync.js` | Saved courses and job listings go to `site_courses` (job listings in row 999999). Learners with the site open get changes when they come back to the tab (at most once a minute) and every 5 minutes; a learner in the middle of a test keeps their ticked answers. Needs a staff session: log in with a staff email, or put the staff email in `CFG.admins[0].email` (same password as the InGage login) so the InGage login also signs in to the backend. |
| 17 | **Course categories** | Courses (`catOf` in `public/index.html`) | The filter chips group departments into 7 categories (Networking & Security, Electronics & EV, IoT, Robotics & Industry 4.0, Data & AI, Software & Apps, XR, 3D & Gaming, Design & Marketing). Edit `CATS` to change them. |
| 18 | **Student dashboard** | My Learning (`public/student-dash.js`) | Signed-in learners get tabs: **My courses** (paid / enrolled courses with progress; click one to open its lessons), **Explore** (InGage + Google programs and InGage courses by category), **Career Hub** (jobs for their courses, Career Readiness Challenge, Career Hub) and **Profile** (name, phone, college, city, student ID, receipts). |
| 19 | **Career Hub admin** | Admin → Career Hub (`public/career-hub.js`) | Registrations (queue, Deleted view, status and course filters, Verify payment → creates the student ING-000001…, bulk actions), College registrations, Students, Users, Courses (InGage + Google programs), Batches and Career Readiness. Every list has Add / Edit / Delete, **Import Excel / CSV** (to bring in data exported from the old portal) and Export. Public form: `#register`. Data: backend collection `hub_records`; in demo mode changes stay in the admin's browser. |
| 20 | **Dashboard-only view** | My Learning and Admin (`student-dash.js`, `career-hub.js`) | When a signed-in learner opens My Learning, or staff open Admin, only the dashboard shows (left sidebar menu); the site footer and chatbot are hidden. In the website the header shrinks to the logo, "Student / Admin dashboard" and "← Back to courses". |
| 21 | **College registration** | `#college-registration` (website `/college-registration`, `public/hub-forms.js`) | InGage Institutional Registration – Internship Enrolment 2026–27: intro, 8-step **CAREER Pathway** and the 9 required questions (institution, location, representative, designation, official email, mobile, departments, target year, number of students). Saved to Admin → College registrations (and the Google Sheet). |
| 22 | **Career Readiness Challenge** | `#career-readiness` (website `/career-readiness`) | 5 steps, 24 questions (8 self-ratings 1–5, direction, career assets, candidate pick, 7/30/60/90-day plan, support). Score out of 125: each rating 1–3 = 5, 4–5 = 10; strongest area 10; each career asset 10; candidate B 15 / A 5. Shows the score ring, ratings and action plan; saved to Admin → Career Readiness (and the Google Sheet). |
| 23 | **Course fee payment** | `#register` (website `/fee-payment`) | Student Name, Student Phone Number, College Name, Course Name, Paid Amount, Payee Name (account holder), Fee Paid Date, Transaction ID, UTR No, E-Mail ID and the **receipt screenshot** (image or PDF, max 5 MB). Saved to Admin → Registrations (Verify payment creates the student). With the Google Sheet on, the receipt is stored in **Google Drive** and the row (with the receipt link) goes to the sheet. |
| 24 | **Dashboards** | `public/dash-shell.js` | Admin and student dashboards: dark navy sidebar with lime active item, top bar with the page name, "View website" and the signed-in user. |
| 25 | **Form links to share** | Admin → Registrations / College registrations / Career Readiness | Each of the three form pages starts with a **Share this form** bar: the form link (inside the website: `/career-readiness`, `/college-registration`, `/fee-payment`), **Copy link**, **WhatsApp** and **Open**. Answers are saved only on this website (`hub_records`, plus the Google Sheet when set) and listed right below. |
| 26 | **Student invite and password** | Admin → Registrations; `#set-password` (website `/set-password`), `public/student-invite.js` | **Verify payment** creates the student (ING-…) and a Users entry, then emails the student a one-time link (sent by the backend). The link opens **Create your password**; saving it signs the student in, opens the dashboard and marks the registration **Password created** (`hub_password_set`). Failed emails keep the row Verified with a **Send invite** button. Setup: the backend needs `SMTP_URL` (emails) and the site in `ALLOWED_ORIGINS` (where the link returns). |
| 27 | **Paging** | Admin → Career Hub lists | 20 rows a page with Previous / Next; Users also lists every sign-in account (profiles, staff marked) with a Login column; Students show Invite sent / Password created. |

**Google Sheet + Drive setup (fee payments, college registrations, career readiness):**
1. Create a Google Sheet → Extensions → Apps Script → paste `google-apps-script/Code.gs` (optional: put a Drive folder id in `FOLDER_ID`; otherwise "InGage fee receipts" is created).
2. Deploy → New deployment → **Web app**, Execute as **Me**, Who has access **Anyone** → copy the `…/exec` URL.
3. In `public/index.html` set `CFG.sheet.url` to that URL and `CFG.sheet.view` to the Google Sheet link (the admin pages then show a **📊 Google Sheet** button). Rebuild.
4. Tabs "Fee payments", "College registrations" and "Career readiness" are created on the first answer. Keep the sheet and the receipts folder shared only with your team: they hold students' personal and payment details.

**Uploads:** nothing to set up; the backend stores files in MongoDB. Log in to Admin with a **staff** account to upload (the local `InGage` login can paste links but not upload).
**Existing S3 files** (`ingage-lms` bucket) are still public links: anyone who copies a link can open the file. To make them website‑only too, move them to private storage (upload them through Admin, or make the S3 bucket private and serve signed links).

**Scan QR & pay setup:**
1. **Your own QR picture:** save it as e.g. `public/assets/pay-qr.png` (in the website project that embeds the portal, `Edutech/public/assets/pay-qr.png`) and set `CFG.upi.qr:'/assets/pay-qr.png'` in `public/index.html`. Learners scan it at checkout and on the Registration form, enter the amount shown and submit the UTR. **Or** put your UPI ID (VPA) in `CFG.upi.id`, e.g. `upi:{id:'ingage@okicici',name:'ingage EduTech'}`. While it is empty, the "Scan QR" tab says "QR payment is being set up" and UPI stays the default method.
   Admin → QR payments is the verification sheet: filter (Pending / Approved / Rejected), search by name, phone or UTR, Approve / Reject, approved total and **⬇ Export to Excel**.
2. With the backend on, requests are saved in the `payment_requests` collection: learners can add only their own pending request, staff approve or reject, and a UTR can be used only once.
3. Approve payments while signed in with a **staff** account (row in `staff`). The local `InGage` admin login sees only payments made in that browser.
4. Always match the UTR **and** the amount with your bank / UPI app before you approve.

**Edit the content** in:
- `public/site-features.js` → `COURSE_INFO` (technologies, industry relevance, applications per course), `PLACEMENT` (placement section), `INTERN` (Internships page)
- `public/progress.js` → `MILESTONES`, `TRACK_UNLOCK`, `MS_TEXT` (congratulation messages)
- `public/index.html` → course list `C` (title, hours, fee, *What you'll learn* `l`, outcomes `o`, skills `k`)

## Layout check

`scripts/check_layout.py` opens every page at 7 screen sizes (1920 → 390 px), logged out and logged in, and reports
sideways scrolling, content running off screen, and headings that don't line up with the logo.
Run `npm start`, then `pip install playwright && playwright install chromium && python3 scripts/check_layout.py`.

## Cyber Security Essentials (course 6)

`public/cyber-course.js` holds the course: 10 modules, 26 slide decks and a 5-question MCQ test per module
(questions written from the slides; score 3 of 5 to unlock the next module). Decks load from S3:
`Cyber Security Essentials/Slides/<deck file name>.pptx`, shown with the Office Online viewer.
18 lab videos come from `Cyber Security Essentials/Videos/<file name>.mp4` (list `VIDEOS` in the same file: module,
deck it follows, S3 file name, title). They play in the site's own player; finishing a video completes the step, and a video
that is not uploaded yet shows "This video is not available yet". Upload them as `.mp4` (browsers cannot play `.wmv`).
`npm run check-media` checks these links too.

## Mobile App Development (course 7)

`public/mad-course.js` holds the course: 10 modules, each with 2 slide decks, that day's video and a 5-question MCQ test.
Files load from S3: `Mobile App Development/Slides/<file name>.pptx` and `Mobile App Development/Videos/Day1.mp4 … Day 10.mp4`.
Lesson titles come from the file names; modules 8–10 reuse the Day-6 slides (API basics, state management, offline storage).
Course card details (careers, pay ranges, industries) are in `index.html` (`C`, `AIDEF`, `AISAL`), the course page sections
in `public/site-features.js` (`COURSE_INFO[7]`) and the chatbot career map in `public/role-skills.js`.

## Courses added in Admin → Courses (saved online)

Courses added or edited in **Admin → Courses** (name, picture, fee, status, modules, lessons with slide/video links, MCQs,
careers) are saved to the server collection `site_courses`.
Every visitor's browser reads that collection on load (`public/course-sync.js`), so the course
appears for all learners. Only staff (accounts in `staff`) can write; visitors and learners can only read.
- Sign in to Admin with your **staff account**. The course list then says *Saved online*. In demo mode
  (no backend) it says *Saved in this browser only*, as before.
- Changes made earlier that were only in your browser are uploaded the next time staff open the Admin dashboard.
- New Admin courses get numbers from 101, so they never clash with courses added in code (1, 2, 3 …).
- Courses in the code (`public/*-course.js`) still load first; an online copy only adds to or overrides them.
- **InGage admin login → saved online:** create an account on the site for a staff email with the same password as the
  InGage login, make it staff (`cd ../backend && npm run make-admin -- you@example.com admin`),
  then set `CFG.admins[0].email` in `public/index.html` to that email. Otherwise changes made with the InGage login stay in that browser.

## Other courses built from S3 files

Each has its own file with the curriculum, 5-question MCQ tests, capstone projects (`w.CAPS[id]`) and, where given, the card picture:
`public/pcb-course.js` (course 2, PCB Design & Testing — replaced 3D Modeling with LiDAR; videos in `PCB Design/Videos/` and
`PCB Design/Videos/Kicad/`), `public/dt-course.js` (course 5, Digital Twin, folder `Digital_Twin`), `public/ev-course.js` (course 8),
`public/robot-course.js` (course 9, Industrial Robot Programming and Operations) and `public/iot-course.js` (course 10, Internet of
Things: 15 modules, 37 decks and 32 videos matched to modules by topic) and `public/cabling-course.js` (course 11, Information
Network Cabling: 15 modules, 39 decks, 16 lab videos and 3 hardware videos in `Videos/Hardware/`) and
`public/lanwan-course.js` (course 12, Computer Network through LAN & WAN: 10 modules, 29 decks, 12 videos) and
`public/ada-course.js` (course 13, Advanced Data Analytics using Python & Visualization: 7 modules, 21 decks, 6 videos;
the S3 folder is spelled "Advanced Data Analytics using Python, Visulaization") and `public/i40-course.js` (course 14,
Industry 4.0 & 5.0: 10 modules, 26 decks, task videos 1-10 in the S3 folder "Industry 4.0 & 5.0") and
`public/ne-course.js` (course 15, Network Essentials: 10 modules, 24 decks, 8 videos, video n in module n) and
`public/isi-course.js` (course 16, IoT & Sensor Integration, Applications (ESP32): 15 modules, 31 decks, 34 videos). Its videos
are the same files as the Internet of Things course; a lesson can carry an `alt` link, and the player falls back to that copy
while a video is not yet in the course's own folder. `public/dm-course.js` (course 17, Digital Marketing, 80 hours:
23 modules, 47 decks, 52 Tamil videos; videos 9-25 are named "9.mp4" … "25.mp4"; modules 21-23 hold the practical videos).
`public/dw-course.js` (course 22, Data Warehousing: 10 modules, 25 decks, 14 videos; S3 videos 8 and 13 are copies of 3 and 6
and are used only as their backup `alt` links; the picture is `UPC_IMG[22]`).
Coming soon (no lessons yet): courses 18-21, Architectural Visualization, Industrial Metaverse, Game Development and Graphic
Design, and courses 23-25, Embedded System Design, C & Micro Controller Programming, Software Testing & Automation and
UI/UX Design (their S3 folder names are a guess until the files are uploaded). Their pictures and future S3 folders are in `public/upcoming-courses.js`; when the slides and videos are
uploaded, add a curriculum file for the course and remove `soon:1` from its entry in `index.html`.
Course card details (careers, pay, industries) are in `index.html` (`C`, `AIDEF`, `AISAL`), page sections in `site-features.js`
(`COURSE_INFO`), career roles in `role-skills.js`, and chatbot keywords for each course in `index.html` (`KW`, `AIINT`).

## Course slides & videos (Amazon S3)

**Replacing slide decks:** upload the new file over the old one on S3 (same folder and name), then change `DECK_V` in
`public/index.html` (for example to today's date) and redeploy. Every slide link gets `?v=<DECK_V>`, so the Office viewer
and browsers load the new file instead of a cached copy. Partner-logo-free decks (Nov 2026) are kept locally in
`cleaned-decks/`, kept outside the project folder (next to it) so the project stays small to zip and upload:
`upload-to-s3/` mirrors the bucket, `originals-backup/` holds the files as they were.

`public/drive-media.js` loads every lesson of *IT Network System Administrator* from the S3 bucket `ingage-lms` (ap-south-1),
folder `IT Network System Administrator/`:
- Slides: `slides/M1-1.pptx` (*Download PPT*) and `slides/pdf/M1-1.pdf` (shown in the lesson viewer), 30 decks.
- Videos: `videos/<the lesson's video path in MD>.mp4`, played in the site's own player (so watching to the end marks the step complete).
- Files must stay publicly readable. To move the files, change `DRIVE_MEDIA.s3`.
- A video that S3 doesn't have falls back to the Google Drive copy (`DRIVE_MEDIA.videos`). Today all 25 videos are on S3;
  `npm run check-media` checks every slide and video address.
- To host the files next to `index.html` instead (`public/slides/`, `public/slides/pdf/`, `public/videos/`), set `DRIVE_MEDIA.on = false`.

The chatbot's course knowledge (`public/course-knowledge.js`) was written from the text of all 30 decks:
key facts per module, all software (with system requirements) and the lab PC hardware spec.

## 🔑 Where to put your AI_API_KEY (only one place)

Open the file **`.env`** in the project folder and replace the placeholder:

```diff
- AI_API_KEY=PASTE_YOUR_AI_API_KEY_HERE
+ AI_API_KEY=your-real-key
  AI_MODEL=gemini-3.8-flash
  AI_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai/
```

That's it. Don't put the key in `index.html` or any other file. The browser never sees it; only the backend reads it.
Using a different provider? Change `AI_BASE_URL` and `AI_MODEL` too (any OpenAI-compatible API).

## Run it

Needs **Node.js 18+** (https://nodejs.org).

```bash
npm install        # once
npm run check-ai   # sends one test question to the AI: prints the answer, or exactly what is wrong
npm start          # opens the site + backend at http://localhost:5173
npm test           # 85 automated tests (no internet / key needed)
npm run dev        # demo mode: canned AI replies, no key needed
```

`npm start` is the full backend: it serves the website and the chat API at `/api/chat`, so you can also run it on any
Node host (VPS, Render, Railway…): set `PORT` and the same three `AI_…` variables in the host's settings.
If the key is missing or wrong, the chatbot still works with its predefined answers.

## Go live (backend)

The server is in `../backend/` (Node.js + Express + MongoDB). Setup, settings and deployment: **../backend/README.md**.

```bash
npm run gold         # 38 gold conversations against the real AI → docs/gold-eval-results.md
INGAGE_API_URL=https://api.your-site npm run build   # dist/index.html with the backend address baked in
```

`CFG.api.url` in `public/index.html` is the backend address (set by the build from `INGAGE_API_URL`; empty = demo mode,
everything stays in the browser). The chatbot finds `…/api/chat` on the backend by itself.

**Mentors and admins** use Admin login with a normal account (sign up once on the site) that is marked as staff.
With the backend on, the in-page demo admin password is not accepted. Add a staff member with:

```bash
cd ../backend && npm run make-admin -- name@example.com admin     # or: mentor
```

### Emails from InGage

Sign-in, invite and password-reset emails are sent by the backend with InGage wording. Set `SMTP_URL` and `MAIL_FROM`
in the backend settings (GoDaddy email: `smtpout.secureserver.net`, port `465`; Google Workspace: `smtp.gmail.com` with
an app password). Without them the emails are only written to the server log.

### Payments (CCAvenue + Scan QR & pay)

Online payments go through **CCAvenue** (cards, UPI, net banking, wallets), in `public/ccav-pay.js`:
- **With the backend:** the backend makes each order (the fee comes from the course or program in MongoDB, with the
  portal's coupon codes), the learner pays on CCAvenue's page, and CCAvenue posts the result to the backend, which checks
  it and enrols the learner (course checkout) or saves the registration (Registration & payment form). The CCAvenue
  merchant ID, access code and working key are only in `../backend/.env`: see `../backend/API-KEYS.md`.
- **Demo mode (no backend):** a dummy test checkout in the page; no money is charged, the learner picks
  "Payment success" or "Payment failure".

"Scan QR & pay" (`qr-pay.js`, UPI QR + 12-digit UTR, approved by Admin) works in both modes.

### Server data (MongoDB; access rules per collection in ../backend/src/policies/table-access.policy.js)

| Collection | Holds | Access |
|---|---|---|
| `profiles` | name, phone, situation, goal, hours per week | the learner; staff can read |
| `learner_state` | enrollments and LMS progress | the learner; staff can read |
| `doubts` | mentor doubts and mentor answers | learner adds/reads own; staff read and answer |
| `staff` | mentors and admins | added by the site owner only (`npm run make-admin`) |
| `rate` | shared chat and sign-in rate limits | the server only |

Every collection, field and endpoint: `../db-backup/InGage-Reference-Data.xlsx`.

### Chat settings (backend environment variables)

| Name | Purpose |
|---|---|
| `AI_API_KEY` + `AI_BASE_URL` + `AI_MODEL` | any OpenAI-compatible API (used first; this project: Gemini) |
| `AI_REASONING_EFFORT` | sent as `reasoning_effort` (Gemini default `low`; empty = not sent) |
| `ANTHROPIC_API_KEY` / `OPENAI_API_KEY` / `GEMINI_API_KEY` | alternatives, checked after `AI_API_KEY` |
| `CHAT_MODEL` | override model |
| `ALLOWED_ORIGINS` | comma-separated site origins allowed to call the API (**set this in production**) |
| `RATE_LIMIT` | messages per user or IP per minute (default 15) |
| `MOCK_AI=1` | canned replies, no AI call |

Never put an AI key in `index.html`.

## How a message is answered (gold document rules)

1. **The AI leads.** Every typed question goes to the AI when it is available. The old keyword answer is sent to it as context,
   and that answer's buttons and course cards are shown under the AI reply. If the AI is off or fails, the keyword answer is shown.
2. **Rules** (`systemPrompt` in `../backend/src/services/chat-engine.service.js`): an honest guide; a fit check with at most 3 questions,
   one at a time (situation, goal, hours per week); a recommendation with 2–3 reasons and what the course will not give, or a plain
   "nothing fits"; ingage courses only; "coming soon" courses never pushed. Learners get concept help with an example and a module
   reference, never quiz answers; career answers use 5 parts (Goal, How far this course gets you, Gaps, Next steps, Honest timing).
   No job or salary guarantees and no unsourced figures; no pressure tactics; never asks for or repeats Aadhaar, PAN, card numbers,
   OTPs or passwords (these are also removed before the AI sees them); says it is an AI; under-18s are pointed to a parent or guardian.
3. **Hand-offs**: the AI ends a reply with `HANDOFF: support | mentor | helpline`, and the site turns it into buttons (contact and call,
   send doubt to mentor, Tele-MANAS 14416 / 112). Distress is also detected on the server, so the helpline is always shown even if
   the AI forgets or fails.
4. **Login check**: signed-in learners send their sign-in access token; the function reads their enrollments and profile from the
   database instead of trusting the browser. Everyone else is treated as a visitor.
5. **Role-to-skills map** (`public/role-skills.js`, a DRAFT for ingage to sign off) feeds career answers. A course with no roles
   written there gets draft roles built from its own job roles, skills and modules (marked "not reviewed yet").
7. **New courses need no chatbot change.** Every message sends the AI the current course list from the website (status, fee,
   hours, modules, outcomes, skills, job roles, capstone projects) and, for the course on screen, its module and lesson material.
   Adding a course (a `*-course.js` file or the admin course editor) is enough; the chat function only needs a redeploy when
   `../backend/src/services/chat-engine.service.js` itself changes. Up to 40 courses are sent.
6. Mentor doubts (`Send doubt to mentor`) are saved to the `doubts` table, never sent to the AI; mentors answer them in the admin dashboard.

## Bugs fixed

| Bug | Fix |
|---|---|
| Live AI never ran (`CHAT_API` was empty, no backend) | backend + automatic backend / localhost URL |
| Non‑English questions with no match only got the help menu | sent to live AI |
| On a course page, every unmatched question got the course overview again | real questions go to live AI |
| A keyword hijacked the question ("Can I study while working a night shift **job**?" → job roles list; same in Hindi) | coverage + study‑around‑work checks send these to AI |
| On a course page, "how long is this course" showed two unrelated DHCP/Ubuntu quiz questions | answers duration / fee for the course on screen |
| After one Tamil/Hindi/Telugu message, every later English message was answered in that language | an auto‑detected language switches back when you type English; a language picked from the menu stays |
| No typing indicator while waiting for the AI; double sends possible | typing bubble, send blocked until the reply arrives |
| HTML of bot bubbles was sent to the AI as chat history | plain text only |
| `**bold**` was the only formatting; links/bullets showed raw | safe markdown: bold, `code`, bullets, https links (everything escaped first) |
