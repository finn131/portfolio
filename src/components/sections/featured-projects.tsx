import { ProjectIndexRow } from "@/components/projects/project-card";
import { ProjectPreview } from "@/components/projects/project-preview";
import { Section } from "@/components/ui/section";
import { projects } from "@/content/projects";
import { orderProjects } from "@/config/project-order";
import { readL10nWithFallback } from "@/types/content";
import type { RepoMetadata } from "@/lib/github";
import { t, type Locale } from "@/lib/i18n";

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
      <ul className="border-b border-line" data-project-list>
        {ordered.map((slug, i) => {
          const project = projects.find((item) => item.slug === slug)!;

          return (
            <li
              key={slug}
              className="relative border-t border-line transition-colors duration-200 ease-[var(--motion-ease-out-expo)] motion-reduce:transition-none hover:border-silver"
            >
              <ProjectIndexRow
                project={project}
                description={readL10nWithFallback(project.description, locale) ?? null}
                metadata={metadata[slug] ?? null}
                locale={locale}
                index={i + 1}
              />
            </li>
          );
        })}
      </ul>

      {/* Cursor-following preview. Renders empty on the server and stays inert unless the
          pointer is fine and motion is allowed; the inline cover in every row remains the
          fallback, so nothing is lost on touch or under reduced motion. */}
      <ProjectPreview
        projects={ordered.map((slug) => {
          const project = projects.find((item) => item.slug === slug)!;
          return { slug: project.slug, name: project.name };
        })}
      />
    </Section>
  );
}
