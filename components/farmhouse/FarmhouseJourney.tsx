"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowDown } from "lucide-react";
import Button from "@/components/ui/Button";
import Container from "@/components/ui/Container";
import LeadForm from "@/components/forms/LeadForm";
import Hero from "@/components/sections/Hero";
import IntroVideo from "@/components/sections/IntroVideo";
import ContactSection from "@/components/sections/ContactSection";
import { siteConfig } from "@/lib/config/site";
import TvVideo from "./TvVideo";
import type { World } from "./world";

// The home page opening: up to an old farmhouse at dusk, in through the front
// doors, over to the TV for Brent's video, then to a notepad on the kitchen
// table, which is the contact form. One pinned section, driven by scroll.
// Visitors who prefer less motion, or whose device can't draw it, get the same
// content as ordinary sections.

const HEIGHT = 1000; // in svh; more makes the walk slower
const TABLE = 0.975;

let supported: boolean | undefined;
function canWalk() {
  if (supported === undefined) {
    const saving = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    supported =
      !saving &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
      Boolean(document.createElement("canvas").getContext("webgl2"));
  }
  return supported;
}
const never = () => () => {};

export default function FarmhouseJourney() {
  const walk = useSyncExternalStore(never, canWalk, () => true);
  if (!walk)
    return (
      <>
        <Hero />
        <IntroVideo />
        <ContactSection />
      </>
    );
  return <Journey />;
}

const show = (el: HTMLElement | null, amount: number) => {
  if (!el) return;
  el.style.opacity = amount.toFixed(3);
  el.style.visibility = amount < 0.01 ? "hidden" : "visible";
};
const ramp = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function Journey() {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const hero = useRef<HTMLDivElement>(null);
  const hint = useRef<HTMLParagraphElement>(null);
  const welcome = useRef<HTMLParagraphElement>(null);
  const tv = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const playing = useRef(false);
  const [nearTv, setNearTv] = useState(false);
  const [atTv, setAtTv] = useState(false);

  useEffect(() => {
    let world: World | undefined;
    let gone = false;
    let frame = 0;
    let last = 0;
    let shown = 0;
    let settled = 0;
    let slow = 0;
    let ratio = Math.min(window.devicePixelRatio || 1, window.innerWidth < 700 ? 1.75 : 1.5);
    let onScreen = true;
    const el = section.current!;
    const box = stage.current!;

    const target = () => {
      const r = el.getBoundingClientRect();
      return Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - box.clientHeight)));
    };

    const overlay = (p: number, rect?: ReturnType<World["render"]>) => {
      const out = 1 - ramp(0.02, 0.09, p);
      show(hero.current, out);
      hero.current!.style.transform = `translateY(${(-(1 - out) * 60).toFixed(1)}px)`;
      hero.current!.inert = out < 0.5;
      show(hint.current, 1 - ramp(0.005, 0.03, p));
      show(welcome.current, ramp(0.2, 0.24, p) * (1 - ramp(0.31, 0.35, p)));
      const locked = p > 0.612 && p < 0.758;
      show(tv.current, ramp(0.6, 0.618, p) * (1 - ramp(0.755, 0.772, p)));
      if (rect) {
        const s = tv.current!.style;
        s.left = `${rect.left}px`;
        s.top = `${rect.top}px`;
        s.width = `${rect.width}px`;
        s.height = `${rect.height}px`;
      }
      tv.current!.inert = !locked;
      setNearTv((was) => was || p > 0.3);
      setAtTv(locked);
      const f = ramp(0.89, 0.955, p);
      show(paper.current, Math.min(1, f * 1.6));
      paper.current!.style.transform = `translate(-50%, ${((1 - f) * 26).toFixed(2)}%) scale(${(0.34 + 0.66 * f).toFixed(4)}) rotate(${((1 - f) * -4).toFixed(2)}deg)`;
      paper.current!.inert = f < 0.9;
    };

    const tick = (t: number) => {
      frame = 0;
      if (!world || !onScreen || document.hidden) {
        last = 0;
        return;
      }
      const gap = last ? (t - last) / 1000 : 0.016;
      last = t;
      const dt = Math.min(0.05, gap);
      const goal = target();
      shown += (goal - shown) * (1 - Math.exp(-dt * 5.5));
      if (Math.abs(goal - shown) < 0.00004) shown = goal;
      settled = shown === goal ? settled + dt : 0;
      // Outside and through the house the scene keeps living. At the TV and at
      // the table nothing in view moves, so drawing stops to save battery.
      const resting = settled > 0.6 && (shown > 0.93 || (playing.current && shown > 0.612 && shown < 0.758));
      if (!resting) {
        overlay(shown, world.render(shown, dt));
        slow = gap > 0.03 && gap < 0.5 ? slow + 1 : Math.max(0, slow - 1);
        if (slow > 45 && ratio > 0.8) {
          ratio *= 0.8;
          slow = 0;
          world.resize(box.clientWidth, box.clientHeight, ratio);
        }
      }
      frame = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    const size = new ResizeObserver(() => {
      settled = 0;
      world?.resize(box.clientWidth, box.clientHeight, ratio);
      document.documentElement.dataset.fieldsFrom = String(el.offsetTop + el.offsetHeight);
      wake();
    });
    size.observe(box);
    const seen = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      wake();
    });
    seen.observe(el);
    document.addEventListener("visibilitychange", wake);
    shown = target();
    overlay(shown);

    import("./world")
      .then(({ createWorld }) => {
        if (gone || !canvas.current) return;
        world = createWorld(canvas.current, window.innerWidth < 700);
        world.resize(box.clientWidth, box.clientHeight, ratio);
        shown = target();
        overlay(shown, world.render(shown, 0.016));
        canvas.current.dataset.ready = "true";
        wake();
      })
      .catch((err) => console.error("Farmhouse scene failed to start:", err));

    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      size.disconnect();
      seen.disconnect();
      document.removeEventListener("visibilitychange", wake);
      delete document.documentElement.dataset.fieldsFrom;
      world?.dispose();
    };
  }, []);

  // When the video ends, walk to the kitchen table by itself.
  const toTable = useCallback(() => {
    const el = section.current;
    if (!el) return;
    const from = window.scrollY;
    const to = el.offsetTop + (el.offsetHeight - window.innerHeight) * TABLE;
    const started = performance.now();
    let cancelled = false;
    const cancel = () => (cancelled = true);
    const events = ["wheel", "touchstart", "keydown"] as const;
    events.forEach((e) => window.addEventListener(e, cancel, { passive: true, once: true }));
    const step = (t: number) => {
      const k = Math.min(1, (t - started) / 5200);
      const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      if (!cancelled) window.scrollTo({ top: from + (to - from) * e, behavior: "instant" });
      if (k < 1 && !cancelled) requestAnimationFrame(step);
      else events.forEach((name) => window.removeEventListener(name, cancel));
    };
    requestAnimationFrame(step);
  }, []);
  const onPlaying = useCallback((now: boolean) => {
    playing.current = now;
  }, []);

  return (
    <section ref={section} className="relative -mt-20" style={{ height: `${HEIGHT}svh` }}>
      <div id="contact" className="absolute" style={{ top: `calc((100% - 100svh) * ${TABLE})` }} />
      <div ref={stage} className="sticky top-0 h-svh overflow-hidden bg-[linear-gradient(to_bottom,#060607_20%,#3a0f0a_58%,#060607_70%)]">
        <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 h-full w-full opacity-0 transition-opacity duration-1000 data-[ready=true]:opacity-100" />

        <div ref={hero} className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-void/90 via-void/50 to-transparent pb-20 pt-20 sm:pb-16">
          <Container>
            <h1 className="font-display text-[clamp(2.2rem,6.6vw,6.6rem)] font-semibold leading-[0.94] text-snow">
              <span className="line-mask"><span className="line-rise">Find your place</span></span>
              <span className="line-mask"><span className="line-rise [animation-delay:120ms]">in Grey Bruce.</span></span>
            </h1>
            <div className="mt-6 flex animate-fade-up flex-col gap-5 [animation-delay:350ms] lg:flex-row lg:items-center lg:justify-between">
              <p className="max-w-md text-lg leading-relaxed text-snow/90">
                Homes, farms and farmland, with a REALTOR® who grew up on a farm.
              </p>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Button href="/home-value" size="lg">What&apos;s My Home Worth?</Button>
                <Button href="/buyers" size="lg" variant="outline">I&apos;m Looking to Buy</Button>
              </div>
            </div>
          </Container>
        </div>
        <p ref={hint} className="absolute inset-x-0 bottom-5 flex items-center justify-center gap-2 text-sm font-medium text-snow/80">
          Scroll to come inside <ArrowDown size={16} className="hint-bob" />
        </p>

        <p ref={welcome} style={{ opacity: 0 }} className="absolute inset-x-0 bottom-[12%] text-center font-display text-4xl font-semibold text-snow [text-shadow:0_2px_24px_#000] sm:text-6xl">
          Come on in.
        </p>

        <div ref={tv} style={{ opacity: 0 }} className="absolute overflow-hidden">
          <h2 className="sr-only">Why work with a REALTOR®?</h2>
          <TvVideo id={siteConfig.introVideoId} load={nearTv} active={atTv} onPlaying={onPlaying} onEnded={toTable} />
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 top-20 flex items-center">
          <div ref={paper} style={{ opacity: 0 }} className="paper pointer-events-auto absolute left-1/2 max-h-[calc(100%-1rem)] w-[min(27rem,calc(100%-1.5rem))] overflow-y-auto px-6 pb-5 pt-9 sm:px-8">
            <h2 className="font-display text-3xl font-semibold leading-none">Let&apos;s talk.</h2>
            <p className="mb-4 mt-2 text-ash">
              Pull up a chair. Leave me a note, or call{" "}
              <a href={siteConfig.contact.phoneHref} className="whitespace-nowrap font-semibold text-snow underline underline-offset-2">{siteConfig.contact.phone}</a>.
            </p>
            <LeadForm compact topic="Home page, after the video" messagePlaceholder="I'm thinking of selling, or looking for a place near..." />
          </div>
        </div>
      </div>
    </section>
  );
}
