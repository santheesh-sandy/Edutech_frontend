import { Suspense, useEffect, useRef, useState } from "react";
import ErrorBoundary from "./ErrorBoundary";

// Mount API-backed sections shortly before they enter the viewport. `waitClass`: styles of the empty place before that.
export default function WhenVisible({ children, id, waitClass }) {
  const marker = useRef(null);
  const [visible, setVisible] = useState(() => typeof IntersectionObserver === "undefined");

  useEffect(() => {
    if (visible) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        observer.disconnect();
        setVisible(true);
      }
    }, { rootMargin: "300px 0px" });
    observer.observe(marker.current);
    return () => observer.disconnect();
  }, [visible]);

  const placeholder = <div id={id} ref={marker} className={waitClass} style={waitClass ? undefined : { minHeight: 320 }} aria-hidden="true" />;
  if (!visible) return placeholder;
  return (
    <ErrorBoundary>
      <Suspense fallback={placeholder}>{children}</Suspense>
    </ErrorBoundary>
  );
}
