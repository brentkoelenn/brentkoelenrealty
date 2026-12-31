"use client";

import { ReactNode, useEffect, useRef } from "react";

// Drifts a background slower than the page as it scrolls. The inner layer is
// 15% taller than its frame on each side and the shift is capped at 14%, so
// an edge can never show. Does nothing for visitors who prefer less motion.
export default function Parallax({ children, speed = 0.22 }: { children: ReactNode; speed?: number }) {
  const frame = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = frame.current;
    const inner = layer.current;
    if (!el || !inner || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let queued = 0;
    const update = () => {
      queued = 0;
      const rect = el.getBoundingClientRect();
      if (rect.bottom < -200 || rect.top > window.innerHeight + 200) return;
      const fromCentre = rect.top + rect.height / 2 - window.innerHeight / 2;
      const max = rect.height * 0.14;
      const y = Math.max(-max, Math.min(max, -fromCentre * speed));
      inner.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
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
  }, [speed]);

  return (
    <div ref={frame} className="absolute inset-0 overflow-hidden">
      <div ref={layer} className="absolute inset-x-0 -inset-y-[15%] will-change-transform">
        {children}
      </div>
    </div>
  );
}
