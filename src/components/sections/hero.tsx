"use client";

import dynamic from "next/dynamic";
import { useRef } from "react";
import { useHeroCanvas } from "@/hooks/use-hero-canvas";
import { t, type Locale } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { HeroCanvasMount } from "@/components/three/hero-canvas-mount";

// three.js is ~0.9 MB: imported only for browsers that pass the tier check, so reduced
// motion, touch devices, phone viewports, and software-GL clients never download it.
const HeroCanvas = dynamic(
  () => import("@/components/three/hero-object").then((m) => m.HeroCanvas),
  { ssr: false },
);

// Hero shows the name, the tagline, and the two CTAs. The opening statement and the
// first-person introduction are still draft (roadmap 2.3), so they are absent rather than
// invented (PRD 5.1, PRD 26 note 1). Supplying verified copy is a content-only commit.
//
// The homepage shell is a pure server component. The only client island is the canvas mount,
// which observes its own box and only renders when the tier check passes. Hydration stays cheap
// on devices that never see WebGL.
//
// This is the editorial hero: one viewport, name as the LCP element, canvas as atmosphere.
// There is no entrance animation on the name (it is painted in the server HTML with no delay)
// so that LCP stays on the text. The canvas mount is the only client boundary.
//
// The canvas mount observes its own wrapper box; when the hero scrolls out of view the
// canvas loop pauses, so the main thread stays free on a long page (PRD 14.1).
export function HeroSection({ locale }: { locale: Locale }) {
  const copy = t(locale);

  return (
    <section
      id="home"
      className="relative flex min-h-[100svh] scroll-mt-24 flex-col justify-center overflow-hidden px-6 pt-28 pb-16 sm:px-12 sm:pt-32 sm:pb-24"
    >
      {/* The gradient is the base layer, so the hero has depth before, during, and without
          WebGL. */}
      <StaticHeroBackdrop />
      <HeroCanvasMount />

      <div className="relative z-10 mx-auto w-full max-w-5xl text-center">
        <h1 className="font-display text-[clamp(2.5rem,9vw,7.5rem)] leading-[0.95] font-bold tracking-tight text-balance">
          {copy.name}
        </h1>

        {/* Transform-only motion: the text is painted immediately, the offset settles after. */}
        <div className="motion-rise" style={{ animationDelay: "120ms" }}>
          <p className="mt-5 font-display text-[clamp(1.125rem,2.6vw,2rem)] leading-tight text-accent sm:mt-7">
            {copy.tagline}
          </p>
        </div>

        <div className="motion-rise mt-8 flex flex-wrap items-center justify-center gap-3 sm:mt-12" style={{ animationDelay: "240ms" }}>
          <Button href="#projects" variant="primary">
            {copy.cta.explorePortfolio}
          </Button>
          <Button href="#contact" variant="secondary">
            {copy.cta.contact}
          </Button>
        </div>
      </div>
    </section>
  );
}

// Gradient fallback from the PRD 3.2 palette: the hero keeps its depth with reduced motion,
// without WebGL, with a software renderer, on a touch device, or after a lost context.
function StaticHeroBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 -z-10 bg-gradient-to-b from-[#1a2028] via-[#12161c] to-[#0b0d10]"
    />
  );
}
