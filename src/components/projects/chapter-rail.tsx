"use client";

import { useEffect, useRef } from "react";

export type RailChapter = { id: string; label: string; index: number };

// Chapter rail: a fixed, editorial index of the case-study chapters. It exists to give a long
// read a sense of place - the Immersive Garden move of letting the reader see where they are
// without a scroll-jacking table of contents.
//
// Anchored to the RIGHT gutter on purpose. The left gutter holds the article itself (sections
// start at the page's own px-6/px-12 padding), so a left rail overlapped the prose and the
// attribution card. The right side is empty at every case-study width because the body copy is
// capped by max-w-prose, so the rail can live there without reserving space from the content.
//
// Hydration safety is the reason this is built the way it is. The active chapter is not rendered
// into the server HTML (it depends on scroll position, which the server cannot know), so instead
// of React state driving a class on each item, the island writes aria-current on its own anchors.
// React never renders that attribute, so there is nothing for hydration to disagree with. Same
// reason the previous reveal observer was deleted.
//
// Gated to wide viewports: on a phone the rail would cover the prose it is meant to navigate.
export function ChapterRail({ chapters }: { chapters: RailChapter[] }) {
  const nav = useRef<HTMLElement>(null);
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!window.matchMedia("(min-width: 1024px)").matches) return;
    const navEl = nav.current;
    const barEl = bar.current;
    if (!navEl || !barEl) return;

    const sections = chapters
      .map((c) => document.getElementById(c.id))
      .filter((el): el is HTMLElement => el !== null);
    if (sections.length === 0) return;

    let frame = 0;
    let lastActive = "";

    const anchors = new Map<string, HTMLAnchorElement>();
    navEl.querySelectorAll<HTMLAnchorElement>("a[data-chapter]").forEach((a) => {
      anchors.set(a.dataset.chapter!, a);
    });

    const update = () => {
      frame = 0;

      // Reading progress across the whole article, measured on the sections themselves rather
      // than the document: the header and footer should not count toward "how far through the
      // case study am I".
      //
      // The end point is offset by 0.65 viewport heights. Without it the bar tops out around 0.83
      // forever, because at maximum scroll the last section's bottom sits at the viewport bottom,
      // not at the reading line - the bar could never reach full. Anchoring the finish to "last
      // section bottom has passed the lower reading line" makes 1.0 mean "you have finished the
      // article", which is what a progress hairline is claiming.
      const first = sections[0].getBoundingClientRect();
      const last = sections[sections.length - 1].getBoundingClientRect();
      const viewport = window.innerHeight;
      const start = window.scrollY + first.top;
      const finish = window.scrollY + last.bottom - viewport * 0.65;
      const span = Math.max(1, finish - start);
      const progress = Math.min(
        1,
        Math.max(0, (window.scrollY + viewport * 0.35 - start) / span),
      );
      barEl.style.setProperty("--rail-progress", String(progress));

      // Active chapter: the last section whose top has passed the reading line. One pass over a
      // handful of elements, no layout thrash beyond the rects already read above.
      const line = window.innerHeight * 0.35;
      let active = sections[0].id;
      for (const section of sections) {
        if (section.getBoundingClientRect().top <= line) active = section.id;
      }
      if (active !== lastActive) {
        lastActive = active;
        for (const [id, anchor] of anchors) {
          if (id === active) anchor.setAttribute("aria-current", "true");
          else anchor.removeAttribute("aria-current");
        }
      }
    };

    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [chapters]);

  return (
    <nav
      ref={nav}
      aria-label="Chapters"
      className="chapter-rail fixed top-1/2 right-6 z-40 hidden -translate-y-1/2 lg:block"
    >
      <div ref={bar} className="chapter-rail__track relative">
        <ul className="flex flex-col items-end gap-3">
          {chapters.map((chapter) => (
            <li key={chapter.id}>
              <a
                href={`#${chapter.id}`}
                className="chapter-rail__item group flex flex-row-reverse items-center gap-3 no-underline"
                data-chapter={chapter.id}
              >
                <span className="chapter-rail__tick block h-px w-4 bg-line transition-colors duration-200 motion-reduce:transition-none" />
                <span className="chapter-rail__label text-right font-mono text-[0.625rem] tracking-[0.2em] text-text-muted uppercase transition-colors duration-200 motion-reduce:transition-none">
                  <span aria-hidden="true">{String(chapter.index).padStart(2, "0")}</span>
                  {/* The number is decorative beside the name: announcing "01Overview" as one
                      token is noise. The name carries the link, so that is what a screen reader
                      should read. */}
                  <span className="chapter-rail__name ml-2 normal-case tracking-normal">
                    {chapter.label}
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
