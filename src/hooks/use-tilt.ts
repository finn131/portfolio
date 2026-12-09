"use client";

import { useEffect } from "react";

// Pointer tilt: writes the CSS custom properties straight onto document.documentElement instead
// of React state, so a mousemove never re-renders the hero. One rAF-throttled handler, gated to
// desktop pointers with motion allowed. The hero keeps its --tilt-x/--tilt-y contract.
// ponytail: no `enabled` flag returned - nothing consumes it today. Add it back with the first
// component that needs to know whether tilt is live.
export function useTilt() {
  useEffect(() => {
    if (
      !window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches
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
}
