// Copies the ingage EduTech learning portal (the site at skillingwithingage.com) into public/lms/ so the Courses page
// (/courses) can show it. The portal is one self-contained HTML file built from the portal/ folder of this repo:
//   cd portal && npm run build      → portal/dist/index.html
//   npm run sync-lms                → public/lms/index.html (+ embed.css / embed.js wired in)
// Set LMS_SRC to use another path: LMS_SRC=C:/path/to/dist/index.html npm run sync-lms
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

// Closing tags written inside the portal's inline scripts ('</style></head><body>…</html>' in printDoc, '</div>' in
// templates …) are escaped as '<\/' — the same string to JavaScript. Some HTML handlers (host-side optimisers, editors,
// proxies) cut a script at such a tag, and the rest of the code then shows on the page as plain text. A script is only
// changed when it still compiles afterwards.
export function safeScripts(h) {
  return h.replace(/(<script\b[^>]*>)([\s\S]*?)(<\/script>)/gi, (all, open, body, close) => {
    if (/\bsrc\s*=/i.test(open) || /type\s*=\s*["']?(application\/(ld\+)?json|text\/template)/i.test(open) || body.indexOf('</') < 0) return all;
    const fixed = body.replace(/<\//g, '<\\/');
    try { new vm.Script(fixed); } catch { return all; }
    return open + fixed + close;
  });
}

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
// portal/ in this repo; the older side-by-side folder layout (../../ingage_EduTech) still works
const inRepo = join(root, 'portal/dist/index.html'), sideBySide = join(root, '../../ingage_EduTech/dist/index.html');
const src = resolve(process.env.LMS_SRC || (existsSync(inRepo) || !existsSync(sideBySide) ? inRepo : sideBySide));
let html = readFileSync(src, 'utf8');
if (!/<\/head>/i.test(html) || !/<\/body>/i.test(html)) throw new Error('Not a full HTML page: ' + src);

// Embed layer (kept in this project): embed-early.js runs before the portal's scripts, embed.css / embed.js / flow.js after
// them (flow.js: student payment status + admin dashboard groups).
const VER = Date.now().toString(36);
html = html
  .replace(/<head>/i, () => `<head>\n<script src="embed-early.js?v=${VER}"></script>`)
  .replace(/<\/head>/i, () => `<link rel="stylesheet" href="embed.css?v=${VER}">\n</head>`)
  .replace(/<\/body>(?![\s\S]*<\/body>)/i, () => `<script src="embed.js?v=${VER}"></script>\n<script src="flow.js?v=${VER}"></script>\n<script src="course-cloud.js?v=${VER}"></script>\n<script src="site-live.js?v=${VER}"></script>\n<script src="course-page.js?v=${VER}"></script>\n</body>`)
  .replace(/<title>[^<]*<\/title>/i, '<title>Courses – InGage EduTech</title>')
  // the pop-up library from the CDN no longer blocks the first paint of this large page (every use checks window.Swal)
  .replace(/<script src="(https:\/\/cdn\.jsdelivr\.net\/npm\/sweetalert2[^"]*)"><\/script>/i, '<script defer src="$1"></script>');

// Course videos from the content sheets (content.js): loaded just before the portal's main script, and applied to its
// course list right after it is built, before saved admin edits (sf_cx) are merged in.
html = addContent(html, VER);
function addContent(h, ver) {
  if (/src="content\.js/.test(h)) return h;
  const at = h.indexOf('var C=[');
  const hook = "(function(){try{var x=JSON.parse(localStorage.getItem('sf_cx')";
  if (at < 0 || h.indexOf(hook) < 0) { console.warn('content.js not wired in: the portal page changed (var C / sf_cx not found)'); return h; }
  const tag = h.lastIndexOf('<script', at);
  h = h.slice(0, tag) + `<script src="content.js?v=${ver}"></script>\n` + h.slice(tag);
  return h.replace(hook, () => 'if(window.lmsContent)window.lmsContent(C);\n' + hook);
}

// Small fixes to the portal's own code (each one is skipped with a warning when the portal no longer has that code)
export const PATCHES = [
  // chatbot: with a course picked, the "Compare" and "Internships & placement" topics have no course answer; they
  // threw ("…[k] is not a function") and the bot stayed on "typing…". They now get the general answer.
  ["if(sc){r={fit:aiFitC,roles:aiRoles,ind:aiRoles,fee:aiFee,cur:aiCurr,sk:aiSkills,cert:aiCert,enr:aiEnr}[k](sc)}",
    "var scf=sc&&{fit:aiFitC,roles:aiRoles,ind:aiRoles,fee:aiFee,cur:aiCurr,sk:aiSkills,cert:aiCert,enr:aiEnr}[k];if(scf){r=scf(sc)}"],
];
for (const [from, to] of PATCHES) {
  if (html.includes(from)) html = html.replace(from, () => to);
  else if (!html.includes(to)) console.warn('portal patch not applied (code changed): ' + from.slice(0, 60) + '…');
}

html = safeScripts(html);

const out = join(root, 'public/lms/index.html');
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, html);
console.log('learning portal copied: ' + src + ' → public/lms/index.html (' + Math.round(html.length / 1024) + ' KB)');
