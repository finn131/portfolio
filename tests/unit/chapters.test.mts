import assert from "node:assert/strict";
import test from "node:test";
import { chapterSequence, resolveChapters } from "../../src/content/projects/chapters.ts";

// Chapter numbering is derived from what renders, not from a lookup keyed by section id.
// The old lookup numbered "overview" and "problem" both 01 and put techstack at 02 beside a
// results chapter at 05. These lock the rule in place before roadmap 2.4 fills narrative slots.

test("every chapter of the template numbers once, in page order", () => {
  const chapters = resolveChapters(chapterSequence);
  assert.deepEqual(
    chapters.map((c) => c.id),
    chapterSequence,
  );
  assert.deepEqual(
    chapters.map((c) => c.index),
    [1, 2, 3, 4, 5, 6, 7, 8, 9],
  );
});

test("empty narrative slots shift no numbers: the D5 freeze layout", () => {
  const chapters = resolveChapters(["overview", "techstack", "links", "next-project"]);
  assert.deepEqual(
    chapters.map((c) => `${c.index}:${c.id}`),
    ["1:overview", "2:techstack", "3:links", "4:next-project"],
  );
});

test("filling a narrative slot renumbers the chapters after it", () => {
  const chapters = resolveChapters([
    "overview",
    "problem",
    "results",
    "techstack",
    "links",
    "next-project",
  ]);
  assert.deepEqual(
    chapters.map((c) => `${c.index}:${c.id}`),
    ["1:overview", "2:problem", "3:results", "4:techstack", "5:links", "6:next-project"],
  );
});

test("a missing overview does not leave a gap in the counter", () => {
  const chapters = resolveChapters(["results", "techstack", "links", "next-project"]);
  assert.deepEqual(
    chapters.map((c) => c.index),
    [1, 2, 3, 4],
  );
});
