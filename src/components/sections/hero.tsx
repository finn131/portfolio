import { t, type Locale } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { HeroTilt } from "@/components/motion/hero-tilt";
import { HeroCanvasMount } from "@/components/three/hero-canvas-mount";

// Hero shows the name, the tagline, and the two CTAs. The opening statement and the
// first-person introduction are still draft (roadmap 2.3), so they are absent rather than
// invented (PRD 5.1, PRD 26 note 1). Supplying verified copy is a content-only commit.
//
// This is a SERVER component. It used to be "use client" only because of the tilt listener,
// which pulled the name, tagline and CTAs into the hydration tree for no benefit. The pointer
// work now lives in the HeroTilt island, which renders nothing; the canvas mount is its own
// island. Everything a visitor reads is painted by the server with no hydration cost.
//
// This is the editorial hero: one viewport, name as the LCP element, canvas as atmosphere.
// There is no entrance animation on the name (it is painted in the server HTML with no delay)
// so that LCP stays on the text.
export function HeroSection({ locale }: { locale: Locale }) {
  const copy = t(locale);

  return (
    <section
      id="home"
      className="relative flex min-h-[100svh] scroll-mt-24 flex-col justify-center overflow-hidden px-6 pt-28 pb-16 sm:px-12 sm:pt-32 sm:pb-24"
    >
      {/* The gradient is the base layer, so the hero has depth before, during, and without
          WebGL. The glow sits on top of it and under the canvas: a single breathing radial
          wash that gives the object a source in the dark. Decorative only, never a hit target. */}
      <StaticHeroBackdrop />
      <div aria-hidden="true" className="hero-glow -z-10" />
      <HeroTilt />
      <HeroCanvasMount />

      <div className="relative z-10 mx-auto w-full max-w-5xl text-center">
        {/* Tilt lives on the display type alone, not on the block that holds the CTAs. Rotating
            an interactive target under the pointer makes the button drift away from the cursor
            that is trying to click it. The name is decorative display type, so it can move. */}
        <h1
          data-tilt
          data-hero-name
          className="font-display text-[clamp(2.5rem,9vw,7.5rem)] leading-[0.95] font-bold tracking-tight text-balance"
        >
          {copy.name}
        </h1>

        {/* Transform-only motion on the non-LCP elements: the name is painted with no delay. */}
        <div className="motion-rise motion-rise-no-delay">
          <p className="mt-5 font-display text-[clamp(1.125rem,2.6vw,2rem)] leading-tight text-accent sm:mt-7">
            {copy.tagline}
          </p>
        </div>

        <div
          data-hero-cta
          className="motion-rise motion-rise-no-delay mt-8 flex flex-wrap items-center justify-center gap-3 sm:mt-12"
        >
          <Button href="#projects" variant="primary">
            {copy.cta.explorePortfolio}
          </Button>
          <Button href="#contact" variant="secondary">
            {copy.cta.contact}
          </Button>
        </div>
      </div>

      {/* Scroll cue: anchored to the section, not the text block, so it sits on the hero's
          bottom edge instead of hanging off the CTA row. CSS-only pulse, and the pulse is
          removed under prefers-reduced-motion. */}
      <div
        className="scroll-cue absolute bottom-6 left-1/2 h-8 w-px -translate-x-1/2"
        aria-hidden="true"
      >
        <span className="sr-only">Scroll down</span>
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
