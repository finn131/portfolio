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
};

export function ProjectIndexRow({ project, description, metadata, locale, index }: Props) {
  const copy = t(locale);
  const caseStudyHref = `/${locale}/projects/${project.slug}`;

  return (
    <div
      className="group grid gap-8 py-12 sm:gap-12 sm:py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-center"
      data-reveal
      style={{ animationDelay: `${(index - 1) * 100 + 200}ms` }}
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-4">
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

        <h3 className="mt-5 font-display text-3xl leading-[1.08] tracking-tight sm:text-5xl">
          <a
            href={caseStudyHref}
            className="no-underline transition-colors motion-reduce:transition-none pointer-fine:hover:text-accent pointer-fine:group-hover:text-accent"
          >
            {project.name}
            <span aria-hidden="true" className="absolute inset-0 z-10" />
          </a>
        </h3>

        {description ? <p className="mt-4 max-w-prose text-text-secondary">{description}</p> : null}

        <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
          <a
            href={`https://github.com/${project.repository}`}
            target="_blank"
            rel="noopener noreferrer"
            className="relative z-20 font-mono text-xs tracking-widest text-text-muted uppercase transition-colors motion-reduce:transition-none pointer-fine:hover:text-accent"
          >
            GitHub <ArrowUpRight aria-hidden="true" className="inline h-3 w-3" />
          </a>
          {project.demoUrl ? (
            <a
              href={project.demoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="relative z-20 font-mono text-xs tracking-widest text-text-muted uppercase transition-colors motion-reduce:transition-none pointer-fine:hover:text-accent"
            >
              {copy.cta.liveDemo} <ArrowUpRight aria-hidden="true" className="inline h-3 w-3" />
            </a>
          ) : null}
        </div>
      </div>

      <div className="pointer-events-none" data-reveal>
        <ProjectCover slug={project.slug} className="h-auto w-full" />
      </div>
    </div>
  );
}
