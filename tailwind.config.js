// Tailwind is used only by the Google Certified Career Programs landing page
// (google-certified-career-programs/index.html). The React site does not load it.
const systemSans = [
  "-apple-system",
  "BlinkMacSystemFont",
  '"SF Pro Display"',
  '"SF Pro Text"',
  '"San Francisco"',
  '"Inter Tight"',
  '"Helvetica Neue"',
  "Helvetica",
  "Arial",
  "sans-serif",
];

// the site's theme (src/index.css): blue and indigo are the brand navy, purple / violet / emerald the brand green
const navy = { 50: "#f1f5fb", 100: "#e8eef8", 200: "#cbd8ec", 300: "#b9cbe8", 400: "#7f9fd3", 500: "#2f5fb0", 600: "#15428f", 700: "#0f3370", 800: "#0b3272", 900: "#0f274a", 950: "#0a192f" };
const green = { 50: "#f6fbee", 100: "#f2f9e6", 200: "#dff0c2", 300: "#cfe6a8", 400: "#8cd635", 500: "#76b82a", 600: "#5e9620", 700: "#4a7a10", 800: "#3d6b0e", 900: "#2f520b", 950: "#1c3306" };

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./google-certified-career-programs/index.html", "./src/programs/landing.js"],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Lora"', "Georgia", "Cambria", '"Times New Roman"', "Times", "serif"],
        sans: systemSans,
        display: systemSans,
        title: systemSans,
        script: systemSans,
        sf: systemSans,
      },
      colors: {
        blue: navy,
        indigo: navy,
        sky: navy,
        purple: green,
        violet: green,
        emerald: green,
        google: {
          blue: "#4285F4",
          red: "#EA4335",
          yellow: "#FBBC05",
          green: "#34A853",
        },
        ingage: {
          green: "#76b82a",
          darkBlue: "#15428f",
          navy: "#0F172A",
        },
      },
      boxShadow: {
        soft: "0 10px 30px -5px rgba(0, 0, 0, 0.06), 0 4px 12px -2px rgba(0, 0, 0, 0.04)",
        card: "0 15px 35px -8px rgba(30, 58, 138, 0.1), 0 4px 12px -2px rgba(0, 0, 0, 0.05)",
        "glow-blue": "0 0 25px rgba(66, 133, 244, 0.25)",
      },
    },
  },
  plugins: [],
};
