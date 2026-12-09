import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import Link from "next/link";
import { Card, Tag } from "@/components/ui/card";
import { projectBySlug, type Project, type ProjectSlug } from "@/content/projects";
import { cybercodeAttribution } from "@/content/projects/cybercode";
import { narrativeFor, type NarrativeSection } from "@/content/projects/narrative";
import { t, type Locale } from "@/lib/i18n";
import type { RepoMetadata } from "@/lib/github";
import { readL10nWithFallback } from "@/types/content";

type Props = {
  project: Project;
  description: string | null;
  metadata: RepoMetadata | null;
  locale: Locale;
};

// PRD 6.2 ten-section template. A section is rendered only when its content is verified;
// unverified sections are omitted entirely (roadmap 2.4: no placeholder copy, ever).
const order: ProjectSlug[] = [
  "atlas-homeserver",
  "heavydesk",
  "labkeu-pentest",
  "cybercode",
];

// Section order for narrative blocks
const narrativeOrder: NarrativeSection[] = [
  "problem",
  "architecture",
  "development",
  "challenges",
  "results",
];

// Helper to get section index for display
function getSectionIndex(id: string): number {
  if (id === "overview") return 1;
  if (id === "techstack") return 2;
  if (id === "links") return 3;
  if (id === "next-project") return 4;
  return narrativeOrder.indexOf(id as NarrativeSection) + 1;
}

function SectionBlock({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  const idx = getSectionIndex(id);

  return (
    <section
      id={id}
      className="scroll-mt-24 border-t border-line px-6 py-12 sm:px-12"
      data-reveal
    >
      <div className="mb-5">
        <div className="flex items-center gap-3">
          <h2 className="font-display text-2xl tracking-tight motion-lift">{title}</h2>
          {idx > 0 && (
            <span
              className="font-mono text-xs tracking-[0.2em] text-accent motion-lift"
              aria-hidden="true"
            >
              0{idx}
            </span>
          )}
        </div>
        <div
          className="mt-2 motion-draw h-0.5 w-full bg-accent"
          aria-hidden="true"
        />
      </div>
      {children}
    </section>
  );
}

function NarrativeBlock({
  slug,
  section,
  locale,
}: {
  slug: ProjectSlug;
  section: NarrativeSection;
  locale: Locale;
}) {
  const copy = t(locale);
  const field = narrativeFor(slug)[section];
  if (!field) return null;
  const value = readL10nWithFallback(field, locale);
  if (value === undefined) return null;
  return (
    <SectionBlock id={section} title={copy.sections[section]}>
      <p className="max-w-prose whitespace-pre-line text-text-secondary motion-lift" style={{ animationDelay: "100ms" }}>{value}</p>
    </SectionBlock>
  );
}

// Fork attribution is release-blocking (roadmap 2.4), so it renders in both locales.
// The Indonesian wording is not owner-approved yet, so the English statement is shown
// with a localized heading, the same fallback used for project descriptions (PRD 8.4).
function AttributionBlock({ locale }: { locale: Locale }) {
  const a = cybercodeAttribution;
  const upstreamName = a.upstream.replace("https://github.com/", "");
  return (
    <Card className="mt-6">
      <h3 className="mb-3 font-display text-lg tracking-tight">
        {locale === "en" ? "Fork attribution" : "Atribusi fork"}
      </h3>
      <p className="max-w-prose text-sm leading-relaxed text-text-secondary">
        Cybercode is a fork of{" "}
        <a
          className="text-accent underline"
          href={a.upstream}
          target="_blank"
          rel="noopener noreferrer"
        >
          {upstreamName}
        </a>{" "}
        under the {a.upstreamLicense} license. Only {a.authoredCommitCount} commits authored
        by <code>finn131</code> between {a.forkCreated.slice(0, 10)} and{" "}
        {a.lastUpstreamSyncObserved.slice(0, 10)} on the <code>{a.defaultBranch}</code>{" "}
        branch are described as own work. Upstream features are never presented as original
        work.
      </p>
      <ul className="mt-4 space-y-1.5 text-sm text-text-muted">
        {a.authoredCommits.map((c) => (
          <li key={c.sha}>
            <code>{c.sha}</code> · {c.date} · {c.summary}
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function ProjectCaseStudy({ project, description, metadata, locale }: Props) {
  const copy = t(locale);
  const nextProject = projectBySlug(order[(order.indexOf(project.slug) + 1) % order.length]);
  const nextDescription = nextProject
    ? readL10nWithFallback(nextProject.description, locale)
    : undefined;
  const repoUrl = `https://github.com/${project.repository}`;

  return (
    <>
      <section className="scroll-mt-24 px-6 pt-32 pb-16 sm:px-12">
        <div className="flex flex-wrap gap-2" data-reveal>
          {metadata?.language ? <span className="motion-lift"><Tag>{metadata.language}</Tag></span> : null}
          {project.slug === "cybercode" ? (
            <span className="motion-lift"><Tag>Fork</Tag></span>
          ) : null}
        </div>
        <h1 className="mt-6 font-display text-4xl leading-tight tracking-tight sm:text-6xl motion-lift" style={{ animationDelay: "120ms" }}>
          {project.name}
        </h1>
        {description ? (
          <p className="mt-4 max-w-prose text-lg text-text-secondary motion-lift" style={{ animationDelay: "140ms" }}>{description}</p>
        ) : null}
        <div className="mt-9 flex flex-wrap gap-3" data-reveal>
          <a
            className="inline-flex items-center gap-2 rounded-full border border-accent bg-accent px-5 py-2.5 text-sm font-medium text-bg no-underline hover:bg-[#33e2ff] motion-lift"
            href={repoUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub <ArrowUpRight className="h-3.5 w-3.5 motion-lift" aria-hidden="true" />
          </a>
          {project.demoUrl ? (
            <a
              className="inline-flex items-center gap-2 rounded-full border border-line px-5 py-2.5 text-sm font-medium text-text no-underline hover:border-silver hover:bg-surface motion-lift"
              href={project.demoUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {copy.cta.liveDemo} <ArrowUpRight className="h-3.5 w-3.5 motion-lift" aria-hidden="true" />
            </a>
          ) : null}
        </div>
      </section>

      {description ? (
        <SectionBlock id="overview" title={copy.sections.overview}>
          <p className="max-w-prose text-text-secondary">{description}</p>
        </SectionBlock>
      ) : null}

      {(["problem", "architecture", "development", "challenges", "results"] as const).map(
        (section) => (
          <NarrativeBlock
            key={section}
            slug={project.slug}
            section={section}
            locale={locale}
          />
        ),
      )}

      <SectionBlock id="techstack" title={copy.sections.techstack}>
        <div className="flex flex-wrap gap-2" data-reveal>
          {metadata?.language ? <span className="motion-lift"><Tag>{metadata.language}</Tag></span> : null}
          {metadata?.pushedAt ? (
            <Tag>
              {locale === "en" ? "Updated" : "Diperbarui"}{" "}
              {new Date(metadata.pushedAt).toISOString().slice(0, 10)}
            </Tag>
          ) : null}
        </div>
        {project.slug === "cybercode" ? <AttributionBlock locale={locale} /> : null}
      </SectionBlock>

      <SectionBlock id="links" title={copy.sections.links}>
        <div className="flex flex-wrap gap-3 motion-lift" style={{ animationDelay: "140ms" }}>
          <a
            className="inline-flex items-center gap-2 rounded-full border border-accent bg-accent px-5 py-2.5 text-sm font-medium text-bg no-underline hover:bg-[#33e2ff] motion-lift"
            href={repoUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            github.com <ArrowUpRight className="h-3.5 w-3.5 motion-lift" aria-hidden="true" />
          </a>
          {project.demoUrl ? (
            <a
              className="inline-flex items-center gap-2 rounded-full border border-line px-5 py-2.5 text-sm font-medium text-text no-underline hover:border-silver hover:bg-surface motion-lift"
              href={project.demoUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {copy.cta.liveDemo} <ArrowUpRight className="h-3.5 w-3.5 motion-lift" aria-hidden="true" />
            </a>
          ) : null}
        </div>
      </SectionBlock>

      {nextProject ? (
        <SectionBlock id="next-project" title={copy.cta.nextProject}>
          <Card className="flex max-w-prose flex-col gap-3 motion-lift" style={{ animationDelay: "180ms" }}>
            <h3 className="font-display text-2xl tracking-tight motion-lift">
              <Link
                className="no-underline hover:text-accent motion-lift"
                href={`/${locale}/projects/${nextProject.slug}`}
              >
                {nextProject.name}
              </Link>
            </h3>
            {nextDescription ? (
              <p className="text-text-secondary motion-lift" style={{ animationDelay: "60ms" }}>{nextDescription}</p>
            ) : null}
            <p className="motion-lift" style={{ animationDelay: "80ms" }}>
              <Link className="text-accent no-underline hover:text-accent motion-lift" href={`/${locale}/projects/${nextProject.slug}`}>
                {copy.cta.caseStudy}
              </Link>
            </p>
          </Card>
        </SectionBlock>
      ) : null}
    </>
  );
}