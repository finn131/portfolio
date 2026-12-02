// Attribution evidence for the Cybercode case study (roadmap 2.4).
// Captured 2 Dec 2026 from the GitHub API. Upstream features are never presented as
// original work; only commits authored by finn131 are described as own contributions.

export const cybercodeAttribution = {
  repository: "https://github.com/finn131/cybercode",
  upstream: "https://github.com/anomalyco/opencode",
  upstreamLicense: "MIT",
  fork: true,
  defaultBranch: "dev",
  forkCreated: "2026-09-30T06:49:15Z",
  lastUpstreamSyncObserved: "2026-10-09T07:12:58Z",
  authoredCommitCount: 18,
  evidenceWindow: "all commits returned for author=finn131 (2026-09-30 to 2026-10-09)",
  authoredCommits: [
    { sha: "c9d545c", date: "2026-09-30", summary: "Rename the fork to Cybercode and drop upstream cloud infrastructure" },
    { sha: "736496f", date: "2026-09-30", summary: "Cap pre-push typecheck concurrency" },
    { sha: "4c5485f", date: "2026-09-30", summary: "Add agent graph, lifecycle tools, and cost accounting" },
    { sha: "251080e", date: "2026-09-30", summary: "Add agent mailbox, halt flag, and per-node pause and resume" },
    { sha: "4e887ab", date: "2026-10-01", summary: "Agent-graph bootstrap, config V1-drop warning, parentID in V2 HTTP" },
    { sha: "b302622", date: "2026-10-01", summary: "Add the exec command as a headless V2 session surface" },
    { sha: "b03fcac", date: "2026-10-02", summary: "Container sandbox for the bash tool" },
    { sha: "1870077", date: "2026-10-07", summary: "Load the extensionless CJS launcher and rename the CLI" },
    { sha: "e82f916", date: "2026-10-07", summary: "Give the exec run a wall-clock deadline" },
    { sha: "0650f09", date: "2026-10-07", summary: "Never report a dead run as a clean finish" },
    { sha: "2615f27", date: "2026-10-08", summary: "Surface a v1 provider key into the v2 request body" },
    { sha: "aa52833", date: "2026-10-08", summary: "Fix a provider id assertion type" },
    { sha: "81fc92f", date: "2026-10-08", summary: "Let model resolution wait for the plugin boot batch" },
    { sha: "b75858a", date: "2026-10-09", summary: "Pin the catalog predicate the model resolver depends on" },
    { sha: "38122d0", date: "2026-10-09", summary: "Wait for the drain to start before calling a run idle" },
    { sha: "efc69a4", date: "2026-10-09", summary: "Review plugin boundaries before defining the plugin contract" },
    { sha: "4dc489d", date: "2026-10-09", summary: "Reserve primary agent identity for built-in plugins" },
    { sha: "a2f449d", date: "2026-10-09", summary: "Stop V1 detection from silently disabling the sandbox" },
  ],
} as const;
