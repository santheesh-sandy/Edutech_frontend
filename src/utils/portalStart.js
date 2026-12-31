// Which page of the learning portal (public/lms) opens first on /courses, and whether that page is a dashboard.
// LearningPortal.jsx opens the portal there; Navbar.jsx hides the website's header from the very first moment when it is
// a dashboard, so a refresh never shows the Courses page before the dashboard.

// Portal pages in the address bar (/courses#learn, /courses#course …) open that page directly.
export const PORTAL_HASH = /^#(landing|course|courses|learn|admin|portal|register|college-registration|set-password|internships?)$/;

// Website paths that open a portal page directly
const PATH_HASH = { "/college-registration": "#college-registration", "/fee-payment": "#register", "/set-password": "#set-password", "/admin": "#admin", "/internships": "#internship", "/internship": "#internship" };

// something picked on another page that the portal has to do first (LearningPortal.jsx, applyPending…)
const PENDING = ["lms-auth-pending", "lms-show", "lms-regn"];

// Site search ("/courses?search=python", from the home page search bar) opens All courses filtered by that text.
export const searchTerm = () => {
  if (typeof window === "undefined") return "";
  return (new URLSearchParams(window.location.search).get("search") || "").trim();
};

// After a refresh the portal opens the page the visitor was on (the portal notes it in "sf_here", page-memory.js).
const refreshed = () => {
  try {
    const nav = performance.getEntriesByType("navigation")[0];
    return (
      !window.__siteNavigated &&
      !!nav &&
      (nav.type === "reload" || nav.type === "back_forward") &&
      new URL(nav.name).pathname === window.location.pathname
    );
  } catch {
    return false;
  }
};
const pageBefore = () => {
  try {
    if (!refreshed()) return "";
    const note = JSON.parse(sessionStorage.getItem("sf_here") || "null");
    return note && note.path === window.location.pathname && PORTAL_HASH.test(note.hash) ? note.hash : "";
  } catch {
    return "";
  }
};
// Opened in any other way (a link, the menu): remove the note, so the portal starts as usual.
export const forgetOldPage = () => {
  try {
    if (!refreshed()) sessionStorage.removeItem("sf_here");
  } catch {
    /* storage blocked */
  }
};

// the signed-in user as the portal keeps it in this browser (null: not signed in)
export const signedIn = () => {
  try {
    const u = JSON.parse(localStorage.getItem("sf_sess") || "null");
    return u && u.email ? u : null;
  } catch {
    return null;
  }
};
// the student dashboard opens on its Ambassador page, also after a login (portal: student-dash.js takeNext)
export const askAmbassadorTab = (kind) => {
  try {
    sessionStorage.setItem("sf_next_tab", JSON.stringify({ t: "amb", kind, at: Date.now() }));
  } catch {
    /* storage blocked */
  }
};
// the login itself (who and until when; the tokens are in cookies only the server reads)
export const savedLogin = () => {
  try {
    const s = JSON.parse(localStorage.getItem("ingage-auth") || "null");
    return s && s.user && s.expires_at ? s : null;
  } catch {
    return null;
  }
};
const isStaff = (u) => u.role === "a" || u.role === "m";

// Nothing asked for (plain /courses)
export const plainStart = () => {
  if (typeof window === "undefined") return false;
  const path = window.location.pathname.replace(/\/+$/, "");
  if (PORTAL_HASH.test(window.location.hash) || pageBefore() || PATH_HASH[path] || searchTerm()) return false;
  try {
    return !PENDING.some((k) => sessionStorage.getItem(k) !== null);
  } catch {
    return true;
  }
};

// #learn and #admin: a signed-in person always gets the dashboard of their own role
const ownDashboard = (h) => {
  const u = /^#(learn|admin)$/.test(h) && signedIn();
  return u ? (isStaff(u) ? "#admin" : "#learn") : h;
};

export const startHash = () => {
  if (typeof window === "undefined") return "";
  return ownDashboard(askedPage());
};
const askedPage = () => {
  const h = window.location.hash;
  if (PORTAL_HASH.test(h)) return h;
  const before = pageBefore();
  if (before) return before;
  const p = PATH_HASH[window.location.pathname.replace(/\/+$/, "")];
  if (p) return p;
  if (searchTerm()) return "#courses";
  // a signed-in learner goes straight to their dashboard (staff: Admin) instead of the public landing page
  const u = plainStart() && signedIn();
  return u ? (isStaff(u) ? "#admin" : "#learn") : "";
};

// The page that will open, for the website header: "#learn" / "#admin" only when that dashboard really opens (a visitor
// gets the login page there), other pages as they are.
export const startPage = () => {
  const h = startHash();
  const u = signedIn();
  if (/^#internships?$/.test(h)) return u && !isStaff(u) ? "#learn" : h; // opens in the student dashboard
  if (h === "#learn") return u ? h : "";
  if (h === "#admin") return u && u.role === "a" ? h : "";
  return h;
};
