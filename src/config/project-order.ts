import type { ProjectSlug } from "@/content/projects";
import type { RepoMetadata } from "@/lib/github";

// PRD 5.3: last-updated is the primary activity signal, stars are supporting metadata
// only, ordering must be deterministic, and a curated order is the fallback when metadata
// is unavailable. "curated" is the v1 default so the Cybercode fork is not positioned as
// the newest flagship; switching to "recent" changes order without touching content.
export type OrderStrategy = "curated" | "recent";

export const projectOrderStrategy: OrderStrategy = "curated";

export const curatedOrder: ProjectSlug[] = [
  "atlas-homeserver",
  "heavydesk",
  "labkeu-pentest",
  "cybercode",
];

// Missing metadata sorts last instead of being dropped, and the slug tie-break keeps the
// result stable when two timestamps are equal or both absent.
export function orderProjects(
  slugs: ProjectSlug[],
  metadata: Partial<Record<ProjectSlug, RepoMetadata | null>>,
  strategy: OrderStrategy = projectOrderStrategy,
): ProjectSlug[] {
  if (strategy === "curated") {
    // Curated entries first; anything new that is not listed yet is appended rather than
    // silently dropped.
    return [
      ...curatedOrder.filter((slug) => slugs.includes(slug)),
      ...slugs.filter((slug) => !curatedOrder.includes(slug)),
    ];
  }

  return [...slugs].sort((a, b) => {
    const at = metadata[a]?.pushedAt ?? "";
    const bt = metadata[b]?.pushedAt ?? "";

    if (at !== bt) return at < bt ? 1 : -1;

    return a < b ? -1 : 1;
  });
}
