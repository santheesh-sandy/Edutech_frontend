// Frontend AWS package (website + learning portal + Google program pages, nginx settings, install.sh):
//   npm run package:prod  →  release/ingage-edutech-frontend.zip      https://ingageedutech.com
//   npm run package:qa    →  release/ingage-edutech-qa-frontend.zip   https://qa.ingageedutech.com
// The backend has its own project and zip (ingage-backend: npm run package:prod). Both unzip into the same server
// folder (ingage-edutech/); install.sh installs the parts that are there (deploy/aws/README.md).
// No passwords are in this zip: the build stops if a settings file with passwords would be included.
//   SITE_ORIGIN=https://ingageedutech.com (default)   the one address the site and its API are served from
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync, copyFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ENVS = {
  production: { origin: 'https://ingageedutech.com', app: 'ingage', port: 8787, db: 'ingageEdutech', www: 1, webroot: '/var/www/ingage', folder: 'ingage-edutech', ccav: null },
  qa: { origin: 'https://qa.ingageedutech.com', app: 'ingage-qa', port: 8788, db: 'ingageEdutechQa', www: 0, webroot: '/var/www/ingage-qa', folder: 'ingage-edutech-qa', ccav: 'test' },
};
const argEnv = (process.argv.find((a) => a.startsWith('--env=')) || '').slice(6) || process.env.DEPLOY_ENV || 'production';
const E = ENVS[argEnv == 'prod' ? 'production' : argEnv];
if (!E) { console.error('Unknown environment "' + argEnv + '": use --env=qa or --env=production'); process.exit(1); }
const ENV_NAME = E === ENVS.qa ? 'qa' : 'production';
const ORIGIN = (process.env.SITE_ORIGIN || E.origin).replace(/\/+$/, '');
const host = new URL(ORIGIN).host.replace(/^www\./, '');
const release = join(root, 'release'), pkg = join(release, E.folder);
const zipOf = (part) => join(release, E.folder + '-' + part + '.zip');
// copy a folder file by file, retrying briefly (Windows antivirus can lock a just-written file)
function copyFile(src, dst) {
  for (let n = 0; ; n++) {
    try { copyFileSync(src, dst); return; } catch (e) { if (n >= 5) throw e; const t = Date.now() + 300; while (Date.now() < t); }
  }
}
function copyDir(src, dst, skip = () => false) {
  mkdirSync(dst, { recursive: true });
  for (const e of readdirSync(src, { withFileTypes: true })) {
    const a = join(src, e.name), b = join(dst, e.name);
    if (skip(e.name)) continue;
    if (e.isDirectory()) copyDir(a, b, skip); else copyFile(a, b);
  }
}
const run = (cmd, args, env = {}) => execFileSync(cmd, args, { cwd: root, stdio: 'inherit', env: { ...process.env, ...env }, shell: process.platform === 'win32' });

// 1. learning portal + website, built for ORIGIN (public/lms is put back afterwards, so the repo keeps its demo copy)
const lms = join(root, 'public', 'lms', 'index.html'), lmsBackup = readFileSync(lms);
try {
  console.log(`\n1/4 Building the learning portal and website for ${ORIGIN}`);
  run('node', ['portal/scripts/build.mjs'], { INGAGE_API_URL: ORIGIN });
  run('node', ['scripts/sync-lms.mjs']);
  run('npx', ['vite', 'build'], { VITE_API_URL: ORIGIN });
} finally {
  writeFileSync(lms, lmsBackup);
}

// 2. assemble release/ingage-edutech/
console.log('\n2/4 Assembling release/' + E.folder + '/ (' + ENV_NAME + ', frontend)');
rmSync(release, { recursive: true, force: true });
mkdirSync(pkg, { recursive: true });
copyDir(join(root, 'deploy', 'aws'), pkg);
copyDir(join(root, 'dist'), join(pkg, 'website'), (n) => /^(_headers|_redirects|\.htaccess)$/.test(n));
// which environment this package is: install.sh reads it
writeFileSync(join(pkg, 'deploy.env'), ['# written by npm run package:' + (ENV_NAME == 'qa' ? 'qa' : 'prod'), 'ENV_NAME=' + ENV_NAME, 'APP_NAME=' + E.app, 'PORT=' + E.port, 'DOMAIN=' + host, 'WWW=' + E.www, 'WEBROOT=' + E.webroot, ''].join('\n'));

// 3. Linux line endings for every text file (Windows ones break install.sh and .env on the server)
const BIN = /\.(png|jpe?g|webp|avif|gif|ico|mp4|webm|mov|mp3|pdf|xlsx|pptx|docx|zip|woff2?|ttf|otf|eot)$/i;
function walk(d, out = []) {
  for (const e of readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const p = join(d, e.name);
    out.push({ p, dir: e.isDirectory() });
    if (e.isDirectory()) walk(p, out);
  }
  return out;
}
const items = walk(pkg);
for (const it of items) {
  if (it.dir || BIN.test(it.p)) continue;
  const b = readFileSync(it.p);
  if (!b.includes(0) && b.includes(13)) writeFileSync(it.p, b.toString('utf8').replace(/\r\n/g, '\n'));
}

// 4. two zips with Linux permissions (folders 755, files 644, *.sh 755), paths under ingage-edutech/
console.log('\n3/4 Zipping');
const STORE = /\.(mp4|m4v|webm|mov|mp3|jpe?g|png|webp|avif|gif|zip|gz|br|woff2?|pdf|xlsx)$/i;
// files at the top of the folder (install.sh, deploy.env, README.md) go in both zips; the other part's folder does not
const top = (rel, it) => !rel.includes('/') && !it.dir && rel !== 'ecosystem.config.cjs';
const PARTS = {
  frontend: (rel, it) => top(rel, it) || rel === 'website' || rel.startsWith('website/') || rel === 'nginx' || rel.startsWith('nginx/'),
};
function writeZip(zipFile, list) {
  const locals = [], centrals = [];
  let off = 0, files = 0;
  for (const it of [{ p: pkg, dir: true }, ...list]) {
    let name = E.folder + '/' + relative(pkg, it.p).split('\\').join('/');
    if (it.dir) name = name.replace(/\/?$/, '/');
    const nameB = Buffer.from(name, 'utf8'), t = new Date(statSync(it.p).mtimeMs);
    const time = (t.getHours() << 11) | (t.getMinutes() << 5) | (t.getSeconds() >> 1);
    const date = ((Math.max(1980, t.getFullYear()) - 1980) << 9) | ((t.getMonth() + 1) << 5) | t.getDate();
    let data = Buffer.alloc(0), method = 0, crc = 0, size = 0;
    if (!it.dir) {
      const raw = readFileSync(it.p); size = raw.length; crc = zlib.crc32(raw) >>> 0; data = raw; files++;
      if (!STORE.test(name) && raw.length > 64) { const z = zlib.deflateRawSync(raw, { level: 9 }); if (z.length < raw.length) { data = z; method = 8; } }
    }
    const mode = it.dir ? 0o040755 : name.endsWith('.sh') ? 0o100755 : 0o100644;
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0x0800, 6); lh.writeUInt16LE(method, 8);
    lh.writeUInt16LE(time, 10); lh.writeUInt16LE(date, 12); lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(data.length, 18);
    lh.writeUInt32LE(size, 22); lh.writeUInt16LE(nameB.length, 26);
    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE((3 << 8) | 20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0x0800, 8);
    ch.writeUInt16LE(method, 10); ch.writeUInt16LE(time, 12); ch.writeUInt16LE(date, 14); ch.writeUInt32LE(crc, 16);
    ch.writeUInt32LE(data.length, 20); ch.writeUInt32LE(size, 24); ch.writeUInt16LE(nameB.length, 28);
    ch.writeUInt32LE(((mode << 16) | (it.dir ? 0x10 : 0)) >>> 0, 38); ch.writeUInt32LE(off, 42);
    locals.push(lh, nameB, data); centrals.push(ch, nameB);
    off += lh.length + nameB.length + data.length;
  }
  const cd = Buffer.concat(centrals), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(list.length + 1, 8); end.writeUInt16LE(list.length + 1, 10);
  end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(off, 16);
  writeFileSync(zipFile, Buffer.concat([...locals, cd, end]));
  return files;
}
console.log(`\n4/4 Done (${ENV_NAME}) for ${ORIGIN}:`);
for (const [part, has] of Object.entries(PARTS)) {
  const list = items.filter((it) => has(relative(pkg, it.p).split('\\').join('/'), it));
  const n = writeZip(zipOf(part), list);
  console.log(`  release/${E.folder}-${part}.zip  (${(statSync(zipOf(part)).size / 1048576).toFixed(1)} MB, ${n} files)`);
}
// nothing secret may be in the frontend zip
const front = items.filter((it) => !it.dir && PARTS.frontend(relative(pkg, it.p).split('\\').join('/'), it));
const leak = front.find((it) => /(^|[\\/])\.env/.test(relative(pkg, it.p)) || /MONGODB_URI=|JWT_SECRET=|CCAVENUE_WORKING_KEY=|AWS_SECRET_ACCESS_KEY=/.test(readFileSync(it.p, 'latin1')));
if (leak) { console.error('!! The frontend zip would contain settings with passwords: ' + relative(pkg, leak.p)); process.exit(1); }
console.log('No passwords in this zip. The backend zip comes from the ingage-backend project.');
console.log('Next: deploy/aws/README.md');
