import { useEffect, useRef, useState } from "react";
import { PORTAL_HASH, forgetOldPage, plainStart, searchTerm, startHash, startPage } from "../../utils/portalStart";
import "./LearningPortal.css";

// The InGage learning portal (same app as skillingwithingage.com): landing, courses, course details, student log in /
// sign up, My Learning, Admin, internships & jobs and the AI chatbot. It lives in public/lms/ (`npm run sync-lms`)
// and keeps its own data and server sync, so changes made in its Admin reach every learner.
// Which portal page opens first: src/utils/portalStart.js

// Log in / Log out pressed in the header on another page: run it once the portal is ready.
// "login" (/login, "Sign up" buttons) never logs anyone out: a signed-in person goes to the dashboard of their role.
function applyPendingAuth(el) {
  let pending = "";
  try {
    pending = sessionStorage.getItem("lms-auth-pending") || "";
    sessionStorage.removeItem("lms-auth-pending");
  } catch {
    /* storage blocked */
  }
  if (!pending || !el) return;
  let tries = 0;
  const run = () => {
    try {
      const win = el.contentWindow;
      const b = win.document.getElementById("hb");
      if (pending === "login" && win.US && typeof win.nav === "function") return win.nav(win.US.role === "a" ? "admin" : "learn");
      if (b && b.textContent.trim()) return b.click();
    } catch {
      /* not ready */
    }
    if (++tries < 40) setTimeout(run, 150);
  };
  run();
}

// a course picked in the header's COURSES menu on another page: open it once the portal is ready
function applyPendingShow(el) {
  let id = "";
  try {
    id = sessionStorage.getItem("lms-show") || "";
    sessionStorage.removeItem("lms-show");
  } catch {
    /* storage blocked */
  }
  if (!id || !el) return;
  let tries = 0;
  const run = () => {
    try {
      const win = el.contentWindow;
      if (typeof win.show === "function" && win.cf && win.cf(+id)) {
        win.show(+id);
        return;
      }
    } catch {
      /* not ready */
    }
    if (++tries < 40) setTimeout(run, 150);
  };
  run();
}

// "Sign Up to Continue" on a course page: open the sign-up, then Registration & payment for that course
function applyPendingRegister(el) {
  let title = null;
  try {
    title = sessionStorage.getItem("lms-regn");
    sessionStorage.removeItem("lms-regn");
  } catch {
    /* storage blocked */
  }
  if (title === null || !el) return;
  let tries = 0;
  const run = () => {
    try {
      const win = el.contentWindow;
      if (typeof win.hubSignupFor === "function" && typeof win.nav === "function") {
        win.hubSignupFor(title);
        return;
      }
    } catch {
      /* not ready */
    }
    if (++tries < 40) setTimeout(run, 150);
  };
  run();
}

// Nothing asked for on load (plain /courses): a signed-in learner goes straight to their dashboard (staff: Admin)
// instead of the public landing page with a "Log out" button, which looked like they had to log in a second time.
// startHash() does that when this browser knows the user; this is for a session the server restores a moment later.
function applySignedInHome(el) {
  let tries = 0;
  const run = () => {
    try {
      const win = el.contentWindow;
      const h = win.location.hash;
      if (h && h !== "#landing") return; // the learner already moved on
      const u = win.US;
      if (u && u.email && typeof win.nav === "function") {
        win.nav(u.role === "a" || u.role === "m" ? "admin" : "learn");
        return;
      }
    } catch {
      /* not ready */
    }
    if (++tries < 20) setTimeout(run, 150); // a server session can take a moment to restore
  };
  if (el) run();
}

function applySearch(el) {
  const term = searchTerm();
  if (!term || !el) return;
  try {
    const box = el.contentWindow.document.getElementById("q");
    if (!box) return;
    box.value = term;
    box.dispatchEvent(new Event("input", { bubbles: true }));
  } catch {
    /* portal not ready */
  }
}

// the portal ran its own code and shows something
function portalStarted(el) {
  try {
    const win = el && el.contentWindow;
    if (!win || typeof win.route !== "function") return false;
    return !!win.document.querySelector("section.v.on");
  } catch {
    return true; // not readable: nothing to judge
  }
}

export default function LearningPortal() {
  const frame = useRef(null);
  const [src] = useState(() => {
    forgetOldPage();
    return `/lms/index.html${startHash()}`;
  });
  const [dashboard] = useState(() => /^#(learn|admin)$/.test(startPage()));
  const [plain] = useState(plainStart);
  const [ready, setReady] = useState(false);
  const [broken, setBroken] = useState(false);
  const checkTimer = useRef(0);
  useEffect(() => () => clearTimeout(checkTimer.current), []);

  // one scrollbar: the portal's own; the page around it (it only adds the footer) scrolls without showing a second one
  useEffect(() => {
    document.documentElement.classList.add("one-scroll");
    return () => document.documentElement.classList.remove("one-scroll");
  }, []);

  // never leave the loader up if a message is missed (very old browser, blocked script)
  useEffect(() => {
    const t = setTimeout(() => setReady(true), 8000);
    return () => clearTimeout(t);
  }, []);

  // One header: the portal reports its menu (links, Log in / Log out, current page) and the site header (Navbar.jsx)
  // shows it; header clicks come back here as "lms-cmd" events.
  useEffect(() => {
    const publish = (state) => {
      window.__lmsState = state;
      // the header on other pages shows the same menu (Navbar.jsx)
      if (state) {
        try {
          localStorage.setItem("lms-menu", JSON.stringify({ links: state.links, auth: state.auth }));
        } catch {
          /* storage blocked */
        }
      }
      window.dispatchEvent(new CustomEvent("lms-state", { detail: state }));
    };
    const onMessage = (e) => {
      if (e.origin !== window.location.origin || !e.data) return;
      if (frame.current && e.source !== frame.current.contentWindow) return;
      // the portal's HTML is parsed (embed-early.js): show it now instead of waiting for every image and CDN file
      if (e.data.type === "lms-ready") return setReady(true);
      if (e.data.type !== "lms-state") return;
      setReady(true);
      publish(e.data);
    };
    const onCmd = (e) => {
      const win = frame.current && frame.current.contentWindow;
      const c = e.detail || {};
      if (!win) return;
      try {
        if (c.go) {
          if (win.location.hash === c.go && typeof win.route === "function") win.route();
          else win.location.hash = c.go;
          win.scrollTo(0, 0);
        }
        if (c.show && typeof win.show === "function") {
          win.show(+c.show);
          win.scrollTo(0, 0);
        }
        if (c.auth) {
          const b = win.document.getElementById("hb");
          if (b) b.click();
        }
      } catch {
        /* portal not ready yet */
      }
    };
    window.addEventListener("message", onMessage);
    window.addEventListener("lms-cmd", onCmd);
    return () => {
      window.removeEventListener("message", onMessage);
      window.removeEventListener("lms-cmd", onCmd);
      publish(null);
    };
  }, []);

  // back / forward between portal pages
  useEffect(() => {
    const onPop = () => {
      const h = window.location.hash;
      const win = frame.current && frame.current.contentWindow;
      if (win && PORTAL_HASH.test(h) && win.location.hash !== h) win.location.hash = h;
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  return (
    <section
      className={`learning-portal ${ready ? "is-ready" : ""}`}
      id="learning-portal"
      aria-label="InGage courses and learning portal"
      aria-busy={!ready}
    >
      {broken && (
        <div className="learning-portal__loading learning-portal__broken" role="alert">
          <p>The learning portal did not open. Please reload the page.</p>
          <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
            Reload
          </button>
        </div>
      )}
      {!ready && (
        <div className="learning-portal__loading" role="status">
          <span className="learning-portal__spinner" aria-hidden="true" />
          {dashboard ? "Opening your dashboard…" : "Loading courses…"}
        </div>
      )}
      <iframe
        ref={frame}
        className="learning-portal__frame"
        src={src}
        title="InGage courses, student login and learning dashboard"
        allow="fullscreen; autoplay"
        allowFullScreen
        onLoad={() => {
          setReady(true);
          // a portal page that did not start (file half-copied during an update, script blocked): say so instead of
          // leaving an empty screen
          clearTimeout(checkTimer.current);
          checkTimer.current = setTimeout(() => setBroken(!portalStarted(frame.current)), 6000);
          applySearch(frame.current);
          applyPendingAuth(frame.current);
          applyPendingShow(frame.current);
          applyPendingRegister(frame.current);
          if (plain) applySignedInHome(frame.current);
        }}
      />
    </section>
  );
}
