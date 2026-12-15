"use client";

import { useEffect, useRef } from "react";
import { ProjectCover } from "@/components/projects/project-cover";
import type { ProjectSlug } from "@/content/projects";

// Cursor-following project preview.
//
// Hovering a project row raises a large version of that project's cover in a fixed panel that
// trails the pointer. It is the Immersive Garden move: the index stays editorial and typographic,
// and the artwork arrives as a gesture rather than as a column of thumbnails.
//
// Why it is built this way:
// - The panel renders all four covers and CSS shows the active one. Rendering them inline is
//   cheap (they are small SVGs, no network requests) and it keeps the markup deterministic: the
//   server HTML and the first client render are identical, and hover only flips one data
//   attribute on the panel. No innerHTML, no per-hover React render.
// - Position is written straight to CSS custom properties from a single rAF loop with damping,
//   the same pattern as the cursor accent and the hero tilt. No React state per pointer move, so
//   the pointer never re-renders the list.
// - Hover is tracked from the list's own event delegation (pointerover/pointerout) using
//   data-project-slug on each row. The rows themselves stay server-rendered.
// - Gated to a fine pointer with hover and no reduced-motion preference. Touch and reduced-motion
//   visitors keep the inline cover that every row already renders; this is an addition, not a
//   replacement for it.
export function ProjectPreview({
  projects,
}: {
  projects: Array<{ slug: ProjectSlug; name: string }>;
}) {
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (
      !window.matchMedia(
        "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
      ).matches
    ) {
      return;
    }

    const el = panel.current;
    const list = document.querySelector<HTMLElement>("[data-project-list]");
    if (!el || !list) return;

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let frameId = 0;
    let lastTime = 0;
    let visible = false;
    let activeSlug: string | null = null;
    // Left edge the panel must not cross: the right edge of the row's text column. Measured once
    // per hover (in show), not per pointer move - a getBoundingClientRect on every move would be
    // the one layout read in this loop.
    let textEdge = 0;

    // Same damping constant as the cursor accent: the panel trails the pointer instead of
    // pinning to it, which is what makes it feel attached rather than glued.
    const FOLLOW_TAU = 0.075;

    const write = () => {
      el.style.setProperty("--preview-x", `${currentX}px`);
      el.style.setProperty("--preview-y", `${currentY}px`);
    };

    const tick = (now: number) => {
      frameId = 0;
      const dt = lastTime ? Math.min(0.1, (now - lastTime) / 1000) : 1 / 60;
      lastTime = now;
      const k = 1 - Math.exp(-dt / FOLLOW_TAU);
      currentX += (targetX - currentX) * k;
      currentY += (targetY - currentY) * k;
      write();

      const settled = Math.abs(targetX - currentX) < 0.5 && Math.abs(targetY - currentY) < 0.5;
      if (settled) {
        currentX = targetX;
        currentY = targetY;
        lastTime = 0;
        write();
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    const schedule = () => {
      if (!frameId) frameId = requestAnimationFrame(tick);
    };

    const show = (slug: string) => {
      if (activeSlug === slug) return;
      activeSlug = slug;
      el.dataset.active = slug;
      // Measure the text column once per hover so the panel can follow the pointer horizontally
      // without ever covering the title or description.
      const row = list.querySelector<HTMLElement>(`[data-project-slug="${slug}"]`);
      const textCol = row?.querySelector<HTMLElement>(".min-w-0");
      textEdge = textCol ? textCol.getBoundingClientRect().right : window.innerWidth * 0.5;
      if (!visible) {
        visible = true;
        el.dataset.visible = "true";
        // Start at the pointer so it does not fly in from the corner.
        currentX = targetX;
        currentY = targetY;
        write();
      }
      schedule();
    };

    const hide = () => {
      if (!visible) return;
      visible = false;
      activeSlug = null;
      delete el.dataset.visible;
      delete el.dataset.active;
    };

    const onPointerMove = (e: PointerEvent) => {
      // The panel follows the pointer on both axes, but its left edge never crosses the row's
      // text column (measured in show()) - a panel that drifts over the title is unreadable at
      // the exact moment the visitor is reading it. Clamped to the viewport on the right too.
      const margin = 24;
      const w = 416;
      const h = 260;
      const minX = Math.min(window.innerWidth - w - margin, textEdge + margin);
      targetX = Math.min(window.innerWidth - w - margin, Math.max(minX, e.clientX + margin));
      targetY = Math.min(window.innerHeight - h - margin, Math.max(margin, e.clientY - h / 2));
      schedule();
    };

    const onOver = (e: PointerEvent) => {
      const row = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-project-slug]");
      if (!row) return;
      const slug = row.dataset.projectSlug;
      if (slug) show(slug);
    };

    const onOut = (e: PointerEvent) => {
      const row = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-project-slug]");
      if (!row) return;
      const next = e.relatedTarget as HTMLElement | null;
      if (next && row.contains(next)) return;
      hide();
    };

    list.addEventListener("pointermove", onPointerMove, { passive: true });
    list.addEventListener("pointerover", onOver, { passive: true });
    list.addEventListener("pointerout", onOut, { passive: true });
    list.addEventListener("pointerleave", hide, { passive: true });
    return () => {
      list.removeEventListener("pointermove", onPointerMove);
      list.removeEventListener("pointerover", onOver);
      list.removeEventListener("pointerout", onOut);
      list.removeEventListener("pointerleave", hide);
      cancelAnimationFrame(frameId);
    };
  }, []);

  return (
    <div ref={panel} aria-hidden="true" className="project-preview">
      <div className="project-preview__frame">
        {projects.map((project) => (
          <div key={project.slug} data-preview-slug={project.slug} className="project-preview__art">
            {/* idPrefix keeps the gradient ids unique: the same slug also renders inline in its
                row, and two identical ids on one page is an axe duplicate-id violation. */}
            <ProjectCover
              slug={project.slug}
              idPrefix="preview"
              className="h-auto w-full"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
