# InGage EduTech: complete package for the AWS server

Everything runs on one AWS server under one address, **https://ingageedutech.com**:

- the website,
- the learning portal (`/lms/`),
- the backend API (`/api`, `/auth/v1`, `/rest/v1`, `/storage/v1`, `/health`).

The database stays in MongoDB Atlas.

```
ingage-edutech/
├── README.md              ← this file
├── install.sh             ← installs / updates everything (run it on the server)
├── ecosystem.config.cjs   ← pm2: keeps the backend running (name "ingage")
├── backend/               ← Node.js + Express API
│   ├── .env.production    ← settings WITH PASSWORDS (copied to backend/.env on first install)
│   ├── src/               ← code: routes → controllers → services → models
│   │   └── models/           ← database schema, one file per collection (see backend/STRUCTURE.md)
│   ├── data/              ← 25 courses + 5 programs loaded into MongoDB
│   ├── scripts/           ← setup-db, seed, make-admin, postman
│   ├── postman/           ← API tests for Postman
│   ├── API.md · API-KEYS.md · MONGODB-SETUP.md · InGage-API-Reference.xlsx
├── website/               ← built website + learning portal (lms/), goes to /var/www/ingage
└── nginx/                 ← web server config + security headers
```

**This package contains your database password and AI key** (`backend/.env.production`). Don't share it, email it or put it on GitHub.

## Before you start (AWS console and DNS)

1. **Elastic IP:** in EC2, go to **Elastic IPs → Allocate**, then **Associate** it with your instance.
2. **Security group, inbound rules:**
   - allow **22** (SSH, your IP only), **80** and **443** (anywhere);
   - do not open 8787.
3. **MongoDB Atlas → Network Access:** add the Elastic IP.
4. **Domain DNS** (where ingageedutech.com is registered):
   - set the `A` records for **@** and **www** to the Elastic IP;
   - the domain then opens this AWS server;
   - you can do this last, since step 8 of the installer waits for it.

## Upload with FileZilla

1. **Connect:** FileZilla → **File → Site Manager → New site**:
   - Protocol **SFTP**
   - Host = Elastic IP
   - Logon type **Key file**
   - User **ubuntu**
   - Key file = your `.pem`
2. **Upload:** put both zips in `/home/ubuntu/`:
   - `ingage-edutech-frontend.zip`: website + learning portal + nginx settings (no passwords)
   - `ingage-edutech-backend.zip`: the Node.js backend + its settings (**contains passwords**: never share it)

   Both unzip into the same `ingage-edutech` folder.

## Install (SSH into the server once)

```bash
ssh -i your-key.pem ubuntu@YOUR_ELASTIC_IP
sudo apt-get update && sudo apt-get install -y unzip
cd ~ && unzip -o ingage-edutech-frontend.zip && unzip -o ingage-edutech-backend.zip
cd ingage-edutech
ADMIN_EMAIL=you@ingageedutech.com CERT_EMAIL=you@ingageedutech.com bash install.sh
```

The installer:
1. installs Node.js 20, nginx, pm2 and certbot;
2. checks the database;
3. copies the website;
4. starts the backend;
5. sets up nginx;
6. adds the free HTTPS certificate, once DNS points to the server.

It is safe to run again.

`ADMIN_EMAIL` makes that account an admin. Sign up on the site with that email first, or put `ADMIN_PASSWORD=YourPassw0rd ` in front of the command to create it during install.

## Check
- Health check: `https://ingageedutech.com/health` → `{"ok":true}`.
- On the website:
  - send the contact form;
  - sign up and log in on `/courses`;
  - open a course video;
  - make a payment (once CCAvenue keys are set).

## Update later
1. On your PC: in **ingage-frontend** run `npm run package:prod` → `release/ingage-edutech-frontend.zip`; in **ingage-backend** run `npm run package:prod` → `release/ingage-edutech-backend.zip` (QA: `npm run package:qa` in each → `ingage-edutech-qa-…zip`, folder `ingage-edutech-qa`).
2. Upload the one that changed (website / portal changes → frontend; server changes → backend), or both, with FileZilla.
3. On the server, unzip what you uploaded and run the installer; it updates only the parts in the folder:
```bash
cd ~ && unzip -o ingage-edutech-frontend.zip && cd ingage-edutech && bash install.sh   # website only
cd ~ && unzip -o ingage-edutech-backend.zip && cd ingage-edutech && bash install.sh    # backend only
```
The installer also refreshes the part you did not upload, from the copy already on the server (harmless). Never delete `~/ingage-edutech/backend`: the running backend and its `.env` live there.
Your server's `backend/.env` is kept, and so is the HTTPS setup.

## Change settings (keys)
```bash
nano ~/ingage-edutech/backend/.env
pm2 restart ingage
```

Still empty, fill in when you have them:

| Setting | What for |
|---|---|
| `CCAVENUE_MERCHANT_ID`, `CCAVENUE_ACCESS_CODE`, `CCAVENUE_WORKING_KEY` | Online payments. In CCAvenue, register the redirect/cancel URL `https://ingageedutech.com/api/payments/ccavenue/response`. Set `CCAVENUE_ENV=live` after a test payment. |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_S3_BUCKET` | Course videos. The IAM user needs `s3:GetObject`, `s3:ListBucket` and, for Admin uploads, `s3:PutObject` on the bucket. Then S3 → **Block all public access**. Optional `MEDIA_UPLOAD_MAX_MB` (default 4096). |
| `SMTP_URL`, `FORM_NOTIFY_EMAIL` | Password-reset emails and alerts for new website enquiries |

## Admin video uploads (Amazon S3)
Admin → Courses → Edit → **⬆ Upload video** sends the file to the bucket by course and module, e.g.
`PCB Design/Module 03/videos/20261214-101500-intro.mp4` (documents under `…/documents/`, course materials under
`<course>/materials/`). Every upload is a record in MongoDB `courseFileUploads`; learners only get short-lived links.

The browser sends the file straight to S3 when the bucket allows it. Add this in S3 → bucket → **Permissions → CORS**
(otherwise the file goes through the server, which is slower):
```json
[{ "AllowedOrigins": ["https://ingageedutech.com", "https://www.ingageedutech.com"],
   "AllowedMethods": ["PUT"], "AllowedHeaders": ["Content-Type"], "MaxAgeSeconds": 3000 }]
```
`bash install.sh` adds the nginx part for large uploads through the server to an existing config (backup: `…/ingage.bak-media`).

## Under maintenance screen

- **Server down** (backend stopped, crashed or restarting): website and learning portal show a full "We are under
  maintenance" screen (public/maintenance.js). It checks /health every 20 s and reloads the page by itself when the
  server is back. Nothing to do on the server.
- **Planned maintenance** (show it on purpose, e.g. while updating): needs the nginx config of this folder
  (location @maintenance). Then in PuTTY:
  - on:  `touch ~/ingage/ingage-frontend/maintenance.on`
  - off: `rm ~/ingage/ingage-frontend/maintenance.on`
  No nginx reload needed. Open pages go back to the site by themselves within 20 s after it is off.

## Lessons from Amazon S3 (automatic)

Upload lesson files to the course's S3 folder (the folder its lessons already use, else a folder named like the course),
then in **Admin → Courses → Edit → 🔄 Lessons from S3**:

- the list shows every file no lesson uses yet, and the module it goes to. Nothing changes until you click **Add**.
- module from the file or folder name: `Module_02_…`, `Module-02_Session-1_…`, `M02-L01-P01_…`, `Mod 4 - T3`, `Module 02/…`.
  A module that does not exist yet is added at the end ("Module 7"). Files without a module number go to the module
  **More videos & slides**. Videos become video lessons; .pptx / .pdf / .docx / .xlsx become slide/document lessons.
- existing modules, lessons, titles, order and tests never change. Rename or move the new lessons in the editor afterwards.
- tick **Add new files automatically** and the server adds new files of that course every 10 minutes
  (`S3_SYNC_MINUTES` in `backend/.env` changes the interval). Learners' progress is worked out again after each add.
- course 1 (IT Network System Administrator) already builds its lessons from its folder and is left alone.
- the editor reloads after an add. Do not keep an old editor tab open and save it: it would not have the new lessons.

Videos and slides open straight from AWS: enrolled learners and staff get signed S3 links (valid `MEDIA_LINK_HOURS`,
default 6 hours), so the bucket stays private and `PUBLIC_API_URL` is not involved.

## Course photos (Amazon S3)

Course photos are kept in the bucket folder `course-image/`, so the bucket stays private:

- **Admin → Courses → Edit → Cover image**: the photo is resized and uploaded to `course-image/<course number>.jpg`
  (a new upload replaces the old one) and shows at once.
- **Or in the AWS console**: upload a .jpg / .png / .webp named after the course title or number, for example
  `course-image/Game Development.jpg` or `course-image/20.jpg`. It shows within a minute.
- If two files fit one course, the newest wins. A photo in S3 wins over an older photo stored in MongoDB.
- To remove a photo, delete its file from `course-image/`.
- Learners get the photo through `https://ingageedutech.com/api/course-image/<course number>`, which sends them on to a
  short-lived signed S3 link. The IAM user needs `s3:ListBucket` (already needed for videos) and `s3:GetObject`.
- The bucket CORS must allow PUT from the site (same as video uploads). Otherwise the photo is sent through the server.
- `PUBLIC_API_URL` in `backend/.env` must be `https://ingageedutech.com`. If it is `http://localhost:8787`, photo links
  point at the visitor's own computer and every photo fails.

## CCAvenue payments
- The production zip and `install.sh` set `CCAVENUE_ENV=live` in `backend/.env` (backup: `backend/.env.bak-ccav`); QA stays on `test`.
  Live keys on CCAvenue's test site give "10002 Merchant Authentication failed".
- UPI / Card / Net banking open CCAvenue straight on that option, in a popup on the same page. The popup needs CCAvenue to
  turn on **iframe integration** for your merchant account (ask CCAvenue support). Until then set `CCAVENUE_POPUP=off` in
  `backend/.env` and `pm2 restart ingage`: learners then go to CCAvenue's full page. The popup also has an "Open full page" link.

## Course 1 (IT Network System Administrator) modules
An Admin save on 11 Dec 2026 left course 1 with 1 module. To put back its 9 modules (slides, videos and MCQ test each;
the admin's 3 IP addressing videos stay in module 1; learners keep progress and scores), on the server:
```bash
cd ~/ingage-edutech/backend && npm run restore-course1            # shows the change, writes nothing
cd ~/ingage-edutech/backend && npm run restore-course1 -- --apply # saves it
```

## Useful commands
| Command | Does |
|---|---|
| `pm2 status` / `pm2 logs ingage` | Is the backend running / its log |
| `pm2 restart ingage` | Restart after changing `.env` |
| `cd ~/ingage-edutech/backend && npm run setup` | Check settings + database, add missing courses and website content (**needed once after updating to the version with website content in MongoDB**) |
| `cd ~/ingage-edutech/backend && npm run make-admin -- someone@x.com mentor` | Give someone Admin (or mentor) access |
| `sudo nginx -t && sudo systemctl reload nginx` | Reload the web server |
| `sudo certbot renew --dry-run` | Check HTTPS auto-renewal |
