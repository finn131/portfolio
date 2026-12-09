import { ArrowUpRight } from "lucide-react";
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

export function ProjectIndexRow({ project, description, metadata, locale, index }: Props) {
  const copy = t(locale);
  const caseStudyHref = `/${locale}/projects/${project.slug}`;

  return (
    <div
      className="group relative grid gap-8 py-12 sm:gap-12 sm:py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-center motion-lift"
    >
      {/* Accent sweep line - animates from left on hover */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 w-0 bg-accent transition-all duration-300 ease-out-expo group-hover:w-full motion-reduce:transition-none"
        aria-hidden="true"
      />

      <div className="min-w-0">
        {/* Staggered children reveal */}
        <div className="flex flex-wrap items-center gap-4">
          <span aria-hidden="true" className="font-mono text-xs tracking-[0.3em] text-accent motion-lift">
            {String(index).padStart(2, '0')}
          </span>
          {metadata?.language ? <span className="motion-lift"><Tag>{metadata.language}</Tag></span> : null}
          {metadata?.stars !== null && metadata?.stars !== undefined ? (
            <span className="font-mono text-xs text-text-muted motion-lift">
              <span className="sr-only">{locale === 'en' ? 'Stars' : 'Bintang'}</span>
              {metadata.stars}
            </span>
          ) : null}
        </div>

        <h3 className="mt-5 font-display text-3xl leading-[1.08] tracking-tight sm:text-5xl motion-lift">
          <a
            href={caseStudyHref}
            className="no-underline transition-colors motion-reduce:transition-none pointer-fine:hover:text-accent pointer-fine:group-hover:text-accent"
          >
            {project.name}
            <span aria-hidden="true" className="absolute inset-0 z-10" />
          </a>
        </h3>

        {description ? <p className="mt-4 max-w-prose text-text-secondary motion-lift">{description}</p> : null}

        <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
          <a
            href={`https://github.com/${project.repository}`}
            target="_blank"
            rel="noopener noreferrer"
            className="relative z-20 font-mono text-xs tracking-widest text-text-muted uppercase transition-colors motion-reduce:transition-none pointer-fine:hover:text-accent motion-lift"
          >
            GitHub <ArrowUpRight className="inline h-3 w-3" aria-hidden="true" />
          </a>
          {project.demoUrl ? (
            <a
              href={project.demoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="relative z-20 font-mono text-xs tracking-widest text-text-muted uppercase transition-colors motion-reduce:transition-none pointer-fine:hover:text-accent motion-lift"
            >
              {copy.cta.liveDemo} <ArrowUpRight className="inline h-3 w-3" aria-hidden="true" />
            </a>
          ) : null}
        </div>
      </div>

      <ProjectCover slug={project.slug} className="h-auto w-full" />
    </div>
  );
}