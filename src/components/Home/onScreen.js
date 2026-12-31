export const wantsLessMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Calls `show` once, when the element comes on screen (`margin`: how far inside it must be). Returns a function that stops waiting.
export function onceOnScreen(el, show, margin = "0px 0px -6% 0px") {
  const watch = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    watch.disconnect();
    show();
  }, { rootMargin: margin });
  watch.observe(el);
  return () => watch.disconnect();
}
