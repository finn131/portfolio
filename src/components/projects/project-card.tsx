import Link from "next/link";
import { ArrowUpRightIcon } from "@/components/ui/icons";
import { Tag } from "@/components/ui/card";
import { ProjectCover } from "@/components/projects/project-cover";
import { t, type Locale } from "@/lib/i18n";
import type { Project } from "@/content/projects";
import type { RepoMetadata } from "@/lib/github";

type Props = {
  project: Project;
  description: string | null;
  metadata: RepoMetadata | null;
  locale: Locale;
  index: number;
  enableReveal?: boolean;
};

// P1 Project Index kinetics: the whole row is one choreographed gesture. Every part carries a
// static class and CSS does the rest on :hover/:focus-within (globals.css), so React state never
// sees the pointer and the server HTML is already correct. focus-within mirrors hover so a
// keyboard visitor gets the same composition instead of a dead row.
export function ProjectIndexRow({ project, description, metadata, locale, index }: Props) {
  const copy = t(locale);
  const caseStudyHref = `/${locale}/projects/${project.slug}`;

  return (
    <div
      className="project-row relative grid gap-8 py-12 sm:gap-12 sm:py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-center"
      data-reveal
      data-project-slug={project.slug}
    >
      {/* Accent sweep line. scaleX rather than the previous width animation: animating width
          reflowed the row on every hover. Token easing, slow duration, no delay: it is the beat
          the rest of the gesture starts from. */}
      <div
        className="project-row__sweep pointer-events-none absolute inset-x-0 bottom-0 h-0.5 bg-accent"
        aria-hidden="true"
      />

      <div className="min-w-0">
        {/* Metadata line lifts 2px as the last beat of the gesture. */}
        <div className="project-row__meta flex flex-wrap items-center gap-4">
          <span aria-hidden="true" className="font-mono text-xs tracking-[0.3em] text-accent">
            {String(index).padStart(2, '0')}
          </span>
          {metadata?.language ? <Tag>{metadata.language}</Tag> : null}
          {metadata?.stars !== null && metadata?.stars !== undefined ? (
            <span className="font-mono text-xs text-text-muted">
              <span className="sr-only">{locale === 'en' ? 'Stars' : 'Bintang'}</span>
              {metadata.stars}
            </span>
          ) : null}
        </div>

        <h3 className="project-row__title mt-5 font-display text-3xl leading-[1.08] tracking-tight sm:text-5xl">
          {/* Link, not a bare <a>. The whole portfolio's primary navigation is "project -> case
              study", and with a plain anchor that was a full document reload: the header, fonts
              and JS were re-fetched and re-hydrated on every click. next/link keeps it a client
              transition, which is both the faster path and the only way a page transition can
              ever run (a full reload has no continuity to animate). */}
          <Link
            href={caseStudyHref}
            className="project-row__title-link no-underline"
          >
            {project.name}
            <span aria-hidden="true" className="absolute inset-0 z-10" />
          </Link>
        </h3>

        {description ? <p className="mt-4 max-w-prose text-text-secondary">{description}</p> : null}

        <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
          <a
            href={`https://github.com/${project.repository}`}
            target="_blank"
            rel="noopener noreferrer"
            className="relative z-20 font-mono text-xs tracking-widest text-text-muted uppercase transition-colors duration-200 motion-reduce:transition-none hover:text-accent"
          >
            GitHub <ArrowUpRightIcon className="inline h-3 w-3" aria-hidden="true" />
          </a>
          {project.demoUrl ? (
            <a
              href={project.demoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="relative z-20 font-mono text-xs tracking-widest text-text-muted uppercase transition-colors duration-200 motion-reduce:transition-none hover:text-accent"
            >
              {copy.cta.liveDemo} <ArrowUpRightIcon className="inline h-3 w-3" aria-hidden="true" />
            </a>
          ) : null}
        </div>
      </div>

      {/* Cover is the second plane: overflow clips the scale, so 1.04 never pushes the column
          wider or overlaps the description. */}
      <div className="project-row__cover">
        <ProjectCover slug={project.slug} className="project-row__cover-art h-auto w-full" />
      </div>
    </div>
  );
}
