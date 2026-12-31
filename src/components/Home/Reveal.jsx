// A block that rises into place the first time it is on screen (Home.css .hm-reveal)
import { useEffect, useRef } from "react";
import { onceOnScreen } from "./onScreen";

export default function Reveal({ as: Tag = "div", className = "", ...rest }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    return onceOnScreen(el, () => el.classList.add("hm-in"));
  }, []);
  return <Tag ref={ref} className={`hm-reveal ${className}`} {...rest} />;
}
