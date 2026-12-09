// Case-study chapter resolution. Split out so the numbering is checkable by the unit suite
// instead of only by eye.
//
// Why this exists: the counter used to come from a lookup keyed by section id, which numbered
// "overview" and "problem" both as 01 and put "techstack" at 02 beside a "results" chapter at
// 05. That looked correct while every narrative slot was empty at the D5 content freeze
// (roadmap 2.4) and would have become visibly wrong on the first content-only commit that
// filled a slot. Counting only the chapters that actually render, in page order, makes a
// chapter disagreeing with its number impossible.
//
// Deliberately free of content reads: the caller decides which chapters are present, so this
// stays a pure ordering rule with no runtime dependencies.

import type { NarrativeSection } from "./narrative";

export type ChapterId =
  | "overview"
  | NarrativeSection
  | "techstack"
  | "links"
  | "next-project";

// Page order of the narrative chapters. Narrative order follows PRD 6.2.
export const narrativeOrder: NarrativeSection[] = [
  "problem",
  "architecture",
  "development",
  "challenges",
  "results",
];

// Page order of every chapter the template can produce.
export const chapterSequence: ChapterId[] = [
  "overview",
  ...narrativeOrder,
  "techstack",
  "links",
  "next-project",
];

// The chapters that render, in page order, each with the number its counter prints.
export function resolveChapters(present: Iterable<ChapterId>): Array<{ id: ChapterId; index: number }> {
  const set = new Set(present);
  return chapterSequence
    .filter((id) => set.has(id))
    .map((id, i) => ({ id, index: i + 1 }));
}
