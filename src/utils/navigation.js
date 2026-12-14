// Normalise a URL path for route matching: lower-case, no query/hash, no trailing slash.
export function normalizePath(path) {
  const base = String(path || "/").split(/[?#]/)[0].toLowerCase().replace(/\/+$/, "");
  if (base === "" || base === "/index.html") return "/";
  return base;
}

// Scroll to an element once it exists. Pages are loaded on demand, so the target
// may appear a few frames after navigation; give up quietly after `timeout` ms.
export function scrollToId(id, { behavior = "smooth", timeout = 2000 } = {}) {
  if (!id) return;
  const start = performance.now();
  const attempt = () => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior });
    } else if (performance.now() - start < timeout) {
      requestAnimationFrame(attempt);
    }
  };
  requestAnimationFrame(attempt);
}
