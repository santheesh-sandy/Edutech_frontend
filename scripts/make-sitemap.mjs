// public/sitemap.xml: the pages search engines should list. The course pages come from the live site's course list, so run
//   npm run sitemap
// after adding, hiding or removing a course in Admin, then build. Server not reachable: the file stays as it is.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = 'https://ingageedutech.com';
const FILE = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'sitemap.xml');
const PROGRAMS = '/google-certified-career-programs/';
// [path, priority, how often it changes]; payment, login and admin pages stay out
const PAGES = [
  ['/', '1.0', 'weekly'], ['/courses', '0.9', 'weekly'], ['/mirp', '0.9', 'weekly'], [PROGRAMS, '0.9', 'weekly'],
  ...['cloud-computing-foundations', 'cloud-engineering', 'cyber-security', 'data-analytics', 'generative-ai'].map((p) => [PROGRAMS + p + '/', '0.8']),
  ['/google-courses', '0.8'], ['/center-of-excellence', '0.7'], ['/hackathons', '0.7'], ['/webinar', '0.7'], ['/careers', '0.6'], ['/student-ambassador', '0.6'], ['/faculty-ambassador', '0.6'], ['/apply', '0.6'], ['/about-us', '0.6'], ['/contact-us', '0.6'],
  ['/privacy-policy', '0.3'], ['/terms-and-conditions', '0.3'], ['/cancellation-and-refund-policy', '0.3'], ['/shipping-and-delivery-policy', '0.3'],
];

const res = await fetch(SITE + '/api/website/courses', { signal: AbortSignal.timeout(20000) }).catch((e) => ({ ok: false, status: e.message }));
if (!res.ok) { console.error(`Course list not available (${res.status}): sitemap.xml not changed.`); process.exit(1); }
const courses = ((await res.json()).data || []).map((c) => c.path).filter((p) => /^\/courses\/[a-z0-9/-]+$/.test(p));
if (!courses.length) { console.error('The course list is empty: sitemap.xml not changed.'); process.exit(1); }

const row = ([path, priority, freq]) => `  <url><loc>${SITE}${path}</loc>${freq ? `<changefreq>${freq}</changefreq>` : ''}<priority>${priority}</priority></url>`;
const xml = ['<?xml version="1.0" encoding="UTF-8"?>',
  '<!-- Public pages of ingageedutech.com for search engines. Made by scripts/make-sitemap.mjs (npm run sitemap): do not edit by hand. -->',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...[...PAGES, ...[...new Set(courses)].map((p) => [p, '0.8'])].map(row), '</urlset>', ''].join('\n');
if (readFileSync(FILE, 'utf8').replace(/\r/g, '') === xml) console.log('sitemap.xml is up to date.');
else { writeFileSync(FILE, xml); console.log(`sitemap.xml: ${PAGES.length + courses.length} pages (${courses.length} courses).`); }
