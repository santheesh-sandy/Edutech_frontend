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
        google: {
          blue: "#4285F4",
          red: "#EA4335",
          yellow: "#FBBC05",
          green: "#34A853",
        },
        ingage: {
          green: "#10B981",
          darkBlue: "#1E3A8A",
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
