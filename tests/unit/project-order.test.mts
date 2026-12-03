import assert from "node:assert/strict";
import test from "node:test";
import { orderProjects, curatedOrder } from "../../src/config/project-order.ts";

type ProjectSlug = "atlas-homeserver" | "heavydesk" | "labkeu-pentest" | "cybercode";

const featuredSlugs: ProjectSlug[] = [
  "atlas-homeserver",
  "heavydesk",
  "labkeu-pentest",
  "cybercode",
];

type RepoMetadata = {
  repository: string;
  url: string;
  language: string | null;
  stars: number | null;
  forks: number | null;
  pushedAt: string | null;
};

const meta = (pushedAt: string | null): RepoMetadata => ({
  repository: "finn131/x",
  url: "https://github.com/finn131/x",
  language: null,
  stars: null,
  forks: null,
  pushedAt,
});

test("curated order is the default and keeps all four projects", () => {
  const ordered = orderProjects(featuredSlugs, {});
  assert.deepEqual(ordered, curatedOrder);
  assert.equal(ordered.length, 4);
});

test("recent order uses pushedAt descending with a slug tie break", () => {
  const m: Record<string, RepoMetadata> = {
    "atlas-homeserver": meta("2026-08-27T00:00:00Z"),
    heavydesk: meta("2026-09-18T00:00:00Z"),
    "labkeu-pentest": meta("2026-10-06T00:00:00Z"),
    cybercode: meta("2026-10-09T00:00:00Z"),
  };
  assert.deepEqual(orderProjects(featuredSlugs, m, "recent"), [
    "cybercode",
    "labkeu-pentest",
    "heavydesk",
    "atlas-homeserver",
  ]);
});

test("missing metadata sorts last with a deterministic tie break", () => {
  const order = orderProjects(
    featuredSlugs,
    { heavydesk: meta("2026-09-18T00:00:00Z") },
    "recent",
  );
  assert.equal(order[0], "heavydesk");
  assert.deepEqual(order.slice(1), [
    "atlas-homeserver",
    "cybercode",
    "labkeu-pentest",
  ]);
});
