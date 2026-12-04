import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ProjectCaseStudy } from "@/components/projects/project-case-study";
import { projectBySlug, projects, type ProjectSlug } from "@/content/projects";
import { fetchAllRepoMetadata } from "@/lib/github";
import { isLocale, siteUrl, t, type Locale } from "@/lib/i18n";
import { readL10nWithFallback } from "@/types/content";

// Four slugs in both locales, so a direct URL or a refresh never hits a dynamic render.
export function generateStaticParams() {
  return projects.flatMap((project) =>
    (["en", "id"] as const).map((locale) => ({ locale, slug: project.slug })),
  );
}

function localeOf(raw: string): Locale {
  return isLocale(raw) ? raw : "en";
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale: raw, slug } = await params;
  const locale = localeOf(raw);
  const project = projectBySlug(slug as ProjectSlug);
  if (!project) return {};

  const description =
    readL10nWithFallback(project.description, locale) ?? t(locale).tagline;
  const path = `/${locale}/projects/${project.slug}`;

  return {
    title: `${project.name} · ${t(locale).name}`,
    description,
    alternates: {
      canonical: siteUrl(path),
      languages: {
        en: siteUrl(`/en/projects/${project.slug}`),
        id: siteUrl(`/id/projects/${project.slug}`),
        "x-default": siteUrl(`/en/projects/${project.slug}`),
      },
    },
    openGraph: {
      title: project.name,
      description,
      url: siteUrl(path),
      type: "article",
      locale,
      siteName: t(locale).name,
    },
    twitter: { card: "summary", title: project.name, description },
  };
}

// Schema.org SoftwareSourceCode with only fields the GitHub repository confirms.
// Narrative fields stay out because they are unverified (PRD 12).
function softwareSourceCode(project: (typeof projects)[number], url: string) {
  return {
    "@type": "SoftwareSourceCode",
    name: project.name,
    url,
    codeRepository: `https://github.com/${project.repository}`,
  };
}

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: raw, slug } = await params;
  const locale = localeOf(raw);
  const project = projectBySlug(slug as ProjectSlug);
  if (!project) notFound();

  const [metadata] = await Promise.all([fetchAllRepoMetadata()]);
  const description = readL10nWithFallback(project.description, locale) ?? null;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            ...softwareSourceCode(project, siteUrl(`/${locale}/projects/${project.slug}`)),
          }),
        }}
      />
      <ProjectCaseStudy
        project={project}
        description={description}
        metadata={metadata[project.slug] ?? null}
        locale={locale}
      />
    </>
  );
}
