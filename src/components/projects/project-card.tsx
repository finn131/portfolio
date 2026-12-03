import { ArrowUpRight, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, Tag } from "@/components/ui/card";
import { t, type Locale } from "@/lib/i18n";
import type { Project } from "@/content/projects";
import type { RepoMetadata } from "@/lib/github";

type Props = {
  project: Project;
  description: string | null;
  metadata: RepoMetadata | null;
  locale: Locale;
};

// Metadata rows are hidden individually when a value is missing (PRD 7.2, 7.4). No demo
// button is rendered without a demo URL (PRD 6.2 rule 9).
export function ProjectCard({ project, description, metadata, locale }: Props) {
  const copy = t(locale);

  return (
    <Card className="flex flex-col gap-5 transition-colors hover:border-silver motion-reduce:transition-none">
      <div className="flex items-center justify-between gap-4">
        {metadata?.language ? <Tag>{metadata.language}</Tag> : <span />}
        {metadata?.stars !== null && metadata?.stars !== undefined ? (
          <span className="flex items-center gap-1 font-mono text-xs text-text-muted">
            <Star aria-hidden="true" className="h-3.5 w-3.5" />
            <span className="sr-only">{locale === "en" ? "Stars" : "Bintang"}</span>
            {metadata.stars}
          </span>
        ) : null}
      </div>

      <div>
        <h3 className="font-display text-2xl tracking-tight">
          <a
            href={`/${locale}/projects/${project.slug}`}
            className="no-underline hover:text-accent"
          >
            {project.name}
          </a>
        </h3>
        {description ? <p className="mt-3 text-text-secondary">{description}</p> : null}
      </div>

      <div className="mt-auto flex flex-wrap items-center gap-3">
        <Button href={`/${locale}/projects/${project.slug}`}>{copy.cta.caseStudy}</Button>
        <a
          href={`https://github.com/${project.repository}`}
          target="_blank"
          rel="noopener noreferrer"
          className="font-mono text-xs tracking-widest text-text-muted uppercase hover:text-accent"
        >
          GitHub <ArrowUpRight aria-hidden="true" className="inline h-3 w-3" />
        </a>
        {project.demoUrl ? (
          <a
            href={project.demoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono text-xs tracking-widest text-text-muted uppercase hover:text-accent"
          >
            {copy.cta.liveDemo}{" "}
            <ArrowUpRight aria-hidden="true" className="inline h-3 w-3" />
          </a>
        ) : null}
      </div>
    </Card>
  );
}
