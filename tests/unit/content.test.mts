import assert from "node:assert/strict";
import test from "node:test";
import { projects } from "../../src/content/projects/index.ts";
import { narrativeFor } from "../../src/content/projects/narrative.ts";
import { read, readL10n, readL10nWithFallback } from "../../src/types/content.ts";

// Roadmap Track C 1: content validation. Anything rendered must have a verified source in
// at least one locale, and an unverified slot must read as undefined (PRD 12).
test("every project has a verified description in at least one locale", () => {
  for (const project of projects) {
    const anyVerified =
      read(project.description.en) !== undefined ||
      read(project.description.id) !== undefined;
    assert.ok(anyVerified, `${project.slug} has no verified description`);
  }
});

test("read hides draft values and readL10nWithFallback picks the verified locale", () => {
  const field = {
    en: { status: "verified" as const, value: "English" },
    id: { status: "draft" as const, value: "" },
  };
  assert.equal(read(field.id), undefined);
  assert.equal(readL10n(field, "id"), undefined);
  assert.equal(readL10n(field, "en"), "English");
  assert.equal(readL10nWithFallback(field, "id"), "English");
  assert.equal(readL10nWithFallback(field, "en"), "English");
});

test("case-study narrative slots are empty, so the sections are omitted", () => {
  for (const project of projects) {
    const narrative = narrativeFor(project.slug);
    for (const [section, field] of Object.entries(narrative)) {
      const verified =
        read(field!.en) !== undefined || read(field!.id) !== undefined;
      assert.ok(verified, `${project.slug}.${section} holds unverified text`);
    }
  }
  // At the D5 freeze nothing narrative is approved, so no section may render.
  for (const project of projects) {
    assert.deepEqual(Object.keys(narrativeFor(project.slug)), []);
  }
});
