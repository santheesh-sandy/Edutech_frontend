// Google Certified Career Programs landing page behaviour (vanilla JS, no framework).

// ---------------------------------------------------------------------------
// Hero diagram: SVG connector lines between the central hub and course cards (md+ only)
// ---------------------------------------------------------------------------
const CONNECTIONS = [
  { cardId: "card-cloud", color: "#10b981", side: "left" },
  { cardId: "card-genai", color: "#9333ea", side: "left" },
  { cardId: "card-software", color: "#f59e0b", side: "left" },
  { cardId: "card-data", color: "#16a34a", side: "right" },
  { cardId: "card-cyber", color: "#2563eb", side: "right" },
  { cardId: "card-badge", color: "#6366f1", side: "right" },
];

const SVG_NS = "http://www.w3.org/2000/svg";

function svgEl(tag, attrs) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
}

function drawDiagramConnections() {
  const container = document.getElementById("diagram-canvas-container");
  const svg = document.getElementById("diagram-svg");
  const hub = document.getElementById("hub-node");
  if (!container || !svg || !hub) return;

  svg.replaceChildren();
  // Lines only make sense in the 3-column layout (md breakpoint and up)
  if (window.innerWidth < 768) return;

  const containerRect = container.getBoundingClientRect();
  const hubRect = hub.getBoundingClientRect();
  const hubCenter = {
    x: hubRect.left + hubRect.width / 2 - containerRect.left,
    y: hubRect.top + hubRect.height / 2 - containerRect.top,
  };
  const hubRadius = hubRect.width / 2;

  for (const conn of CONNECTIONS) {
    const card = document.getElementById(conn.cardId);
    if (!card) continue;
    const cardRect = card.getBoundingClientRect();
    const cardX = (conn.side === "left" ? cardRect.right : cardRect.left) - containerRect.left;
    const cardY = cardRect.top + cardRect.height / 2 - containerRect.top;

    const angle = Math.atan2(cardY - hubCenter.y, cardX - hubCenter.x);
    const hubX = hubCenter.x + Math.cos(angle) * hubRadius;
    const hubY = hubCenter.y + Math.sin(angle) * hubRadius;

    const dx = Math.abs(cardX - hubX) * 0.5;
    const cp1X = conn.side === "left" ? hubX - dx : hubX + dx;
    const cp2X = conn.side === "left" ? cardX + dx : cardX - dx;

    svg.append(
      svgEl("path", {
        d: `M ${hubX} ${hubY} C ${cp1X} ${hubY}, ${cp2X} ${cardY}, ${cardX} ${cardY}`,
        fill: "none",
        stroke: conn.color,
        "stroke-width": 2.5,
        "stroke-dasharray": "4,4",
        class: "branch-line-dashed",
        opacity: 0.95,
      }),
      svgEl("circle", { cx: hubX, cy: hubY, r: 4, fill: conn.color, stroke: "#ffffff", "stroke-width": 2 }),
      svgEl("circle", { cx: cardX, cy: cardY, r: 4, fill: conn.color, stroke: "#ffffff", "stroke-width": 2 })
    );
  }
}

let drawFrame = 0;
function scheduleDraw() {
  if (!drawFrame) {
    drawFrame = requestAnimationFrame(() => {
      drawFrame = 0;
      drawDiagramConnections();
    });
  }
}

function initDiagram() {
  scheduleDraw();
  window.addEventListener("load", scheduleDraw);
  window.addEventListener("resize", scheduleDraw, { passive: true });
  window.addEventListener("orientationchange", () => setTimeout(scheduleDraw, 200));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(scheduleDraw);

  // Card and hub sizes change with fonts, images and zoom; redraw whenever they do
  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(scheduleDraw);
    for (const id of ["diagram-canvas-container", "hub-node", ...CONNECTIONS.map((c) => c.cardId)]) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
  }
}

// ---------------------------------------------------------------------------
// Course cards: 3D flip on tap for touch laptops/tablets (hover handles mouse users)
// ---------------------------------------------------------------------------
function initFlipCards() {
  const isTouch = "ontouchstart" in window || navigator.maxTouchPoints > 0;
  document.querySelectorAll(".course-flip-card, #genai-flip-card").forEach((flipCard) => {
    flipCard.querySelector(".flip-badge-trigger")?.addEventListener("click", (e) => {
      if (window.innerWidth <= 768) return;
      e.preventDefault();
      e.stopPropagation();
      flipCard.classList.toggle("is-flipped");
    });

    flipCard.querySelector(".flip-back-trigger")?.addEventListener("click", (e) => {
      if (window.innerWidth <= 768) return;
      e.preventDefault();
      e.stopPropagation();
      flipCard.classList.remove("is-flipped");
    });

    if (isTouch) {
      flipCard.querySelector(".course-flip-card-body, .genai-flip-card-body")?.addEventListener("click", (e) => {
        if (window.innerWidth <= 768) return;
        if (e.target.closest("a, button")) return;
        flipCard.classList.toggle("is-flipped");
      });
    }
  });
}

// ---------------------------------------------------------------------------
// Certification step cards: fade in as they scroll into view
// ---------------------------------------------------------------------------
function initScrollReveal() {
  const items = document.querySelectorAll(".scroll-reveal");
  if (!items.length) return;
  const revealAll = () => items.forEach((el) => el.classList.add("is-revealed"));
  if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    revealAll();
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-revealed");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08, rootMargin: "0px 0px -30px 0px" }
  );
  items.forEach((el) => observer.observe(el));
  // Safety net so content never stays hidden
  setTimeout(revealAll, 1500);
}

// ---------------------------------------------------------------------------
// Back-to-top button: smooth scroll without adding "#" to the URL
// ---------------------------------------------------------------------------
function initBackToTop() {
  document.querySelector("[data-back-to-top]")?.addEventListener("click", (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

function init() {
  initDiagram();
  initFlipCards();
  initScrollReveal();
  initBackToTop();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
