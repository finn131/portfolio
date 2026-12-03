// Four featured projects (PRD 5.3). Descriptions are the repository's own About text,
// confirmed by the owner on 1 Dec 2026. Indonesian wording is not approved yet, so it is
// marked draft and the ID page renders the English line rather than a machine translation
// (PRD 8.4: translations must be natural, and PRD 12 forbids invented content).

import type { L10n } from "@/types/content";

export type ProjectSlug =
  | "atlas-homeserver"
  | "heavydesk"
  | "labkeu-pentest"
  | "cybercode";

export type Project = {
  slug: ProjectSlug;
  repository: string;
  demoUrl?: string;
  name: string;
  description: L10n<string>;
};

export const projects: Project[] = [
  {
    slug: "atlas-homeserver",
    repository: "finn131/atlas-homeserver",
    name: "Atlas Homeserver",
    description: {
      en: {
        status: "verified",
        value:
          "A Debian 13 home server with NGINX, network-attached storage, Grafana, Prometheus, and protected remote access.",
      },
      id: { status: "draft", value: "" },
    },
  },
  {
    slug: "heavydesk",
    repository: "finn131/heavydesk",
    demoUrl: "https://heavydesk.vercel.app",
    name: "HeavyDesk",
    description: {
      en: {
        status: "verified",
        value:
          "Fleet maintenance and asset logging for heavy-equipment rental: QR scanning, service records, and cost dashboards.",
      },
      id: { status: "draft", value: "" },
    },
  },
  {
    slug: "labkeu-pentest",
    repository: "finn131/labkeu-pentest-report",
    name: "LabKeu Pentest",
    description: {
      en: {
        status: "verified",
        value:
          "Penetration test reports for an authorized, isolated VirtualBox lab with fictitious data, documented end to end with reproducible evidence.",
      },
      id: { status: "draft", value: "" },
    },
  },
  {
    slug: "cybercode",
    repository: "finn131/cybercode",
    name: "Cybercode",
    description: {
      en: {
        status: "verified",
        value:
          "A fork of anomalyco/opencode with own work on the agent graph, the headless exec command, and a container sandbox for the bash tool.",
      },
      id: { status: "draft", value: "" },
    },
  },
];

export function projectBySlug(slug: string): Project | undefined {
  return projects.find((project) => project.slug === slug);
}
