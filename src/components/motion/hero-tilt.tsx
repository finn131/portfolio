"use client";

import { useEffect } from "react";

// Tilt and the hero glow follow are the only pieces of the hero that need the client: both read
// the pointer and write CSS custom properties. Everything else in the hero (the name, tagline,
// CTAs, gradient, glow markup) is static, so it stays a server component and never enters the
// hydration tree. This island renders nothing.
//
// Why this listens on the hero section instead of using a CSS :hover rule:
// the previous version applied the tilt only while the pointer was over the text block, so
// crossing the edge of the name toggled the entire transform on and off and the name swung back
// to flat. The boundary was a visible snap. Here the pointer position inside the hero drives the
// tilt continuously, so crossing the edge of the text changes nothing at all, and leaving the
// hero eases the tilt back to neutral instead of cutting it.
//
// Values are damped in this loop rather than with a CSS transition: a transition restarted on
// every pointer frame fights the damping instead of smoothing it, which reads as lag plus jitter.
export function HeroTilt() {
  useEffect(() => {
    if (
      !window.matchMedia(
        "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
      ).matches
    ) {
      return;
    }

    const section = document.getElementById("home");
    if (!section) return;
    const root = document.documentElement;

    const clamp = (v: number) => Math.max(-1, Math.min(1, v));

    // target vs current, both normalised to -1..1
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let frame = 0;
    let lastTime = 0;

    // Time constant of the follow, in seconds. Damping is applied as exponential decay against
    // real elapsed time, NOT as a fixed per-frame factor. A per-frame factor makes the feel
    // depend on the refresh rate: identical code eased in ~0.4 s at 144 Hz and took over a second
    // at 30 Hz, and under a throttled/background tab it barely moved at all. This constant makes
    // the follow look the same on every display.
    const FOLLOW_TAU = 0.09;

    const write = () => {
      // 1.6deg, not 2deg: the transform is always applied now, so the resting cost of a wrong
      // value would be permanent rather than only while hovered. A slightly smaller angle keeps
      // the type comfortably readable at the extremes.
      root.style.setProperty("--tilt-x", `${currentY * 1.6}deg`);
      root.style.setProperty("--tilt-y", `${currentX * -1.6}deg`);
      // The glow drifts a few pixels toward the pointer. Kept in a separate variable pair from
      // the tilt because the glow's transform is already owned by its breathing keyframes;
      // CSS `translate` is a distinct property, so the two never fight over `transform`.
      root.style.setProperty("--glow-x", `${currentX * 18}px`);
      root.style.setProperty("--glow-y", `${currentY * 12}px`);
    };

    const tick = (now: number) => {
      frame = 0;
      // First frame of a burst: no elapsed time yet, so do not divide by zero or snap.
      const dt = lastTime ? Math.min(0.1, (now - lastTime) / 1000) : 1 / 60;
      lastTime = now;

      const k = 1 - Math.exp(-dt / FOLLOW_TAU);
      currentX += (targetX - currentX) * k;
      currentY += (targetY - currentY) * k;

      // Snap the last fraction and stop the loop: an idle rAF on a hero that is not moving is
      // pure battery cost, and the residual difference is far below one device pixel.
      const settled = Math.abs(targetX - currentX) < 0.0005 && Math.abs(targetY - currentY) < 0.0005;
      if (settled) {
        currentX = targetX;
        currentY = targetY;
      }

      write();
      if (!settled) frame = requestAnimationFrame(tick);
      else lastTime = 0;
    };

    const start = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      // Normalised against the hero box, not the viewport: the tilt should describe where the
      // pointer sits relative to the composition, so it stays meaningful on any screen height.
      const r = section.getBoundingClientRect();
      targetX = clamp(((e.clientX - r.left) / r.width) * 2 - 1);
      targetY = clamp(((e.clientY - r.top) / r.height) * 2 - 1);
      start();
    };

    // Pointer left the hero: ease back to neutral rather than leaving the name stuck at whatever
    // angle it was last driven to.
    const onLeave = () => {
      targetX = 0;
      targetY = 0;
      start();
    };

    section.addEventListener("pointermove", onMove, { passive: true });
    section.addEventListener("pointerleave", onLeave, { passive: true });
    return () => {
      section.removeEventListener("pointermove", onMove);
      section.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(frame);
    };
  }, []);

  return null;
}
