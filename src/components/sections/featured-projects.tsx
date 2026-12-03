import { ProjectCard } from "@/components/projects/project-card";
import { Section } from "@/components/ui/section";
import { projects } from "@/content/projects";
import { orderProjects } from "@/config/project-order";
import { readL10nWithFallback } from "@/types/content";
import type { RepoMetadata } from "@/lib/github";
import { t, type Locale } from "@/lib/i18n";

// Exactly four cards (PRD 5.3). Order comes from project-order.ts so the strategy can
// change without touching content or this component.
export function FeaturedProjects({
  locale,
  metadata,
}: {
  locale: Locale;
  metadata: Partial<Record<(typeof projects)[number]["slug"], RepoMetadata | null>>;
}) {
  const copy = t(locale);
  const ordered = orderProjects(
    projects.map((project) => project.slug),
    metadata,
  );

  return (
    <Section
      id="projects"
      title={copy.nav.projects}
      index={copy.eyebrow.projects}
      intro={copy.projectsIntro}
    >
      <ul className="grid gap-6 md:grid-cols-2">
        {ordered.map((slug) => {
          const project = projects.find((item) => item.slug === slug)!;

          return (
            <li key={slug}>
              <ProjectCard
                project={project}
                description={readL10nWithFallback(project.description, locale) ?? null}
                metadata={metadata[slug] ?? null}
                locale={locale}
              />
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
