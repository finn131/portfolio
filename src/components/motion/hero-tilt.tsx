"use client";

import { useEffect } from "react";

// Tilt is the only piece of the hero that needs the client: it listens to the pointer and writes
// --tilt-x/--tilt-y on the root element. Everything else in the hero (the name, tagline, CTAs,
// gradient, glow) is static markup, so it stays a server component and never enters the
// hydration tree. This island renders nothing.
export function HeroTilt() {
  useEffect(() => {
    if (
      !window.matchMedia(
        "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
      ).matches
    ) {
      return;
    }

    const root = document.documentElement;
    let frame = 0;
    const onMove = (e: MouseEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const x = (e.clientX / window.innerWidth) * 2 - 1;
        const y = (e.clientY / window.innerHeight) * 2 - 1;
        root.style.setProperty("--tilt-x", `${y * 2}deg`);
        root.style.setProperty("--tilt-y", `${x * -2}deg`);
      });
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    return () => {
      window.removeEventListener("mousemove", onMove);
      cancelAnimationFrame(frame);
    };
  }, []);

  return null;
}
