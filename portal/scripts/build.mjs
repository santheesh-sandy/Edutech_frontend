// Builds dist/index.html: one self-contained file (local .js and .css inlined) to upload to any web host.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pub = (f) => join(root, 'public', f);
let out = await readFile(pub('index.html'), 'utf8');

// Every build uses the InGage backend: INGAGE_API_URL, or by default the same address the page is served from
// (nginx on the server, the Vite dev proxy locally). Accounts, progress and content are saved in MongoDB, never only in
// the browser. DEMO=1 builds the old browser-only demo (no backend).
// With a backend, course content (lessons, S3 video links, capstones) comes from MongoDB through the API:
// the built-in course files are left out of the page and their names declared empty. Demo builds keep them.
// KEEP_COURSE_FILES=1 keeps them in a backend build too (then they show until the server's copy arrives).
const DEMO = process.env.DEMO === '1';
const backendUrl = DEMO ? '' : String(process.env.INGAGE_API_URL || 'same-origin').replace(/\/+$/, '');
let stripped = 0;
if (backendUrl && process.env.KEEP_COURSE_FILES !== '1') {
  const names = new Set();
  out = await (async () => {
    let html = out, first = true;
    for (const m of [...html.matchAll(/<script src="((?:[\w]+-course|upcoming-courses)\.js)"><\/script>\n?/g)]) {
      for (const g of (await readFile(pub(m[1]), 'utf8')).matchAll(/\bw\.([A-Z][A-Z0-9]*_(?:CUR|IMG))\s*=/g)) names.add(g[1]);
      html = html.replace(m[0], () => (first ? '<!--course-content-->' : ''));
      first = false; stripped++;
    }
    const decl = [...names].filter((n) => n !== 'UPC_IMG');
    return html.replace('<!--course-content-->', () => '<script>/* course content comes from the InGage backend (course-sync.js) */\nwindow.CAPS=window.CAPS||{};var UPC_IMG={};' + (decl.length ? 'var ' + decl.join(',') + ';' : '') + '\n</script>\n');
  })();
}
const scripts = [...out.matchAll(/<script src="([\w.-]+\.js)"><\/script>/g)];
const styles = [...out.matchAll(/<link rel="stylesheet" href="([\w.-]+\.css)">/g)];
if (!scripts.some((m) => m[1] == 'chat-live.js')) throw new Error('chat-live.js tag not found in public/index.html');
for (const [tag, file] of scripts) {
  const js = (await readFile(pub(file), 'utf8')).replace(/<\/script/gi, '<\\/script');
  out = out.replace(tag, () => '<script>\n' + js + '\n</script>');
}
for (const [tag, file] of styles) {
  const css = (await readFile(pub(file), 'utf8')).replace(/<\/style/gi, '<\\/style');
  out = out.replace(tag, () => '<style>\n' + css + '\n</style>');
}
// Inline local images (img/...) as data URIs so dist/index.html stays a single file.
const IMG_TYPES = { webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', svg: 'image/svg+xml' };
// <img src="img/..."> and quoted script strings such as CFG.upi.qr:'img/pay-qr.jpg'
if (backendUrl && process.env.KEEP_COURSE_FILES !== '1') out = out.replace(/(\bs3: )'https:\/\/[^']*amazonaws\.com\/[^']*'/, "$1''");
const imgs = [...new Set([...out.matchAll(/(?:src="|')(img\/[\w.-]+\.(webp|png|jpe?g|svg))["']/g)].map((m) => m[1]))];
for (const file of imgs) {
  const type = IMG_TYPES[file.split('.').pop()];
  const data = 'data:' + type + ';base64,' + (await readFile(pub(file))).toString('base64');
  out = out.split('src="' + file + '"').join('src="' + data + '"').split("'" + file + "'").join("'" + data + "'");
}
// the InGage backend (ingage-backend project, Node.js + MongoDB): INGAGE_API_URL=https://api.your-site node scripts/build.mjs
if (backendUrl == 'same-origin') out = out.replace("var CFG={api:{url:''", () => 'var CFG={api:{url:location.origin');
else if (backendUrl) out = out.replace("var CFG={api:{url:''", () => 'var CFG={api:{url:' + JSON.stringify(backendUrl));
else console.warn('DEMO=1: the built site runs in demo mode (accounts and progress stay in each browser).');
if (backendUrl && !out.includes('var CFG={api:{url:location.origin') && !out.includes('var CFG={api:{url:"')) throw new Error('CFG api url not set');
const api = process.env.CHAT_API; // optional: bake the backend URL in, e.g. CHAT_API=https://api.your-site/api/chat
if (api) out = out.replace("var CHAT_API='';", () => 'var CHAT_API=' + JSON.stringify(api) + ';');
// Hosts such as GoDaddy cPanel inject their own <script> before the first "</body>" they find. Text like '</body></html>'
// inside our print/certificate code would be that first match and the injected tag would break the script (the page then
// shows raw code). Inside inline scripts write those closing tags as "<\/body>", the same string to JavaScript.
let tagsEscaped = 0;
out = out.replace(/(<script\b[^>]*>)([\s\S]*?)(<\/script>)/gi, (m, open, js, close) =>
  open + js.replace(/<\/(body|html|head)\b/gi, (t, n) => (tagsEscaped++, '<\\/' + n)) + close);
const firstBody = out.search(/<\/body>/i);
if (firstBody !== out.lastIndexOf('</body>')) throw new Error('more than one </body> left in dist/index.html');
await mkdir(join(root, 'dist'), { recursive: true });
await writeFile(join(root, 'dist/index.html'), out);
console.log(`built dist/index.html (inlined ${scripts.length} scripts, ${stripped ? stripped + ' course files left to the backend, ' : ''} ${tagsEscaped} closing tags escaped, ${styles.length} styles, ${imgs.length} images)` + (api ? ' with CHAT_API=' + api : '') + (backendUrl ? ' · backend ' + backendUrl : ' · DEMO'));
