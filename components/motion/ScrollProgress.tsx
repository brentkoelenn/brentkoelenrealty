"use client";

import { CSSProperties, ReactNode, useEffect, useRef } from "react";

// Exposes how far a section has scrolled as the CSS variable --p (0 to 1), so
// styling can be tied to scroll. "through" runs while the section is pinned;
// "enter" runs as it rises from the bottom of the screen to the middle.
export default function ScrollProgress({
  children,
  mode = "through",
  className,
  style,
}: {
  children: ReactNode;
  mode?: "through" | "enter";
  className?: string;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let queued = 0;
    const update = () => {
      queued = 0;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const p =
        mode === "through"
          ? -rect.top / Math.max(1, rect.height - vh)
          : (vh * 0.92 - rect.top) / Math.max(1, vh * 0.5 + rect.height * 0.35);
      el.style.setProperty("--p", Math.max(0, Math.min(1, p)).toFixed(4));
    };
    const queue = () => {
      if (!queued) queued = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(queued);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, [mode]);

  return <div ref={ref} className={className} style={style}>{children}</div>;
}
