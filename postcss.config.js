// Tailwind only expands files that contain @tailwind directives (src/programs/landing.css);
// Autoprefixer adds vendor prefixes (e.g. -webkit-backdrop-filter for Safari) to all CSS.
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
