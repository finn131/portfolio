import assert from "node:assert/strict";
import test from "node:test";
import { isLocale, otherLocale, pathFor } from "../../src/lib/i18n.ts";

test("pathFor replaces the locale segment and keeps the rest", () => {
  assert.equal(pathFor("en", "/id/projects/heavydesk"), "/en/projects/heavydesk");
  assert.equal(pathFor("id", "/en"), "/id");
  assert.equal(pathFor("en", "/id#contact"), "/en#contact");
  assert.equal(pathFor("id", "/en?utm=x"), "/id?utm=x");
});

test("pathFor prepends a locale when the path has none", () => {
  assert.equal(pathFor("en", "/"), "/en");
  assert.equal(pathFor("id", "/projects"), "/id/projects");
});

test("locale guards reject anything else", () => {
  assert.equal(isLocale("en"), true);
  assert.equal(isLocale("id"), true);
  assert.equal(isLocale("de"), false);
  assert.equal(isLocale(undefined), false);
  assert.equal(otherLocale("en"), "id");
  assert.equal(otherLocale("id"), "en");
});
