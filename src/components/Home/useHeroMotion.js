// First screen of the home page: the green shape, the line from the student's finger to the heading, and the skill
// cards that circle around the student (they wait under the mouse) and the shape that follows the mouse a little. Stops while the first screen is out of view; people who asked their device
// for less motion see the finished picture.
import { useEffect } from "react";

const LOOP = 10000; // ms for one slow turn of the shape
const TAU = Math.PI * 2;
// where the fingertip is in public/assets/home/student.webp (parts of its width and height)
const FINGER = { x: 0.053, y: 0.338 };

const clamp = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => 1 - (1 - clamp(x)) ** 3;
const pop = (k) => (k <= 0 ? 0.01 : k >= 1 ? 1 : 1 + 2.1 * (k - 1) ** 3 + 1.1 * (k - 1) ** 2);

// a soft round shape as an SVG path
function blob(cx, cy, r, phase, wave) {
  const n = 9;
  const p = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU;
    const q = r * (1 + wave * Math.sin(a * 2 + phase) + wave * 0.7 * Math.sin(a * 3 - phase));
    return [cx + q * Math.cos(a) * 1.02, cy + q * Math.sin(a)];
  });
  let d = `M${p[0]}`;
  for (let i = 0; i < n; i++) {
    const [a, b, c, e] = [p[(i + n - 1) % n], p[i], p[(i + 1) % n], p[(i + 2) % n]];
    d += `C${[b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, c[0], c[1]]}`;
  }
  return `${d}Z`;
}

export function useHeroMotion(rootRef) {
  useEffect(() => {
    const root = rootRef.current;
    const one = (name) => root.querySelector(`[data-m="${name}"]`);
    const all = (name) => [...root.querySelectorAll(`[data-m="${name}"]`)];
    const [pic, girl, beam, spark, back, front, shape, halo, last] = [
      "pic", "girl", "beam", "spark", "ring-back", "ring-front", "shape", "halo", "last",
    ].map(one);
    const lines = all("line");
    const texts = all("text");
    const cards = all("card");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let box; // sizes, measured once and after every change of size

    const measure = () => {
      const hero = root.getBoundingClientRect();
      const p = pic.getBoundingClientRect();
      const wide = window.innerWidth > 900;
      const finger = [
        p.left - hero.left + girl.offsetLeft + girl.offsetWidth * FINGER.x - 4,
        p.top - hero.top + p.height - girl.offsetHeight * (1 - FINGER.y) - 4,
      ];
      // the heading may be shifted by its own entry animation: offset positions are not
      let x0 = 0;
      let bottom = last.offsetHeight + (wide ? 9 : 5);
      for (let el = last; el && el !== root; el = el.offsetParent) {
        x0 += el.offsetLeft;
        bottom += el.offsetTop;
      }
      const x1 = x0 + last.offsetWidth;
      const mid = (x0 + x1) / 2;
      beam.setAttribute(
        "d",
        wide
          ? `M${finger}C${[finger[0] - 70, finger[1] - 46, x1 + 95, bottom + 30, x1, bottom]}Q${[mid, bottom - 9, x0, bottom + 4]}`
          : `M${[x1, bottom]}Q${[mid, bottom - 8, x0, bottom + 3]}`
      );
      const length = beam.getTotalLength();
      beam.style.strokeDasharray = length;
      const ring = { cx: p.width / 2, cy: p.height * 0.735, rx: p.width * (wide ? 0.44 : 0.325), ry: p.height * 0.105 };
      const [l, r] = [`${ring.cx - ring.rx} ${ring.cy}`, `${ring.cx + ring.rx} ${ring.cy}`];
      back.setAttribute("d", `M${l}A${ring.rx} ${ring.ry} 0 0 1 ${r}`);
      front.setAttribute("d", `M${r}A${ring.rx} ${ring.ry} 0 0 1 ${l}`);
      box = { wide, finger, length, ring, sizes: cards.map((c) => [c.offsetWidth / 2, c.offsetHeight / 2]) };
    };

    let turn = 0; // clock of the circling cards
    const mouse = { x: 0, y: 0, toX: 0, toY: 0 }; // -1 to 1, from the middle of the first screen

    const draw = (t) => {
      const phase = (t / LOOP) * TAU;
      shape.setAttribute("d", blob(296, 330, 238 * ease(t / 900), phase, 0.055));
      halo.setAttribute("d", blob(300, 322, 278 * ease((t - 150) / 900), 2 - phase, 0.07));
      shape.setAttribute("transform", `translate(${mouse.x * 10} ${mouse.y * 7})`);
      halo.setAttribute("transform", `translate(${mouse.x * 20} ${mouse.y * 12})`);
      const g = ease((t - 350) / 900);
      girl.style.opacity = clamp(g * 2.2);
      girl.style.transform = `translateX(${120 * (1 - g)}px) scale(${1 + 0.008 * Math.sin(phase * 2)})`;
      if (t < 4000) {
        lines.forEach((el, i) => {
          const k = ease((t - 1150 - i * 330) / 600);
          el.style.clipPath = k < 1 ? `inset(-10% ${100 - 104 * k}% -20% 0)` : "none";
          el.style.transform = `translateX(${18 * (1 - k)}px)`;
        });
        texts.forEach((el, i) => {
          const k = ease((t - [900, 2100, 2300, 2500][i]) / 600);
          el.style.opacity = k;
          el.style.transform = k < 1 ? `translateY(${14 * (1 - k)}px)` : "none";
        });
        const b = ease((t - 1900) / 1000);
        beam.style.strokeDashoffset = box.length * (1 - b);
        beam.style.opacity = b > 0 ? 1 : 0;
      }
      const beat = 0.85 + 0.25 * (0.5 + 0.5 * Math.sin(phase * 6));
      spark.setAttribute("transform", `translate(${box.finger}) scale(${(box.wide ? 1 : 0.65) * pop((t - 1500) / 400) * beat})`);
      spark.style.opacity = t > 1500 ? 1 : 0;
      const on = ease((t - 1300) / 900);
      const { cx, cy, rx, ry } = box.ring;
      back.style.opacity = front.style.opacity = on;
      cards.forEach((el, i) => {
        const a = (i / cards.length) * TAU + ((turn / LOOP) * TAU * 2) / 3 + 0.4;
        const depth = Math.sin(a); // above 0: in front of the student
        const [hw, hh] = box.sizes[i];
        el.style.zIndex = depth > 0 ? 5 : 2;
        el.style.opacity = on * (depth > 0 ? 1 : 1 + 0.2 * depth);
        el.style.transform = `translate(${cx + rx * on * Math.cos(a) - hw}px, ${cy + ry * depth - hh}px) scale(${Math.max(0.01, (0.86 + 0.16 * depth) * on)})`;
      });
    };

    measure();
    let time = calm ? LOOP : 0;
    let frame = 0;
    let before = 0;
    draw(calm ? 3999 : 0);
    const tick = (now) => {
      // at most 50 ms a step: after a pause the picture goes on from where it stopped
      const ms = before ? Math.min(50, now - before) : 0;
      time += ms;
      if (!pic.querySelector("[data-m=card]:hover, [data-m=card]:focus-visible")) turn += ms;
      mouse.x += (mouse.toX - mouse.x) * 0.07;
      mouse.y += (mouse.toY - mouse.y) * 0.07;
      before = now;
      draw(time);
      frame = requestAnimationFrame(tick);
    };
    const play = () => {
      if (calm || frame) return;
      before = 0;
      frame = requestAnimationFrame(tick);
    };
    const pause = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };

    let ready = false;
    let seen = true;
    const start = () => {
      ready = true;
      if (seen) play();
    };
    // begin once the student's picture is there, and after 2 seconds at the latest
    const late = setTimeout(start, 2000);
    girl.decode?.().then(start, start);

    const resize = () => {
      measure();
      if (!frame) draw(calm ? 3999 : time);
      if (time >= 4000) beam.style.strokeDashoffset = 0;
    };
    const sizes = new ResizeObserver(resize);
    sizes.observe(root);
    document.fonts?.ready.then(() => root.isConnected && resize());
    const view = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      if (seen && ready) play();
      else pause();
    });
    view.observe(root);
    const follow = (e) => {
      if (e.pointerType !== "mouse") return;
      const area = root.getBoundingClientRect();
      mouse.toX = ((e.clientX - area.left) / area.width) * 2 - 1;
      mouse.toY = ((e.clientY - area.top) / area.height) * 2 - 1;
    };
    root.addEventListener("pointermove", follow);
    return () => {
      clearTimeout(late);
      ready = false;
      seen = false;
      pause();
      sizes.disconnect();
      view.disconnect();
      root.removeEventListener("pointermove", follow);
    };
  }, [rootRef]);
}
