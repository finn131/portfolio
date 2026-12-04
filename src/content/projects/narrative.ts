// Optional case-study sections from PRD 6.2. None of this is verified as of the D5 content
// freeze, so every slot is empty and the corresponding section is omitted from the page
// (roadmap 2.4). Adding verified narrative is a content-only commit: fill a slot with
// status "verified" and the section appears, in the locales that were approved.

import type { L10n } from "@/types/content";
import type { ProjectSlug } from "./index";

export type NarrativeSection =
  | "problem"
  | "architecture"
  | "development"
  | "challenges"
  | "results";

type Narrative = Partial<Record<NarrativeSection, L10n<string>>>;

const narratives: Partial<Record<ProjectSlug, Narrative>> = {};

export function narrativeFor(slug: ProjectSlug): Narrative {
  return narratives[slug] ?? {};
}
