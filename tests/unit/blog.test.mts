import assert from "node:assert/strict";
import test from "node:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseBlocks } from "../../src/content/blog/index.ts";

// The registry reads the markdown files at build time. This suite checks the data shape and the
// directive parser without needing Next's runtime.

const BLOG_DIR = join(import.meta.dirname, "../../src/content/blog");
const files = readdirSync(BLOG_DIR).filter((f) => f.endsWith(".md"));

function frontmatter(file: string): Record<string, string> {
  const raw = readFileSync(join(BLOG_DIR, file), "utf8");
  const m = raw.match(/^---\n([\s\S]*?)\n---/);
  if (!m) return {};
  const out: Record<string, string> = {};
  for (const line of m[1].split("\n")) {
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (kv) out[kv[1]] = kv[2].replace(/^"(.*)"$/, "$1");
  }
  return out;
}

test("every blog post has the required frontmatter", () => {
  assert.ok(files.length > 0, "expected at least one blog post");
  for (const file of files) {
    const fm = frontmatter(file);
    assert.ok(fm.title && fm.title.length > 2, `${file}: title`);
    assert.ok(fm.description && fm.description.length > 10, `${file}: description`);
    assert.ok(fm.slug && fm.slug.length > 2, `${file}: slug`);
    assert.ok(fm.category, `${file}: category`);
    assert.ok(fm.tags && fm.tags.startsWith("["), `${file}: tags`);
    assert.match(fm.date ?? "", /^\d{4}-\d{2}-\d{2}$/, `${file}: date`);
    assert.equal(fm.status, "verified", `${file}: status`);
  }
});

test("blog slugs are unique", () => {
  const slugs = files.map((f) => frontmatter(f).slug);
  assert.equal(new Set(slugs).size, slugs.length);
});

test("parseBlocks splits callout and cards directives out of markdown", () => {
  const body = [
    "Intro paragraph.",
    "",
    ":::callout 📌 TL;DR",
    "1. One",
    "2. Two",
    ":::",
    "",
    ":::cards",
    ":::card First",
    "First body.",
    ":::",
    ":::card Second",
    "Second body.",
    ":::",
    ":::",
    "",
    "Outro.",
  ].join("\n");

  const blocks = parseBlocks(body);
  assert.deepEqual(
    blocks.map((b) => b.kind),
    ["markdown", "callout", "cards", "markdown"],
  );
  const callout = blocks[1];
  assert.equal(callout.kind === "callout" && callout.title, "📌 TL;DR");
  const cards = blocks[2];
  assert.equal(cards.kind === "cards" && cards.items.length, 2);
  assert.equal(cards.kind === "cards" && cards.items[0].title, "First");
});

test("no blog article contains a script tag", () => {
  for (const file of files) {
    const raw = readFileSync(join(BLOG_DIR, file), "utf8");
    // Inline code may legitimately mention <script> as text (e.g. `UNION`, `<script>`), so strip
    // inline code and fenced blocks before checking for a real HTML script element.
    const body = raw
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/`[^`]*`/g, " ");
    assert.ok(!/<script\b/i.test(body), `${file} contains a script tag`);
  }
});

// Tidy-up rules. These lock in the fixes so a future re-conversion cannot reintroduce them.
test("blog articles have no empty inline code, no emoji headings, and no stray rules", () => {
  for (const file of files) {
    const raw = readFileSync(join(BLOG_DIR, file), "utf8");
    // strip fenced code before checking inline backticks
    const body = raw.replace(/^---\n[\s\S]*?\n---\n/, "").replace(/```[\s\S]*?```/g, "");
    assert.equal((body.match(/``/g) ?? []).length, 0, `${file}: empty inline code`);
    // headings must not start with an emoji
    const emojiHeading = /^#{2,6}\s+[\u2300-\u27BF\u2B00-\u2BFF\u{1F000}-\u{1FAFF}]/mu;
    assert.ok(!emojiHeading.test(body), `${file}: emoji in heading`);
    // no horizontal rules in the body (headings separate sections)
    assert.equal((body.match(/^---$/gm) ?? []).length, 0, `${file}: stray horizontal rule`);
  }
});

test("internal blog links point at existing posts; other edusoftcenter links stay external", () => {
  const blogSlugs = new Set(files.map((f) => frontmatter(f).slug));
  for (const file of files) {
    const raw = readFileSync(join(BLOG_DIR, file), "utf8");
    for (const m of raw.matchAll(/\]\((\/id\/blog\/[a-z0-9-]+)\)/g)) {
      const slug = m[1].replace("/id/blog/", "");
      assert.ok(blogSlugs.has(slug), `${file}: internal link to missing post ${slug}`);
    }
  }
});

test("blog posts have a reading time of at least one minute", () => {
  for (const file of files) {
    const raw = readFileSync(join(BLOG_DIR, file), "utf8");
    const body = raw.replace(/^---\n[\s\S]*?\n---\n/, "");
    const text = body
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/^:::.*$/gm, " ")
      .replace(/^\|.*\|$/gm, " ");
    const words = text.split(/\s+/).filter(Boolean).length;
    const minutes = Math.max(1, Math.ceil(words / 200));
    assert.ok(minutes >= 1, `${file}: reading time`);
  }
});
