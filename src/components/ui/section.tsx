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

// Section is a labelled region and owns its own visible h2: the page has exactly one h1
// (PRD 13.2 heading hierarchy) and each region gets a heading level.
export function Section({ id, title, index, intro, children, className }: Props) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className={cx("scroll-mt-24 px-6 py-20 sm:px-12", className)}
    >
      <header className="mb-10 flex flex-col gap-3">
        {index ? (
          <span className="font-mono text-xs tracking-widest text-accent uppercase">
            {index}
          </span>
        ) : null}
        <h2
          id={`${id}-heading`}
          className="font-display text-3xl tracking-tight sm:text-4xl"
        >
          {title}
        </h2>
        {intro ? <p className="max-w-prose text-text-secondary">{intro}</p> : null}
      </header>
      {children}
    </section>
  );
}
