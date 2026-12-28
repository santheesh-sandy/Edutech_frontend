import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';
import pageStyles from './scripts/page-styles.js';

// Page styles: the CSS of one page never changes another page (scripts/page-styles.js).
// Tailwind only expands files that contain @tailwind directives (src/programs/landing.css);
// Autoprefixer adds vendor prefixes (e.g. -webkit-backdrop-filter for Safari) to all CSS.
export default {
  plugins: [pageStyles(), tailwindcss(), autoprefixer()],
};
