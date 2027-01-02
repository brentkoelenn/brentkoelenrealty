"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { createFrames } from "@/lib/frames";

// The site's backdrop: a slow glide over open pasture at dusk that moves as the
// page is scrolled. The pictures are in /public/pasture.

const LAST = 128;
const W = 1920;
const H = 1080;
const HORIZON = 0.41;

export default function PastureScene() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const wake = useRef<() => void>(undefined);
  const path = usePathname();
  const isHome = path === "/";

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d", { alpha: false });
    if (!el || !ctx) return;

    const still =
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      Boolean((navigator as { connection?: { saveData?: boolean } }).connection?.saveData);
    const frames = createFrames({
      pack: "/pasture/glide",
      url: (i) => `/pasture/${String(i / 2).padStart(3, "0")}.webp`,
      last: LAST,
      step: 2,
      keep: 12,
      blend: true,
    });
    let started = false;
    let frame = 0;
    let last = 0;
    let shown = 0;
    let dirty = true;

    // How far along the glide this page is, 0 to 1. On the home page the
    // farmhouse comes first and covers this scene until its last screen.
    const place = () => {
      const view = window.innerHeight;
      const house = Number(document.documentElement.dataset.fieldsFrom ?? 0);
      const start = Math.max(0, house - view);
      const room = document.documentElement.scrollHeight - view - start;
      return {
        near: window.scrollY > start - view * 2,
        goal: still ? 0 : Math.min(1, Math.max(0, (window.scrollY - start) / Math.max(1800, room))),
      };
    };
    const draw = (resting: boolean) => {
      const f = shown * LAST;
      // Fill the screen, easing in towards the horizon to add to the glide.
      const scale = Math.max(el.width / W, el.height / H) * (1.02 + shown * 0.16);
      const x = (el.width - W * scale) / 2;
      const y = (el.height - H * scale) * HORIZON;
      frames.draw(resting ? Math.round(f) : f, (img, alpha) => {
        ctx.globalAlpha = alpha;
        ctx.drawImage(img, x, y, W * scale, H * scale);
      });
    };
    const request = () => {
      if (!frame && !document.hidden) frame = requestAnimationFrame(tick);
    };
    const tick = (t: number) => {
      frame = 0;
      const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016);
      last = t;
      const { goal } = place();
      shown += (goal - shown) * (1 - Math.exp(-dt * 9));
      const resting = Math.abs(goal - shown) < 0.0004;
      if (resting) shown = goal;
      dirty = false;
      draw(resting);
      if (!resting || dirty) request();
      else last = 0;
    };
    const look = () => {
      const { near, goal } = place();
      if (!near) return;
      if (started) return request();
      started = true;
      shown = goal;
      frames
        .start(() => {
          dirty = true;
          el.dataset.ready = "true";
          request();
        }, still)
        .catch((err) => console.error("Pasture pictures failed to load:", err));
    };
    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      el.width = Math.round(el.clientWidth * ratio);
      el.height = Math.round(el.clientHeight * ratio);
      if (started) request();
    };

    wake.current = look;
    resize();
    window.addEventListener("scroll", look, { passive: true });
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", look);
    return () => {
      wake.current = undefined;
      cancelAnimationFrame(frame);
      frames.dispose();
      window.removeEventListener("scroll", look);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", look);
    };
  }, []);

  // A moment after each page opens, once the farmhouse has measured itself.
  useEffect(() => {
    const timer = setTimeout(() => wake.current?.(), 250);
    return () => clearTimeout(timer);
  }, [path]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-lvh bg-[linear-gradient(to_bottom,#10131f,#2a2530_40%,#0c130b_44%,#060607)]"
    >
      <canvas ref={canvas} className="h-full w-full opacity-0 transition-opacity duration-1000 data-[ready=true]:opacity-100" />
      {/* Keeps the writing readable; darker where there are forms and listings. */}
      <div className={clsx("absolute inset-0 bg-void transition-opacity duration-700", isHome ? "opacity-[0.3]" : "opacity-[0.58]")} />
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgb(6_6_7/0.35),transparent_35%,transparent_60%,rgb(6_6_7/0.5))]" />
    </div>
  );
}
