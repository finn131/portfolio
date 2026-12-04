import type { MetadataRoute } from "next";
import { projects } from "@/content/projects";
import { siteUrl } from "@/lib/i18n";

// lastModified is omitted: the build has no reliable per-page date, and an invented one
// would be unverified content (PRD 12).
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...(["en", "id"] as const).map((locale) => ({
      url: siteUrl(`/${locale}`),
      changeFrequency: "monthly" as const,
      priority: 1,
    })),
    ...projects.flatMap((project) =>
      (["en", "id"] as const).map((locale) => ({
        url: siteUrl(`/${locale}/projects/${project.slug}`),
        changeFrequency: "monthly" as const,
        priority: 0.8,
      })),
    ),
  ];
}
