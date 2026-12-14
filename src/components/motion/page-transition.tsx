"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

// Page transition.
//
// What this is NOT: a full-screen wipe that hides the page while the next route loads. That
// pattern makes every navigation feel slower than it is, and it is the one thing about the
// reference sites that does not survive contact with a slow connection.
//
// What it is: a thin accent rule that draws across the top of the viewport the moment a client
// navigation commits, then retracts. It costs one compositor layer, never covers content, and
// gives the route change a beginning and an end instead of an instant swap.
//
// Fail-open by construction: it reacts to usePathname(), so it can only run AFTER the route has
// already changed. If it fails to render, the navigation has already succeeded.
//
// Driven through the DOM, not React state. Toggling state here would re-render the whole layout
// subtree on every navigation just to move a 2px line, and a state write inside an effect is
// exactly what the lint rule (rightly) rejects. A data attribute plus an animation restart is the
// same pattern the cursor accent and hero tilt use.
export function PageTransition() {
  const pathname = usePathname();
  const rule = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);

  useEffect(() => {
    const el = rule.current;
    if (!el) return;

    // The first mount is the initial page load, not a transition. Animating there would add
    // motion to LCP for no reason.
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }

    // Reduced motion: no transition at all. Returning early rather than animating a shorter
    // version - the preference means "do not move things", not "move them less".
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // Restart the animation: without removing the attribute and forcing a reflow, re-adding it on
    // a route change that happens within the previous animation would not replay.
    el.removeAttribute("data-travelling");
    // Reading offsetWidth is the documented way to force the style flush that restarts a CSS
    // animation. It is a synchronous layout, so it happens once per navigation - not per frame.
    void el.offsetWidth;
    el.setAttribute("data-travelling", "true");
  }, [pathname]);

  return <div ref={rule} aria-hidden="true" className="page-transition" />;
}
