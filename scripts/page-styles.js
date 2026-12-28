// Keeps the styles of each page on that page. The site fetches the other pages ahead of time and their CSS stays loaded,
// so a class name used by two pages (.section-title, .hero-stat-label …) changed the look of an open page.
// :where() adds no weight: the order of the rules inside a page stays exactly as written.
const PAGES = [
  [/\/src\/(components\/About\/|pages\/AboutUs\.css)/, '.about-page-root'],
  [/\/src\/(components\/apply\/|pages\/Apply\.css)/, '.apply-page-root'],
  [/\/src\/(components\/Careers\/|pages\/CareersPage\.css)/, '.careers-page-root'],
  [/\/src\/pages\/CenterOfExcellence\.css/, '.coe-page-root'],
  [/\/src\/pages\/ContactUs\.css/, '.contact-page-root'],
  [/\/src\/pages\/Hackathons\.css/, '.hackathons-page-root'],
  [/\/src\/pages\/WebinarPage\.css/, '.webinar-page-root'],
  [/\/src\/components\/CourseHeroLanding\.css/, '.course-hero-landing-section'],
  // both kinds of course page share one look
  [/\/src\/pages\/(CourseDetailPage|ProjectBasedCourseDetailPage)\.css/, '.course-landing-page'],
];

export const pageRoot = (file) => (PAGES.find(([re]) => re.test(String(file).replace(/\\/g, '/'))) || [])[1];

/** ".a .b::before" → ".a .b:where(.root, .root *)::before"; the page itself (html, body, :root) is left as written */
export function onPage(selector, root) {
  if (/(^|[\s>+~])(html|body|:root)[^\s>+~]*$/.test(selector)) return selector;
  const end = selector.search(/::[\w-]+(\([^)]*\))?(:[\w-]+)*$|:(before|after)$/);
  const at = end < 0 ? selector.length : end;
  return `${selector.slice(0, at)}:where(${root}, ${root} *)${selector.slice(at)}`;
}

export default function pageStyles() {
  return {
    postcssPlugin: 'page-styles',
    Once(css) {
      const root = pageRoot(css.source?.input?.file);
      if (!root) return;
      css.walkRules((rule) => {
        if (/keyframes$/i.test(rule.parent?.name || '') || rule.parent?.type === 'rule') return;
        rule.selectors = rule.selectors.map((s) => onPage(s, root));
      });
    },
  };
}
pageStyles.postcss = true;
