"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import Container from "@/components/ui/Container";
import Button from "@/components/ui/Button";
import { primaryNavLinks, siteConfig } from "@/lib/config/site";
import clsx from "clsx";

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const [lastPathname, setLastPathname] = useState(pathname);

  // Close the mobile menu on route change (state adjustment during render,
  // per React's recommended pattern, instead of setState inside an effect).
  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    if (open) setOpen(false);
  }

  // On the home page the bar sits clear over the photo until you scroll.
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const clear = pathname === "/" && !scrolled && !open;

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header className={clsx(
        "sticky top-0 z-50 border-b transition-colors duration-300",
        clear ? "border-transparent bg-transparent" : "border-fog bg-white/95 backdrop-blur"
      )}>
      <Container className="flex items-center justify-between h-20">
        <Link href="/" className="flex flex-col leading-none group">
          <span className={clsx("whitespace-nowrap font-display text-2xl font-medium", clear ? "text-white" : "text-ink")}>
            Brent Koelen
          </span>
          <span className={clsx("mt-1 whitespace-nowrap text-xs font-medium", clear ? "text-white/85" : "text-stone")}>
            REALTOR®, eXp Realty
          </span>
        </Link>

        <nav className="hidden lg:flex items-center gap-7">
          {primaryNavLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={clsx(
                "whitespace-nowrap text-sm font-medium transition-brand",
                clear
                  ? "text-white hover:underline underline-offset-8"
                  : pathname === link.href
                    ? "text-brand-red"
                    : "text-charcoal hover:text-brand-red"
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden lg:block">
          <Button href="/home-value" size="sm">
            What&apos;s My Home Worth?
          </Button>
        </div>

        <button
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          className={clsx("lg:hidden p-2", clear ? "text-white" : "text-ink")}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X size={26} /> : <Menu size={26} />}
        </button>
      </Container>

      {open && (
        <div className="lg:hidden border-t border-fog bg-white">
          <Container className="py-6 flex flex-col gap-1">
            {primaryNavLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={clsx(
                  "py-3 text-base font-medium border-b border-fog/70 last:border-none",
                  pathname === link.href ? "text-brand-red" : "text-charcoal"
                )}
              >
                {link.label}
              </Link>
            ))}
            <Button href="/home-value" className="mt-5 w-full">
              What&apos;s My Home Worth?
            </Button>
            <p className="mt-6 text-xs text-mist">
              {siteConfig.agentName}, {siteConfig.agentTitle} · {siteConfig.brokerage}
            </p>
          </Container>
        </div>
      )}
    </header>
  );
}
