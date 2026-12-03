// Server-side GitHub metadata (PRD 7). Called only from server code, so the token read
// here never reaches the browser bundle.
//
// The whole lookup is a "use cache" function with a six-hour life (PRD 7.3). Caching the
// function result rather than relying on fetch's own cache is what makes the build
// resilient: a failing fetch cannot leave the prerender with an uncached read, which
// Next 16 rejects under cacheComponents.

import { cacheLife } from "next/cache";
import type { ProjectSlug } from "@/content/projects";

export type RepoMetadata = {
  repository: string;
  url: string;
  language: string | null;
  stars: number | null;
  forks: number | null;
  pushedAt: string | null;
};

export async function fetchRepoMetadata(slug: ProjectSlug): Promise<RepoMetadata | null> {
  const meta = await fetchAllRepoMetadata();
  return meta[slug] ?? null;
}

export const REVALIDATE_SECONDS = 21600; // six hours (PRD 7.3)

type ApiRepo = {
  full_name?: string;
  html_url?: string;
  language?: string | null;
  stargazers_count?: number;
  forks_count?: number;
  pushed_at?: string;
};

// Static map, never built from input: an unknown slug cannot become an API request.
// These values are also the fallback when a response field is missing.
const repositories: Record<ProjectSlug, string> = {
  "atlas-homeserver": "finn131/atlas-homeserver",
  heavydesk: "finn131/heavydesk",
  "labkeu-pentest": "finn131/labkeu-pentest-report",
  cybercode: "finn131/cybercode",
};

export const featuredSlugs = Object.keys(repositories) as ProjectSlug[];

const apiUrl = (slug: ProjectSlug) =>
  `https://api.github.com/repos/${repositories[slug]}`;

function normalize(slug: ProjectSlug, body: ApiRepo): RepoMetadata {
  const repository = body.full_name || repositories[slug];

  return {
    repository,
    url: body.html_url || `https://github.com/${repository}`,
    language: typeof body.language === "string" ? body.language : null,
    stars: Number.isFinite(body.stargazers_count) ? body.stargazers_count! : null,
    forks: Number.isFinite(body.forks_count) ? body.forks_count! : null,
    pushedAt: typeof body.pushed_at === "string" ? body.pushed_at : null,
  };
}

// Failures never throw: a failed lookup returns null and the caller hides that row
// (PRD 7.4), so a GitHub outage can never block a page or a deployment.
export async function fetchAllRepoMetadata(): Promise<
  Partial<Record<ProjectSlug, RepoMetadata | null>>
> {
  "use cache";
  cacheLife({ stale: 3600, revalidate: REVALIDATE_SECONDS, expire: 86400 });

  const token = process.env.GITHUB_TOKEN;
  const headers: Record<string, string> = {
    accept: "application/vnd.github+json",
    "user-agent": "portfolio-site",
  };
  // Optional: four public repositories stay well inside the anonymous rate limit.
  if (token) headers.authorization = `Bearer ${token}`;

  const entries = await Promise.all(
    featuredSlugs.map(async (slug) => {
      try {
        const response = await fetch(apiUrl(slug), { headers, cache: "no-store" });

        if (!response.ok) {
          console.error(`github metadata failed for ${slug}: HTTP ${response.status}`);
          return [slug, null] as const;
        }

        return [slug, normalize(slug, (await response.json()) as ApiRepo)] as const;
      } catch (error) {
        console.error(`github metadata error for ${slug}:`, error);
        return [slug, null] as const;
      }
    }),
  );

  return Object.fromEntries(entries) as Partial<
    Record<ProjectSlug, RepoMetadata | null>
  >;
}
