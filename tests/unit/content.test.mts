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

// Every narrative slot that exists must carry a verified value: a slot with no verified locale
// would render nothing while pretending to be content (PRD 12). Verified text must also be
// non-empty - a blank string behind "verified" is worse than an omitted section.
test("every narrative slot is verified and non-empty", () => {
  for (const project of projects) {
    const narrative = narrativeFor(project.slug);
    for (const [section, field] of Object.entries(narrative)) {
      const verified =
        read(field!.en) !== undefined || read(field!.id) !== undefined;
      assert.ok(verified, `${project.slug}.${section} holds unverified text`);
      for (const locale of ["en", "id"] as const) {
        const value = read(field![locale]);
        if (value !== undefined) {
          assert.ok(value.trim().length > 0, `${project.slug}.${section}.${locale} is empty`);
        }
      }
    }
  }
});

// The content set is deliberately uneven: a project with no supporting evidence for a section
// omits it rather than padding it. atlas-homeserver has no results chapter because its repo
// carries no benchmark or outcome figure to cite; the other three do.
test("sections without repository evidence stay omitted", () => {
  assert.equal(narrativeFor("atlas-homeserver").results, undefined);
  for (const slug of ["heavydesk", "labkeu-pentest", "cybercode"] as const) {
    assert.ok(narrativeFor(slug).results, `${slug} should have a results chapter`);
  }
  for (const project of projects) {
    assert.ok(narrativeFor(project.slug).problem, `${project.slug} should have a problem chapter`);
  }
});
