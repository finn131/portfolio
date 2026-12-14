"use client";

import { useEffect, useRef } from "react";

// Custom cursor, as an ACCENT only. The native cursor is never hidden: this draws a soft ring
// that trails the pointer so the page feels hand-made, while the real cursor keeps every
// affordance (text selection, resize handles, native link cursor) exactly as the OS renders it.
// That decision is deliberate - replacing the cursor outright breaks keyboard users, touch, and
// high-contrast modes for a purely cosmetic gain.
//
// Motion is written straight to CSS custom properties on one element, coalesced to a single
// requestAnimationFrame per pointer move. No React state, so the pointer never re-renders the
// tree. Gated to a fine pointer with hover and no reduced-motion preference; on anything else
// the component renders nothing at all and no listener is attached.
export function CursorAccent() {
  const ring = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (
      !window.matchMedia(
        "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
      ).matches
    ) {
      return;
    }

    const el = ring.current;
    if (!el) return;

    let frame = 0;
    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let currentX = targetX;
    let currentY = targetY;
    let visible = false;

    const render = () => {
      frame = 0;
      // Damped follow: the ring trails the pointer instead of pinning to it, which is what makes
      // it read as a soft accent rather than a second cursor competing with the native one.
      currentX += (targetX - currentX) * 0.18;
      currentY += (targetY - currentY) * 0.18;
      el.style.setProperty("--cursor-x", `${currentX}px`);
      el.style.setProperty("--cursor-y", `${currentY}px`);

      const settled = Math.abs(targetX - currentX) < 0.5 && Math.abs(targetY - currentY) < 0.5;
      if (!settled) frame = requestAnimationFrame(render);
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(render);
    };

    const onMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      if (!visible) {
        visible = true;
        el.dataset.visible = "true";
        // Start from the pointer on the first move, so the ring does not fly in from the centre.
        currentX = targetX;
        currentY = targetY;
      }
      schedule();
    };

    const onLeave = () => {
      visible = false;
      delete el.dataset.visible;
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(frame);
    };
  }, []);

  return <div ref={ring} aria-hidden="true" className="cursor-accent" />;
}
