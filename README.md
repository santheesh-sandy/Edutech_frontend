# InGage EduTech — Frontend (ingage-frontend)

The website (React + Vite), the learning portal (`portal/`, built into `public/lms/`) and the Google career program pages.
The API is a separate project: **ingage-backend** (Node.js + Express + MongoDB).

## Run on your PC
1. Start the backend first, in the `ingage-backend` folder: `npm install` once, then `npm run dev` (http://localhost:8787).
   With the MongoDB on this PC instead of the one in `.env`: `npm run setup:local` once, then `npm run dev:local`.
2. Here: `npm install` once, `npm --prefix portal install` once, then `npm run dev` → http://localhost:5173
   - The dev server passes `/api`, `/auth/v1`, `/rest/v1`, `/storage/v1` to the backend, as nginx does on the server.
   - Backend somewhere else: `BACKEND_URL=http://localhost:8796 npm run dev`.

## Where the page content comes from: one service per feature

```
component → useService(aboutService.getContent) → src/services/features/about.service.js ─┬→ src/mocks/about.mock.json   (static text)
                                                                                          └→ src/api/apiClient.js → backend → MongoDB
```

Components only talk to a service. The service decides where the data comes from: its mock file, the backend, or both.

| Service (`src/services/features/`) | Mock file (`src/mocks/`) | Backend (`/api/website/…`) |
|---|---|---|
| `home.service.js` | `home.mock.json`, `hero.mock.json` | |
| `layout.service.js` | `layout.mock.json` (footer, menu headings) | |
| `about.service.js` | `about.mock.json` | |
| `contact.service.js` | `contact.mock.json` | |
| `webinar.service.js` | `webinar.mock.json` | |
| `center-of-excellence.service.js` | `center-of-excellence.mock.json` | |
| `policy.service.js` | `policies/<privacy, terms, refund, delivery>.mock.json` | |
| `careers.service.js` | `careers.mock.json` | `jobs?listingType=career` |
| `apply.service.js` | `apply.mock.json` | `jobs?listingType=apply` |
| `course.service.js` | `course.mock.json` | `courses`, `courses/:slug`, `menu`, `coupons/:code` |
| `hackathon.service.js` | | `hackathons` |
| `search.service.js` | `search.mock.json` | `search` |

- **Change a text:** edit the mock file, then rebuild the site.
- **Move something from a mock to the backend later:** change only its service; the components stay as they are.
- **New feature:** add `src/mocks/<feature>.mock.json` and `src/services/features/<feature>.service.js`, and export it in `src/services/index.js`.

## Commands
| Command | What it does |
|---|---|
| `npm run dev` | builds the portal, starts the site |
| `npm run lms` | rebuilds the portal into `public/lms/` |
| `npm test` | portal tests, lint, production build |
| `npm run package:prod` / `package:qa` | `release/ingage-edutech-frontend.zip` for AWS (no passwords) |

Deploying: `deploy/aws/README.md` (upload this zip and the backend's zip; both unzip into `ingage-edutech/`).

---

# InGage EduTech — Frontend Web Platform

A modern, high-performance web application for **InGage EduTech**, built with **React**, **JavaScript**, and **Vite**.

Page content comes from the ingage-backend API (see "Where the page content comes from").

---

## 📁 Repository Structure

```text
ingage-edutech/
│
├── public/                       # Static public assets (images, logos, videos)
│   ├── assets/
│   │   ├── brand/                # InGage logos and brand badges
│   │   └── ...
│   └── videos/                   # Masterclass and media assets
│
├── src/                          # Application source code
│   ├── assets/                   # Local media and SVGs
│   ├── components/               # Reusable modular UI components
│   │   ├── About/                # About sections & features
│   │   ├── apply/                # Unified multi-journey application modals & forms
│   │   ├── Careers/              # Job cards, category filters & JobDetailModal
│   │   ├── common/               # Shared components
│   │   ├── Courses/              # Course catalogs, search, filters & CourseDetailModal
│   │   ├── Footer/               # Corporate responsive footer
│   │   ├── Hackathons/           # Hackathon showcase & challenge tracks
│   │   ├── legal/                # Legal modal & subcomponents
│   │   ├── CoESetupModal.jsx     # Institutional ₹1.5 Cr CoE Blueprint modal
│   │   ├── Navbar.jsx            # Sticky navigation with course dropdowns & login UI
│   │   └── ...
│   ├── api/                      # apiEndpoints.js (every address) and apiClient.js (one request function)
│   ├── services/features/        # <feature>.service.js: mock and API data of one feature
│   ├── mocks/                    # static content: <feature>.mock.json
│   ├── hooks/useService.js       # gives a component the answer of a service
│   ├── i18n/                     # Internationalization configuration & translations
│   ├── pages/                    # Page components
│   │   ├── AboutUs.jsx           # Dedicated About Us page
│   │   ├── Apply.jsx             # Dedicated Apply Now talent portal
│   │   ├── CareersPage.jsx       # Dedicated Careers & Opportunities page
│   │   ├── CenterOfExcellence.jsx# Dedicated CoE Lab infrastructure page
│   │   ├── ContactUs.jsx         # Dedicated Contact Us & institutional enquiry
│   │   ├── CoursesPage.jsx       # Dedicated Courses & Certifications catalog
│   │   ├── Hackathons.jsx        # Dedicated Hackathons & challenges page
│   │   ├── PrivacyPolicy.jsx     # Privacy Policy portal
│   │   ├── TermsAndConditions.jsx# Terms & Conditions portal
│   │   └── WebinarPage.jsx       # Live Career Readiness Masterclass page
│   ├── config/site.js            # Company details, official email, portal login URL, policy links
│   ├── programs/                 # Scripts & styles for the Google Certified Career Programs pages
│   ├── styles/                   # Design system tokens & utility stylesheets
│   ├── utils/                    # Frontend helpers (form delivery, navigation)
│   ├── App.jsx                   # Main layout and client-side page router
│   ├── main.jsx                  # React DOM entrypoint
│   └── index.css                 # Global styling & responsive typography
│
├── index.html                    # Single-Page Application HTML5 template
├── google-certified-career-programs/   # Static "Google Certified Career Programs" pages
│   ├── index.html                #   Programs landing page (Tailwind CSS)
│   └── <program>/index.html      #   Registration pages: generative-ai, cloud-computing-foundations,
│                                 #   cloud-engineering, data-analytics, cyber-security
├── tailwind.config.js            # Tailwind config (programs landing page only)
├── vite.config.js                # Vite bundler configuration (multi-page build)
├── package.json                  # Frontend dependencies and npm scripts
└── README.md                     # Project documentation
```

---

## 🛠️ Technology Stack

- **Framework**: [React 19](https://react.dev/)
- **Build Tool / Bundler**: [Vite 6](https://vitejs.dev/)
- **Language**: JavaScript (ES Modules)
- **Icons**: [Lucide React](https://lucide.dev/)
- **Localization**: [i18next](https://www.i18next.com/) & `react-i18next`
- **Styling**: Vanilla CSS3 with responsive fluid design tokens & modern aesthetics
- **Architecture**: one project, three parts:
  ```
  Edutech/Edutech/
  ├── src/, public/ …   React website (Vite)           npm run dev / npm run build
  ├── portal/           learning portal (one HTML app)  npm run lms   → public/lms/index.html
  └── backend/          Node.js + Express + MongoDB     npm run backend (settings: backend/.env, keys: backend/API-KEYS.md)
  ```
  The backend holds accounts, courses (videos on AWS S3, links only for enrolled learners), CCAvenue payments and
  Admin data, and every website form when `VITE_API_URL` is set — see [Forms](#-forms).

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** >= 18.18
- **npm** >= 9.0.0

### 1. Installation
Install all frontend dependencies:
```bash
npm install
```

### 2. Development Server
Start the local Vite development server:
```bash
npm run dev
```
Open your browser and visit: `http://localhost:5173`

### 3. Production Build
Generate optimized, minified production assets:
```bash
npm run build
```
The production bundle will be output to the `dist/` directory.

### 4. Preview Production Build
Preview the generated production build locally:
```bash
npm run preview
```

---

## 🌐 Features & Frontend Behavior

- **Navigation & Routing**:
  - Sticky header navigation with dropdowns for Google-Certified and InGage-Certified courses.
  - Client-side routing with instant top scroll positioning. Each page is loaded on demand (code-split) and unknown URLs show a 404 page.
  - UI-only login button.
- **Course Catalog & Filtering**:
  - In-memory search and multi-category filtering (Google Cloud, AI/ML, AR/VR, Data Analytics, Cybersecurity).
  - Interactive Course Detail modal with hands-on lab highlights and enrollment request state.
- **Center of Excellence (CoE)**:
  - 6 CoE laboratory domains and interactive CoE Blueprint Setup Modal.
- **Careers & Opportunities**:
  - Searchable job opportunities with domain and experience-level filters.
  - Direct job application flow with client-side form validation and success confirmation.
- **Internships & Hackathons**:
  - Structured engineering tracks, project highlights, cash prize hackathons, and immersion application modals.
- **Career Readiness Masterclass (Webinar)**:
  - Video showcase, 4-pillar recruiter strategy blueprint, and QR code registration link.
- **Contact Us & Institutional Inquiries**:
  - Department desks, interactive office map, and client-validated inquiry forms with immediate visual confirmation.
- **Responsive Layout**:
  - Fluid mobile-first grid supporting small mobile (320px+), mobile (375px+), tablet (768px+), and desktop (992px+).

---

## 📨 Forms

All forms — Contact, Apply, Careers job application, Internship application, Course enquiry, CoE blueprint request and the five Google program registration forms — share `src/utils/formSubmit.js`.

**With the InGage backend (recommended):** set `VITE_API_URL` (on the server the site's own address, `https://ingageedutech.com`; locally
`http://localhost:8787`) and rebuild. Every form is then saved in MongoDB (`POST /api/forms`, attachments included), staff
get an email at the backend's `FORM_NOTIFY_EMAIL`, and a Google program registration gets its ₹499 CCAvenue payment link
straight away. The email has the answers and the attached file; the saved copy is in the collection `websiteFormSubmissions`.
`npm run package:qa` / `npm run package:prod` build the site and the learning portal against the QA / live address automatically.

**Without the backend:**

1. Create a form at a hosted form service such as [Formspree](https://formspree.io) or [Web3Forms](https://web3forms.com). File attachments (resumes, proposals) usually need a paid plan.
2. Copy `.env.example` to `.env` and set `VITE_FORM_ENDPOINT` to the form's POST URL. Set `VITE_FORM_ACCESS_KEY` only if your provider needs it (for example, Web3Forms).
3. Rebuild. In Netlify or Vercel, add the same variables under the project's environment settings instead of committing `.env`.

If `VITE_FORM_ENDPOINT` is empty, forms open the visitor's email app pre-filled to the official address in `src/config/site.js` (info@ingageedutech.com), so no enquiry is silently lost.

### Program registration payments

The ₹499 program registration pages collect the student's details and send them like any other form. There is no payment gateway in the site itself:

- Set `VITE_PROGRAM_PAYMENT_URL` to an **https** payment page (for example a CCAvenue payment link) and students are taken there right after registering. The submit button then reads "Submit & Proceed to Payment".
- Leave it empty and the button reads "Submit Registration"; students are told the team will send the payment details on WhatsApp/email.

See [Payment Gateway Readiness](#-payment-gateway-readiness) for the full setup.

Each form validates input, limits field lengths, accepts only PDF/DOC/DOCX uploads up to 10MB, and includes a hidden honeypot field to filter spam bots.

---

## 💳 Payment Gateway Readiness

The site includes everything Indian payment gateways (Razorpay, PayU, Cashfree, CCAvenue, PhonePe) check during merchant website verification:

| Requirement | Where |
| --- | --- |
| Privacy Policy | `/privacy-policy` (includes payment data handling and Grievance Officer) |
| Terms & Conditions | `/terms-and-conditions` (pricing, payments, taxes, governing law, grievance redressal) |
| Cancellation & Refund Policy | `/cancellation-and-refund-policy` |
| Shipping & Delivery Policy | `/shipping-and-delivery-policy` (digital service delivery timelines) |
| Contact details (legal name, address, phone, email) | `/contact-us`, every policy page and every footer |
| Products with prices in INR | `/google-certified-career-programs/` and each registration page (₹499, GST inclusive) |
| Policy acceptance at checkout | Consent line with links under every registration button |

All policy pages are linked from the footer of every page (main site, legal pages and program pages).

### Before you apply

1. **Confirm the business details** in `src/config/site.js` (`COMPANY`): the registered company name, address, phone and email must match your KYC documents exactly. Add your GSTIN/CIN if you want them shown, and the Grievance Officer's name.
2. **Review the policy wording** in `src/mocks/policies/*.mock.json` — especially the refund window (7 days / before program access), refund timelines and delivery timelines — and adjust to what your business will honour.
3. Deploy on your own domain with HTTPS, then submit the website URL to the payment gateway.

### Connecting the payment gateway

- **Payment link / payment page (no backend needed):** create a ₹499 payment page in the gateway dashboard and set `VITE_PROGRAM_PAYMENT_URL` to it. Students are sent there after they register.
- **Return pages:** in the gateway dashboard set the redirect URLs to `https://<your-domain>/payment-success` and `https://<your-domain>/payment-failed`. These pages show the payment reference the gateway passes back (for example `order_id`), are excluded from search engines, and link to support and the refund policy. Gateways that post the result with an HTTP POST (for example PayU's surl/furl) need a small server-side endpoint instead, because this is a static site.
  For **CCAvenue**, register the backend address `https://<api-domain>/api/payments/ccavenue/response` as the redirect / cancel URL instead: the backend checks the payment and then sends the learner to these two pages.
- **Course checkout (CCAvenue):** the InGage backend (`backend/`) creates each CCAvenue order and checks the payment with the working key; the keys stay on the server, never in this frontend. CCAvenue returns learners to `/payment-success` or `/payment-failed`.

---

## 🎓 Google Certified Career Programs

These pages live at `/google-certified-career-programs/` and are plain HTML + vanilla JS built by Vite alongside the React app (see `build.rollupOptions.input` in `vite.config.js`). They are linked from the Courses menu, the footer and the homepage search.

- The landing page uses Tailwind CSS, compiled at build time from `src/programs/landing.css` (only this page loads Tailwind).
- Each registration page has its own `style.css` next to its `index.html`, plus the shared `src/programs/registration-shared.css` and `src/programs/registration.js`.
- Icons are inline SVG (no icon web font). Program images are in `public/assets/programs/`.
- Fonts: Apple devices use their built-in San Francisco font; other devices use Inter Tight from Google Fonts.

---

## 📚 Courses page learning portal (`/courses`)

The top of the Courses page is the InGage learning portal, the same app as https://skillingwithingage.com: landing, courses, course details, student log in / sign up, My Learning, Admin, internships & jobs and the AI chatbot. It fills the page between this site's header and footer. **COURSES** in the header opens it directly (the Courses dropdown is off: `COURSES_MENU` in `src/components/Navbar.jsx`), and there is one header: on every page the site header shows the portal menu (INTERNSHIPS, MY LEARNING / ADMIN after signing in; COURSES itself opens the portal and its "Explore Courses" button lists every course) and its Log in / Log out button; the portal's own bar is hidden. On `/courses` the menu is live; other pages show the last menu the portal reported (saved in `localStorage` as `lms-menu`) and their clicks open that part of `/courses` (Log in / Log out runs there too).

- **Files:** `public/lms/index.html` (the portal, one self-contained file) plus this project's embed layer `public/lms/embed-early.js`, `embed.js`, `embed.css`; the React side is `src/components/Courses/LearningPortal.jsx`.
- **Update the portal:** run `npm run lms` (builds `portal/` → `portal/dist/index.html` and copies it to `public/lms/`), then `npm run build`. For the live backend set `INGAGE_API_URL` first (see `backend/README.md`, Deploy).
- **Inside the portal (`portal/`):** course categories on All courses; a student dashboard in My Learning (My courses, Explore, Career Hub, Profile); Admin → Career Hub (Registrations, College registrations, Students, Users, Courses, Batches, Career Readiness) and the registration form at `/courses#register`. Its data is saved on the backend.
- **COURSES menu (header):** hovering COURSES shows InGage courses by category (`GET /api/courses`, loaded when the menu is first opened) and the InGage + Google programs (`src/components/CoursesHoverMenu.jsx`). Clicking an InGage course opens it in the portal from any page. On phones the same two lists sit under COURSES in the menu.
- **Dashboard-only header:** when a learner's My Learning or staff Admin is open, the header shows only the logo, "Student / Admin dashboard" and "← Back to courses", and the footer is hidden.
- **QR picture for payments:** put your UPI QR picture at `public/assets/pay-qr.png` and set `CFG.upi.qr:'/assets/pay-qr.png'` in the portal (`portal/public/index.html`), then `npm run sync-lms`.
- **Embed layer:** hides About, Contact, Why Us and Career, and the landing page's Our Impact and Our Courses blocks; hides learners' email IDs, dates and timestamps (staff in Admin still see them) shows slides and videos without a name watermark (they stay view-only); keeps the portal's scrolling inside it; opens Google / social sign-in in the full window and returns to `/courses#learn`; keeps the address bar in step (`/courses#learn`, `/courses#course`); reports its menu to the site header (`lms-state` message) and follows header clicks (`lms-cmd` event, see `LearningPortal.jsx`).
- **Admin → students:** the portal saves courses and job listings to the backend (staff session), so changes reach every learner, on both sites.
- **Backend `ALLOWED_ORIGINS`:** must list `https://ingageedutech.com` and `https://www.ingageedutech.com`, or email links and API calls from the site are refused.
- **Headers:** the portal needs same-site framing and inline scripts; `deploy/aws/nginx/` gives `/lms/` its own policy.

---

## 🚦 Environments: Local → QA → Production

| | Local (your PC) | QA (testing) | Production (live) |
|---|---|---|---|
| Address | http://localhost:5173 | https://qa.ingageedutech.com | https://ingageedutech.com |
| Start / build | `npm run dev` (or `npm run local`) | `npm run package:qa` | `npm run package:prod` |
| Settings file | `backend/.env` | `backend/.env.qa` (else `.env`) | `backend/.env.production` (else `.env`) |
| Database | your choice (`MONGODB_DB`) | `ingage_qa` | `ingage` |
| Payments | CCAvenue test | CCAvenue test (always) | CCAvenue live (`CCAVENUE_ENV=live`) |
| On the server | — | pm2 `ingage-qa`, port 8788 | pm2 `ingage`, port 8787 |

1. **Local:** `npm run dev` (same as `npm run local`) builds the learning portal and starts the backend and the website together (Ctrl+C stops both).
   `npm run test:all` runs every check (backend, portal, lint, build) before you ship.
2. **QA:** `npm run package:qa` → `release/ingage-edutech-qa.zip`. Upload with FileZilla, then on the server:
   `unzip -o ingage-edutech-qa.zip && cd ingage-edutech-qa && bash install.sh`. Test everything on the QA address.
3. **Production:** when QA is good, `npm run package:prod` → `release/ingage-edutech.zip`, then
   `unzip -o ingage-edutech.zip && cd ingage-edutech && bash install.sh`.

QA and Production can share one AWS server (each has its own folder, port, pm2 app and nginx site) or use two servers.
Every zip **contains passwords** (`backend/.env.production`): keep it private (`release/` is git-ignored).
On the server nginx serves the website and the learning portal (`/lms/`) and passes `/api`, `/auth/v1`, `/rest/v1`,
`/storage/v1` and `/health` to the backend. Server details: [deploy/aws/README.md](deploy/aws/README.md).
If you embed third-party content later (analytics, chat widgets, YouTube), add its domains to `deploy/aws/nginx/csp-site.txt`.

### Admin → Courses (saved on the backend)

Course changes made in Admin are saved straight to the backend collection `site_courses` (`public/lms/course-cloud.js`); every learner reads that collection. Admin needs a **staff account** (sign up on the site, then `npm run make-admin -- email admin` in `ingage_EduTech/backend`); in-page admin passwords are no longer accepted when the backend is on. The backend allows course writes for staff only. A change that could not be saved (offline, not allowed) stays on that admin's computer only, with **Save online now** / **Discard** in Admin → Courses.
### Media guidelines
- Keep photos at a maximum of 1600px wide, as progressive JPEG or WebP at ~75% quality (usually 100–250KB).
- Encode background videos as H.264 MP4 at 720p–1280px with the audio track removed and `+faststart`. Give every video a `poster` image.
- Use web-safe file names (lowercase, hyphens, no spaces).

---

## 👥 Contributors & Maintainers
- **InGage EduTech Team**
- **Repository**: [ABINESH-GANESH/Ingage-Edutech](https://github.com/ABINESH-GANESH/Ingage-Edutech)
