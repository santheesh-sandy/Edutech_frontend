// Signed in already: opening the website goes straight to the person's own portal, chosen by their role on the server
// (staff → Admin, learner → student dashboard). The server is asked first, so an ended login never opens a dashboard.
import { API_URL } from "../api/apiEndpoints";
import { savedLogin, signedIn } from "./portalStart";

const WAIT_MS = 4000; // a slow server never holds the home page back longer than this

const STAFF_NAMES = { mentor: "Mentor", coordinator: "Coordinator", industry: "Industry Connect" };
const ONE_PAGE = { coordinator: 1, industry: 2 }; // logins that open one Admin page only (the portal's STF)

const keep = (key, value) => {
  try {
    if (value) localStorage.setItem(key, JSON.stringify(value));
    else localStorage.removeItem(key);
  } catch {
    /* storage blocked */
  }
};

async function ask(method, path, signal) {
  const res = await fetch(API_URL + path, { method, credentials: "include", signal, headers: { Accept: "application/json" } });
  return { ended: res.status === 401, data: res.ok ? await res.json() : null };
}

async function check() {
  const login = savedLogin();
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), WAIT_MS);
  try {
    let user = null;
    if (login.expires_at * 1000 > Date.now() + 30000) {
      const now = await ask("GET", "/auth/v1/user", stop.signal);
      if (!now.ended && !now.data) return "";
      user = now.data;
    }
    if (!user) {
      // the short login token ran out: the server renews it when the login itself is still good
      const renewed = await ask("POST", "/auth/v1/refresh-session", stop.signal);
      if (renewed.ended) {
        keep("ingage-auth", null);
        keep("sf_sess", null);
        keep("lms-menu", null); // the header shows "Log in" again
        return "";
      }
      if (!renewed.data) return "";
      user = renewed.data.user;
      keep("ingage-auth", { ...login, expires_in: renewed.data.expiresIn, expires_at: renewed.data.expiresAt });
    }
    const email = String(user.email || "").toLowerCase();
    const role = user.isStaff === true ? "a" : "s";
    const shown = signedIn();
    if (!shown || shown.email !== email || shown.role !== role) {
      const name = role === "a" ? STAFF_NAMES[user.role] || "Admin" : user.details?.fullName || email.split("@")[0];
      keep("sf_sess", { email, name, role, ...(ONE_PAGE[user.role] ? { co: ONE_PAGE[user.role] } : {}) });
    }
    return role === "a" ? "#admin" : "#learn";
  } catch {
    return ""; // no connection: the website opens as usual
  } finally {
    clearTimeout(timer);
  }
}

// "/" opened from outside (typed, bookmark, link on another site, new tab). Moving around inside the website, Back and
// a refresh keep the page the person chose.
export const opensPortal = () => {
  if (typeof window === "undefined" || window.__siteNavigated || window.location.pathname !== "/" || window.location.hash) return false;
  try {
    const nav = performance.getEntriesByType("navigation")[0];
    if (nav && nav.type !== "navigate") return false;
    if (document.referrer && new URL(document.referrer).origin === window.location.origin) return false;
  } catch {
    return false;
  }
  return !!savedLogin();
};

let asked = null;
export const portalForLogin = () => (asked = asked || check()); // asked once per visit
