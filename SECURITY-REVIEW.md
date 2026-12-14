# InGage EduTech – Security review (11 Dec 2026)

**How it was checked:** a code review of the backend, learning portal and AWS setup; attack probes against a temporary server (on a throwaway database); `npm audit`; and every test run afterwards.

**Test results:** backend 28/28, portal 252/252, API check 77/77 assertions (58 requests), and the site builds.

**Legend:**
- ✅ already in place
- 🔧 fixed in this review
- ⚠️ needs your action (accounts, keys, AWS console)
- 📋 not built yet (recommended later)

## Do these before going live (⚠️)
1. **Make the course S3 bucket private.** A course file opens without a signed link today (an unsigned request returns HTTP 200), and the file paths are easy to guess.
   - In the AWS console: S3 → bucket → Permissions → turn on **Block all public access**, and remove any public bucket policy.
   - The backend already gives enrolled learners signed links, because the AWS keys are set.
2. **Rotate the secrets that were exposed:**
   - the MongoDB Atlas password (it was shared in chat);
   - the Gmail app password (it was in a screenshot).
   Then rebuild the zip.
3. **Lock down MongoDB Atlas:**
   - Network Access: allow only the AWS server's IP;
   - use a database user with access to `ingageEdutech` only;
   - turn on backups (the free M0 tier has no automatic backups).
4. **Lock down AWS:**
   - security group: SSH (22) only from your own IP, plus 80/443;
   - the IAM user for the backend should only be allowed `s3:GetObject` on the course bucket.
5. **Payments:** live CCAvenue keys and `CCAVENUE_ENV=live`.
6. **Email:** a working SMTP app password for noreply@ (Google rejected the current one).
7. **Remove the sample data:** the `@sample.ingage.test` accounts, orders and questions.

## All 45 points

| # | Area | Status | What is in place / what changed |
|---|---|---|---|
| 1 | SSL/TLS & HTTPS | ✅ | certbot HTTPS with HTTP→HTTPS redirect; HSTS for one year (nginx). 🔧 The API now sends HSTS too. |
| 2 | Authentication & authorization | ✅ | Email + password or Google sign-in. Optional email confirmation. Every API call checks the signed-in user. |
| 3 | JWT security | ✅ | HS256 only (an "alg: none" token is refused, tested). The secret must be 32+ characters in production. Access tokens last 1 hour. Refresh tokens are random, stored hashed, and work once. |
| 4 | Role-based access (RBAC) | ✅ | Staff roles (admin/mentor) are kept on the server. Nobody can make themselves staff (tested: 403). Staff are added only with `npm run make-admin`. |
| 5 | Password hashing | 🔧 | bcrypt with a new random salt for every password. Raised from 10 to 12 rounds; old hashes still work. |
| 6 | Google OAuth | ✅ | The token must be issued for our Client ID, and the email must be verified by Google. ⚠️ Publish the consent screen. |
| 7 | MFA | 📋 | Not built. Recommended for admin accounts (an authenticator-app code). |
| 8 | API security | 🔧 | Access rules for every collection, size limits on requests, unknown columns refused. Filters now accept only plain values. |
| 9 | CORS | ✅ | Only the site's own addresses (`ALLOWED_ORIGINS`) may call the API from a browser. |
| 10 | CSRF | ✅ | Logins travel in the Authorization header, not cookies, so another site cannot act as the user. The CCAvenue reply is encrypted. |
| 11 | XSS | ✅/🔧 | Strict Content-Security-Policy on the website (scripts from our own site only). Uploaded files now open in a sandbox and can never run as a page. The learning portal needs inline scripts, so its policy is looser. |
| 12 | NoSQL injection | 🔧 | `{"$ne": null}` style values are refused in login and in data filters (tested: 400). Before the fix, one filter type let operators through. |
| 13 | Broken access control | 🔧 **critical** | **A learner could add any course to their own enrolments and open paid videos for free.** Now the server keeps a new enrolment only with proof: an approved QR payment, a paid CCAvenue order, or a student record created by staff. The amount comes from the payment, not from the browser (tested). |
| 14 | IDOR | ✅ | Every learner sees only their own profile, progress, questions and payments (tested). Résumé files are checked against the owner's ID. |
| 15 | API rate limiting | 🔧 | Limits in the backend for sign-up, login, sign-in links, password reset, forms, chat and uploads. Added nginx limits: sign-in and forms 10 per minute, the rest of the API 20 per second, per address. |
| 16 | Brute-force protection | 🔧 | 10 login tries per email per 5 minutes (tested: the 11th gets 429). Added 60 per network per 5 minutes. |
| 17 | Input validation | 🔧 | Types and lengths are checked per field. Uploaded files must now really be what they claim: a web page renamed `.pdf`, or script in a `.txt` résumé, is refused (tested). |
| 18 | Session management | 🔧 | Sign-out ends the saved login on the server. A new password now signs out every other device and keeps the current one (tested). Note: logins are kept in browser storage, which is why the XSS rules matter. |
| 19 | Security headers | ✅/🔧 | nosniff, frame protection, referrer policy, permissions policy, CSP, HSTS. These are the headers helmet.js would set, set directly with nginx and Express. `server_tokens off` hides the nginx version. API answers are `no-store`. |
| 20 | MongoDB security | ⚠️ | Atlas with TLS. See "Do these before going live", items 2–3. |
| 21 | Encryption at rest / in transit | ✅ | HTTPS to the site; TLS to Atlas; Atlas encrypts stored data by default. |
| 22 | AWS S3 bucket | ⚠️ | **The bucket is public.** See "Do these before going live", item 1. |
| 23 | AWS IAM | ⚠️ | Give the backend's key read-only access to that one bucket. |
| 24 | Video signed URLs | ✅ | Enrolled learners get time-limited signed links (`MEDIA_LINK_HOURS`). This only helps once the bucket is private. |
| 25 | Course content protection | ✅ | Lesson links are blank for anyone not enrolled (tested). Screen recording cannot be stopped by any website. |
| 26 | File upload security | 🔧 | Allowed types and sizes, safe file paths, no overwriting, file content checked, uploads without an account limited to 20 per hour per network. Files are always downloaded or shown in a sandbox. |
| 27 | Payment gateway | ✅ | CCAvenue reply decrypted with the secret working key. Amount and currency must match the order. An order settles once (a repeated reply cannot pay twice or undo a payment). ⚠️ Live keys. |
| 28 | Webhook signature | ✅ | CCAvenue has no separate signature; its encrypted reply can only be made with our working key, which serves the same purpose. |
| 29 | Student data & privacy | ✅ | Own-data rules; staff-only lists; privacy policy and terms pages. The Admin users list never includes passwords. |
| 30 | Admin dashboard | 🔧 | Staff status is checked on the server for every admin action. **Removed a plain-text admin password (`Admin@123`) that was in the portal page**, and the "Demo admin" hint. 📋 MFA for admins. |
| 31 | Enrolment & access | 🔧 | See row 13. |
| 32 | Assessments & certificates | 📋 | Quiz checking and certificates happen in the browser, and there is no public "verify certificate" page. Recommended: server-side quiz scoring, certificates issued and stored by the server, and a verify page by certificate ID. |
| 33 | Environment variables & keys | ✅/⚠️ | `backend/.env` is git-ignored and `chmod 600` on the server; keys stay on the server, never in the browser. ⚠️ Rotate the exposed secrets. The release zip contains the keys: share it only by FileZilla. |
| 34 | Server & network | 🔧 | `install.sh` now turns on the firewall (SSH, 80, 443 only) and automatic security updates. In production the backend listens only on 127.0.0.1, so the internet reaches it only through nginx. |
| 35 | WAF | 📋 | None. Optional: AWS WAF, or Cloudflare in front of the site. |
| 36 | DDoS protection | ✅/📋 | nginx and backend rate limits; AWS Shield Standard is automatic. Cloudflare's free plan adds more. |
| 37 | Bot & spam protection | ✅ | Honeypot field on forms, rate limits, and invites only by staff (🔧 see below). No CAPTCHA. |
| 38 | npm dependencies | 🔧 | Was 2 critical and 1 high. Upgraded mongodb 6→7.10, mongoose 8→9.13, nodemailer 6→10.6. `npm audit` now reports 0 vulnerabilities (backend, website, portal). |
| 39 | Logging & monitoring | 📋 | pm2 logs only. Recommended: uptime alerts (e.g. UptimeRobot on `/health`) and log rotation. |
| 40 | Backup & recovery | ⚠️ | The old `ingage` database is kept as a backup, and there is a `db-backup/` folder. Turn on Atlas backups (paid tier) or schedule `mongodump`. |
| 41 | AI chatbot | ✅ | Key kept on the server; limits on message count and length; rate limit per address; enrolment taken from the server. Prompt injection can only change the bot's own reply. |
| 42 | OWASP Top 10 | 🔧 | A01 access control (row 13, fixed); A02 crypto (rows 1, 5, 21); A03 injection (row 12, fixed); A05 misconfiguration (rows 19, 34); A06 vulnerable packages (row 38, fixed); A07 authentication (rows 2–4, 16, 18); A08 integrity (row 27); A09 logging (row 39, 📋); A10 SSRF (the backend calls only fixed Google, CCAvenue and AI addresses). |
| 43 | VAPT | ⚠️ | This was an in-house code review with attack probes. For launch, a third-party penetration test is recommended. |
| 44 | Bug fixing & regression tests | 🔧 | New tests: self-enrolment refused, invites staff-only, fake file types refused, other devices signed out on a new password, old admin password refused. |
| 45 | Production deployment | ✅/⚠️ | `NODE_ENV=production`, JWT secret check, HTTPS, firewall, pm2 auto-restart. ⚠️ Items 1–7 above. |

## Also fixed
- **Invites:** anyone could create an account for any email through the invite link endpoint. Creating an account by invite now needs a staff login. Sign-in links for existing accounts still work for everyone.
- **API calls:** the portal no longer sends 5 needless user-data requests when a saved login has expired, and no longer re-uploads progress that has not changed.

## Changed files (this review)
- **Backend:**
  - `src/services/enrollment-guard.js` (new)
  - `src/services/data.service.js`
  - `src/services/auth.service.js`
  - `src/services/storage.service.js`
  - `src/services/form.service.js`
  - `src/controllers/auth.controller.js`
  - `src/controllers/storage.controller.js`
  - `src/middleware/cors.middleware.js`
  - `src/config/env.js`
  - `src/server.js`
  - `package.json` / `package-lock.json`
  - `test/api.test.js`
- **Portal:**
  - `public/index.html`
  - `public/api-client.js`
  - `public/cloud-sync.js`
  - `public/student-invite.js`
  - `tests/admin-login.test.mjs`
  - rebuilt `public/lms/index.html`
- **AWS:** `deploy/aws/nginx/ingage.conf.template`, `deploy/aws/install.sh`

## Re-check, 11 Dec 2026 (split release, fewer API calls)

**Dependencies:** `npm audit --omit=dev` finds 0 known vulnerabilities in the site, the backend and the portal.

**Live probes** (38, against a local server with a throwaway database), all passing:
- Visitors and learners cannot change courses. That includes Admin's picture-restore path.
- Learners read only their own profile, progress, payments, doubts and records. Visitors see only the public program catalogue.
- Operator objects (`{"$ne":null}`) in filters and in login are refused.
- `alg:none` tokens give nothing, and repeated wrong passwords get rate limited.
- Media links refuse bad tokens and `..` paths. Visitors' course lists contain no S3 or media links.
- A foreign origin gets no CORS permission. The security headers are present and `x-powered-by` is absent.
- 3 MB bodies, weak passwords and duplicate sign-ups are refused. A payment order ignores any amount the caller sends.

**Fixed:**
- **Bad ids:** a non-numeric id on `/api/courses/<id>` or `/api/course-image/<id>` caused a server error (500). It now returns 404, and there's a test for it.

**New in this change:**
- **Course pictures:** these are now served at `/api/course-image/<id>?v=<hash>`. Only PNG, JPEG, WebP and GIF are served; SVG is never served, since a picture that could run script must not come from this origin. Admin saves that carry the link put the stored picture back.
- **Course list:** it answers "304 not changed" when the caller's saved tag matches. The tag is a hash of exactly what that caller would receive, so it reveals nothing new.
- **Release:** it is split in two. `ingage-edutech-frontend.zip` holds no settings or passwords; the build stops if one would be included. Only `ingage-edutech-backend.zip` holds `backend/.env.production`.
