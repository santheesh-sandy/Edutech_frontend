// Browser tab title, and "noindex" for pages search engines should skip
export function setPageMeta(title, noindex = false) {
  document.title = title;
  let robots = document.querySelector('meta[name="robots"]');
  if (!noindex) {
    robots?.remove();
    return;
  }
  if (!robots) {
    robots = document.createElement("meta");
    robots.name = "robots";
    document.head.appendChild(robots);
  }
  robots.content = "noindex";
}
