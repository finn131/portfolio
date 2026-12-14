import type { ReactNode } from "react";
import Link from "next/link";
import { Card, Tag } from "@/components/ui/card";
import { projectBySlug, type Project, type ProjectSlug } from "@/content/projects";
import { cybercodeAttribution } from "@/content/projects/cybercode";
import {
  narrativeOrder,
  resolveChapters,
  type ChapterId,
} from "@/content/projects/chapters";
import { narrativeFor, type NarrativeSection } from "@/content/projects/narrative";
import { t, type Locale } from "@/lib/i18n";
import type { RepoMetadata } from "@/lib/github";
import { readL10nWithFallback } from "@/types/content";
import { ArrowUpRightIcon } from "@/components/ui/icons";
import { ChapterRail } from "@/components/projects/chapter-rail";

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

// Chapter content resolution lives here so a chapter and its number cannot disagree.
function narrativeValue(
  slug: ProjectSlug,
  section: NarrativeSection,
  locale: Locale,
): string | null {
  const field = narrativeFor(slug)[section];
  if (!field) return null;
  return readL10nWithFallback(field, locale) ?? null;
}

// P2 Case Study editorial rhythm. The section owns one view timeline (--section-entry in
// globals.css); counter, title, hairline and body each read progress from that single clock,
// so a chapter arrives in a fixed order instead of four parts drifting apart. The section itself
// no longer carries data-reveal: revealing the section and its children separately compounded
// two opacity ramps over the same scroll distance.
//
// Nothing here mutates a class from JS, and the unanimated default state is the finished state:
// a browser without scroll timelines, or a reduced-motion visitor, sees the settled chapter.
function SectionBlock({
  id,
  title,
  index,
  children,
}: {
  id: ChapterId;
  title: string;
  index: number;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      className="section-reveal scroll-mt-24 border-t border-line px-6 py-16 sm:px-12 sm:py-20"
    >
      {/* The header block is capped to the prose measure, not the viewport. A hairline that runs
          the full 1440px width while the chapter text stops at 65ch reads as a page divider
          rather than a rule under this chapter - and it crossed the chapter rail sitting in the
          right gutter. Capping the header to the same measure as the body keeps the rule attached
          to the text it introduces, which is also what leaves the rail its own clear space. */}
      <div className="max-w-3xl">
        <span
          className="section-counter block font-mono text-xs tracking-[0.2em] text-accent"
          aria-hidden="true"
        >
          {String(index).padStart(2, "0")}
        </span>
        <h2 className="section-title mt-3 font-display text-2xl tracking-tight sm:text-3xl">
          {title}
        </h2>
        {/* Hairline lags the counter and the title, and draws on --motion-ease-in-out so the
            rule accelerates through the chapter instead of snapping out at entry. */}
        <div
          className="motion-draw mt-3 h-0.5 w-full bg-accent"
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
  index,
}: {
  slug: ProjectSlug;
  section: NarrativeSection;
  locale: Locale;
  index: number;
}) {
  const copy = t(locale);
  const value = narrativeValue(slug, section, locale);
  if (value === null) return null;
  return (
    <SectionBlock id={section} title={copy.sections[section]} index={index}>
      {/* section-body settles last, after the counter, title and hairline have ruled the
          chapter. animationDelay was dropped: on a timeline-driven animation it shifts the
          scroll range itself, which is the opposite of the pacing being asked for. */}
      <p className="section-body mt-6 max-w-prose whitespace-pre-line text-text-secondary">{value}</p>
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

// The chapters that actually render, in page order. Counters and rendering both read this one
// list, so a chapter number can never disagree with the chapter on screen.
// The chapters that render, in page order. Counters and rendering both read this one list, so a
// number can never disagree with the chapter printed beside it (see chapters.ts).
function presentChapters(
  slug: ProjectSlug,
  locale: Locale,
  hasDescription: boolean,
): ChapterId[] {
  const ids: ChapterId[] = [];
  if (hasDescription) ids.push("overview");
  for (const section of narrativeOrder) {
    if (narrativeValue(slug, section, locale) !== null) ids.push(section);
  }
  // tech stack, links and the next project always render: their content is verified.
  ids.push("techstack", "links", "next-project");
  return ids;
}

export function ProjectCaseStudy({ project, description, metadata, locale }: Props) {
  const copy = t(locale);
  const nextProject = projectBySlug(order[(order.indexOf(project.slug) + 1) % order.length]);
  const nextDescription = nextProject
    ? readL10nWithFallback(nextProject.description, locale)
    : undefined;
  const repoUrl = `https://github.com/${project.repository}`;
  const chapters = resolveChapters(presentChapters(project.slug, locale, description !== null));
  const indexOf = (id: ChapterId) => chapters.findIndex((c) => c.id === id) + 1;

  return (
    <>
      {/* Rail labels come from the same copy map the chapters use, and the ids are the same
          anchors the sections render, so the index cannot drift from the page. */}
      <ChapterRail
        chapters={chapters.map((c) => ({
          id: c.id,
          index: c.index,
          label:
            c.id === "overview"
              ? copy.sections.overview
              : c.id === "techstack"
                ? copy.sections.techstack
                : c.id === "links"
                  ? copy.sections.links
                  : c.id === "next-project"
                    ? copy.cta.nextProject
                    : copy.sections[c.id],
        }))}
      />
      <section className="scroll-mt-24 px-6 pt-32 pb-20 sm:px-12 sm:pb-24">
        <div className="flex flex-wrap gap-2" data-reveal>
          {metadata?.language ? <Tag>{metadata.language}</Tag> : null}
          {project.slug === "cybercode" ? <Tag>Fork</Tag> : null}
        </div>
        <h1 className="mt-6 font-display text-4xl leading-tight tracking-tight sm:text-6xl">
          {project.name}
        </h1>
        {description ? (
          <p className="mt-4 max-w-prose text-lg text-text-secondary">{description}</p>
        ) : null}
        <div className="mt-9 flex flex-wrap gap-3" data-reveal>
          <a
            className="motion-lift inline-flex items-center gap-2 rounded-full border border-accent bg-accent px-5 py-2.5 text-sm font-medium text-bg no-underline hover:bg-[#33e2ff]"
            href={repoUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub <ArrowUpRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
          {project.demoUrl ? (
            <a
              className="motion-lift inline-flex items-center gap-2 rounded-full border border-line px-5 py-2.5 text-sm font-medium text-text no-underline hover:border-silver hover:bg-surface"
              href={project.demoUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {copy.cta.liveDemo} <ArrowUpRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          ) : null}
        </div>
      </section>

      {description ? (
        <SectionBlock id="overview" title={copy.sections.overview} index={indexOf("overview")}>
          <p className="section-body mt-6 max-w-prose text-text-secondary">{description}</p>
        </SectionBlock>
      ) : null}

      {narrativeOrder.map((section) => (
        <NarrativeBlock
          key={section}
          slug={project.slug}
          section={section}
          locale={locale}
          index={indexOf(section)}
        />
      ))}

      <SectionBlock id="techstack" title={copy.sections.techstack} index={indexOf("techstack")}>
        <div className="section-body mt-6 flex flex-wrap gap-2">
          {metadata?.language ? <Tag>{metadata.language}</Tag> : null}
          {metadata?.pushedAt ? (
            <Tag>
              {locale === "en" ? "Updated" : "Diperbarui"}{" "}
              {new Date(metadata.pushedAt).toISOString().slice(0, 10)}
            </Tag>
          ) : null}
        </div>
        {project.slug === "cybercode" ? <AttributionBlock locale={locale} /> : null}
      </SectionBlock>

      <SectionBlock id="links" title={copy.sections.links} index={indexOf("links")}>
        <div className="section-body mt-6 flex flex-wrap gap-3">
          <a
            className="motion-lift inline-flex items-center gap-2 rounded-full border border-accent bg-accent px-5 py-2.5 text-sm font-medium text-bg no-underline hover:bg-[#33e2ff]"
            href={repoUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            github.com <ArrowUpRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
          {project.demoUrl ? (
            <a
              className="motion-lift inline-flex items-center gap-2 rounded-full border border-line px-5 py-2.5 text-sm font-medium text-text no-underline hover:border-silver hover:bg-surface"
              href={project.demoUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {copy.cta.liveDemo} <ArrowUpRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          ) : null}
        </div>
      </SectionBlock>

      {nextProject ? (
        <SectionBlock id="next-project" title={copy.cta.nextProject} index={indexOf("next-project")}>
          <Card className="section-body mt-6 flex max-w-prose flex-col gap-3">
            <h3 className="font-display text-2xl tracking-tight">
              <Link
                className="no-underline transition-colors duration-200 motion-reduce:transition-none hover:text-accent"
                href={`/${locale}/projects/${nextProject.slug}`}
              >
                {nextProject.name}
              </Link>
            </h3>
            {nextDescription ? (
              <p className="text-text-secondary">{nextDescription}</p>
            ) : null}
            <p>
              <Link className="text-accent no-underline hover:text-accent" href={`/${locale}/projects/${nextProject.slug}`}>
                {copy.cta.caseStudy}
              </Link>
            </p>
          </Card>
        </SectionBlock>
      ) : null}
    </>
  );
}