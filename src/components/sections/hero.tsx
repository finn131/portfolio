"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { heroTier, readDeviceSignals, type HeroTier } from "@/lib/render-tier";
import { t, type Locale } from "@/lib/i18n";

// three.js is ~0.9 MB: imported only for browsers that pass the tier check, so reduced
// motion, touch devices, phone viewports, and software-GL clients never download it.
const HeroCanvas = dynamic(
  () => import("@/components/three/hero-object").then((m) => m.HeroCanvas),
  { ssr: false },
);

// Hero shows the name, the tagline, and the two CTAs. The opening statement and the
// first-person introduction are still draft (roadmap 2.3), so they are absent rather than
// invented (PRD 5.1, PRD 26 note 1). Supplying verified copy is a content-only commit.

// Device tier (PRD 14.1). Signals are read once and cached: they cannot change mid-visit
// except for reduced motion, which is subscribed to below.
let cachedTier: HeroTier | null = null;

function readTier(): HeroTier {
  cachedTier ??= heroTier(readDeviceSignals());
  return cachedTier;
}

function useHeroTier(): HeroTier {
  return useSyncExternalStore(
    (notify) => {
      const query = window.matchMedia("(prefers-reduced-motion: reduce)");
      const onChange = () => {
        cachedTier = null; // preference changed: re-read the device signals
        notify();
      };
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    readTier,
    () => "none",
  );
}

export function HeroSection({ locale }: { locale: Locale }) {
  const copy = t(locale);
  const tier = useHeroTier();
  const section = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(true);
  const [failed, setFailed] = useState(false);

  // The loop pauses when the hero scrolls out of view: an off-screen WebGL loop is pure
  // cost, and it is the main interaction-latency risk on a long page (PRD 14.1).
  useEffect(() => {
    const node = section.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      rootMargin: "100px",
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={section}
      id="home"
      className="relative scroll-mt-24 overflow-hidden px-6 pt-32 pb-20 sm:px-12"
    >
      {/* The gradient is the base layer, so the hero has depth before, during, and
          without WebGL. */}
      <StaticHeroFallback />
      {tier !== "none" && !failed ? (
        <HeroCanvas
          loop={tier === "animated" && inView}
          onError={() => {
            // Context lost after mount: the gradient underneath is already painted.
            setFailed(true);
          }}
        />
      ) : null}

      <div className="relative z-10">
        <h1 className="font-display text-4xl leading-tight tracking-tight sm:text-6xl">
          {copy.name}
        </h1>
        <p className="mt-4 max-w-prose font-display text-xl text-accent sm:text-2xl">
          {copy.tagline}
        </p>
        <div className="mt-10 flex flex-wrap gap-3">
          <a
            href="#projects"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-accent bg-accent px-5 py-2.5 text-sm font-medium text-bg no-underline hover:bg-[#33e2ff]"
          >
            {copy.cta.explorePortfolio}
          </a>
          <a
            href="#contact"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-line px-5 py-2.5 text-sm font-medium text-text no-underline hover:border-silver hover:bg-surface"
          >
            {copy.cta.contact}
          </a>
        </div>
      </div>
    </section>
  );
}

// Gradient fallback from the PRD 3.2 palette: the hero keeps its depth with reduced motion,
// without WebGL, with a software renderer, on a touch device, or after a lost context.
function StaticHeroFallback() {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 -z-10 bg-gradient-to-b from-[#1a2028] via-[#12161c] to-[#0b0d10]"
    />
  );
}
