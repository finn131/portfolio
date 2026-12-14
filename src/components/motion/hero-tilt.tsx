"use client";

import { useEffect } from "react";

// Tilt and the hero glow follow are the only pieces of the hero that need the client: both read
// the pointer and write CSS custom properties. Everything else in the hero (the name, tagline,
// CTAs, gradient, glow markup) is static, so it stays a server component and never enters the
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
        // The glow drifts a few pixels toward the pointer. Kept in a separate variable pair from
        // the tilt because the glow's transform is already owned by its breathing keyframes;
        // CSS `translate` is a distinct property, so the two never fight over `transform`.
        root.style.setProperty("--glow-x", `${x * 18}px`);
        root.style.setProperty("--glow-y", `${y * 12}px`);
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
