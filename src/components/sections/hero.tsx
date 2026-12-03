"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { heroIntroduction } from "@/content/home";
import { read } from "@/types/content";
import { t, type Locale } from "@/lib/i18n";
import dynamic from "next/dynamic";
import { HeroCanvas } from "@/components/three/hero-object";

// Hero shows the name, the tagline, and the two CTAs. The opening statement and the
// first-person introduction are still draft (roadmap 2.3), so they are absent rather than
// invented (PRD 5.1, PRD 26 note 1). Supplying verified copy is a content-only commit:
// nothing in this component has to change. The 3D object is added on D4.
export function HeroSection({ locale }: { locale: Locale }) {
  const copy = t(locale);
  const introduction = read(heroIntroduction);
  const [webgl, setWebgl] = useState(true);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    try {
      const canvas = document.createElement("canvas");
      if (!canvas.getContext("webgl2") && !canvas.getContext("webgl")) {
        setWebgl(false);
      }
    } catch {
      setWebgl(false);
    }
    setReduced(
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
  }, []);

  return (
    <section id="home" className="relative scroll-mt-24 px-6 pt-32 pb-20 sm:px-12 overflow-hidden">
      {webgl && !reduced ? (
        <HeroCanvasFallback />
      ) : (
        <StaticHeroFallback />
      )}

      <div className="relative z-10">
        <h1 className="font-display text-4xl leading-tight tracking-tight sm:text-6xl">
          {t("en").name}
        </h1>
        <p className="mt-4 max-w-prose font-display text-xl text-accent sm:text-2xl">
          Building Secure. Engineering Beyond.
        </p>
        <div className="mt-10 flex flex-wrap gap-3">
          <a
            href="#projects"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-accent bg-accent text-bg px-5 py-2.5 text-sm font-medium hover:bg-[#33e2ff] no-underline"
          >
            Explore portfolio
          </a>
          <a
            href="#contact"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-line text-text px-5 py-2.5 text-sm font-medium hover:border-silver hover:bg-surface no-underline"
          >
            Contact
          </a>
        </div>
      </div>
    </section>
  );
}

function StaticHeroFallback() {
  return (
    <div
      className="absolute inset-0 -z-10 bg-gradient-to-b from-[#1a2028] via-[#12161c] to-[#0b0d10]"
      aria-hidden="true"
    />
  );
}

function HeroCanvasFallback() {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);

  return (
    <>
      {!loaded && !error ? <StaticHeroFallback /> : null}
      <HeroCanvas
        onLoad={() => setLoaded(true)}
        onError={() => setError(true)}
      />
    </>
  );
}
