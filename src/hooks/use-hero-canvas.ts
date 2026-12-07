"use client";

import {
  useEffect,
  useState,
  useSyncExternalStore,
  type RefObject,
} from "react";
import { heroTier, readDeviceSignals, type HeroTier } from "@/lib/render-tier";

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

export type HeroCanvasState = {
  loop: boolean;
  onError: () => void;
};

// Decides whether the hero may mount a canvas at all, so the three.js chunk is only ever
// requested by a browser that passes the tier check. Returns null on reduced motion, touch
// devices, phone viewports, software renderers, and after a lost context: the gradient
// backdrop underneath is already painted in the SSR HTML.
export function useHeroCanvas(section: RefObject<HTMLElement | null>): HeroCanvasState | null {
  const tier = useHeroTier();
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
  }, [section]);

  if (tier === "none" || failed) return null;

  return {
    loop: tier === "animated" && inView,
    onError: () => setFailed(true),
  };
}
