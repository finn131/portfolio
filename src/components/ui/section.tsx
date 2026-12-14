import type { ReactNode } from "react";
import { cx } from "@/lib/cx";

type Props = {
  id: string;
  title: string;
  index?: string;
  intro?: ReactNode;
  children: ReactNode;
  className?: string;
};

export function Section({ id, title, index, intro, children, className }: Props) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className={cx("section-reveal scroll-mt-24 px-6 py-20 sm:px-12", className)}
    >
      {/* every section owns one visible h2, the page has one h1.
          The header reuses the same --section-entry view timeline the case studies use, so the
          homepage arrives with the same editorial rhythm instead of appearing as static blocks.
          Body reveal targets are per child (project rows carry their own data-reveal), not one
          wrapper around everything: a single wrapper as tall as the section reveals the whole
          list as one block, which defeats the stagger. */}
      <header className="mb-10 flex max-w-3xl flex-col gap-3">
        {index ? (
          <span className="section-counter font-mono text-xs tracking-widest text-accent uppercase">
            {index}
          </span>
        ) : null}
        <h2
          id={`${id}-heading`}
          className="section-title font-display text-[clamp(2rem,4.5vw,3.25rem)] leading-[1.05] tracking-tight text-balance"
        >
          {title}
        </h2>
        {intro ? <p className="section-body max-w-prose text-text-secondary">{intro}</p> : null}
        <div className="motion-draw mt-3 h-px w-full bg-accent/40" aria-hidden="true" />
      </header>
      {children}
    </section>
  );
}
