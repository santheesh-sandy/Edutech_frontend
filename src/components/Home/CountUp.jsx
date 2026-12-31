// A number such as "5,00,000+" that counts up from 0 the first time it is on screen
import { useEffect, useRef, useState } from "react";
import { onceOnScreen, wantsLessMotion } from "./onScreen";

const TIME = 1800; // ms

export default function CountUp({ value }) {
  const ref = useRef(null);
  const target = Number(value.replace(/\D/g, ""));
  const [part, setPart] = useState(() => (wantsLessMotion() ? 1 : 0));

  useEffect(() => {
    if (wantsLessMotion()) return undefined;
    let frame = 0;
    const stop = onceOnScreen(ref.current, () => {
      const start = performance.now();
      const step = (now) => {
        const x = Math.min(1, Math.max(0, (now - start) / TIME));
        setPart(1 - (1 - x) ** 4);
        if (x < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    }, "0px");
    return () => {
      stop();
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <b ref={ref}>
      <span className="hm-sr">{value}</span>
      <span aria-hidden="true">{part === 1 ? value : `${Math.round(target * part).toLocaleString("en-IN")}+`}</span>
    </b>
  );
}
