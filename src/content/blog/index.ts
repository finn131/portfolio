// Blog registry. Reads the .id.md files under src/content/blog at build time, so every post is
// statically generated and nothing is fetched at runtime.
//
// The posts are Indonesian only for now (the source articles were written in Indonesian). Both
// locales can read them: /en/blog renders the same list with an "ID" language marker rather than
// an empty page, the same fallback the project descriptions use.
//
// status: draft posts are skipped entirely (not listed, not routed, not in the sitemap), which
// is the same rule src/types/content.ts applies to verified/draft content.

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import matter from "gray-matter";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeSlug from "rehype-slug";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypeHighlight from "rehype-highlight";
import rehypeStringify from "rehype-stringify";

export type BlogPost = {
  slug: string;
  title: string;
  description: string;
  date: string;
  category: string;
  tags: string[];
  locale: "id";
  status: "verified" | "draft";
  body: string;
  // Estimated minutes to read, from the word count at ~200 wpm. Derived from the text itself,
  // not authored, so it cannot disagree with the article.
  readingMinutes: number;
};

// A rendered block: either a markdown chunk or one of the directive blocks the converter emits.
export type BlogBlock =
  | { type: "markdown"; html: string }
  | { type: "callout"; title: string; html: string }
  | { type: "cards"; items: Array<{ title: string; html: string }> };

const BLOG_DIR = join(process.cwd(), "src/content/blog");

function readAll(): BlogPost[] {
  let files: string[] = [];
  try {
    files = readdirSync(BLOG_DIR).filter((f) => f.endsWith(".md"));
  } catch {
    return [];
  }

  return files.map((file) => {
    const raw = readFileSync(join(BLOG_DIR, file), "utf8");
    const { data, content } = matter(raw);
    const body = content.trim();
    return {
      slug: String(data.slug ?? file.replace(/\.id\.md$/, "")),
      title: String(data.title ?? ""),
      description: String(data.description ?? ""),
      date: String(data.date ?? statDate(file)),
      category: String(data.category ?? ""),
      tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
      locale: "id" as const,
      status: data.status === "draft" ? "draft" : "verified",
      body,
      readingMinutes: estimateReadingMinutes(body),
    };
  });
}

// ~200 words per minute, minimum 1. Counts plain words only: code fences, tables, and directive
// lines are stripped first so a long code sample does not inflate the estimate.
function estimateReadingMinutes(body: string): number {
  const text = body
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/^:::.*$/gm, " ")
    .replace(/^\|.*\|$/gm, " ")
    .replace(/[#>*_`~\-]/g, " ");
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

// Date comes from the file's modification time when the frontmatter has none. The articles were
// exported without dates, and mtime is the one timestamp that exists without inventing one.
function statDate(file: string): string {
  try {
    return statSync(join(BLOG_DIR, file)).mtime.toISOString().slice(0, 10);
  } catch {
    return "";
  }
}

const all = readAll().filter((p) => p.status === "verified");
all.sort((a, b) => (a.date < b.date ? 1 : -1));

export function getAllPosts(): BlogPost[] {
  return all;
}

export function getPost(slug: string): BlogPost | undefined {
  return all.find((p) => p.slug === slug);
}

export function getSlugs(): string[] {
  return all.map((p) => p.slug);
}

async function mdToHtml(md: string): Promise<string> {
  if (!md.trim()) return "";
  const file = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype, { allowDangerousHtml: false })
    .use(rehypeSlug)
    .use(rehypeAutolinkHeadings, {
      behavior: "wrap",
      properties: { className: ["heading-anchor"] },
    })
    // Server-side only: the highlighted HTML is emitted at build time, so highlight.js never
    // ships to the client. Unknown languages are left as plain text rather than throwing.
    .use(rehypeHighlight, { detect: false, plainText: ["text"] })
    .use(scrollableFocusable)
    .use(rehypeStringify)
    .process(md);
  return String(file);
}

// Code blocks and tables scroll horizontally. A keyboard visitor cannot scroll an element that
// is not focusable, which is exactly what axe's scrollable-region-focusable flags. Making them
// focusable fixes the a11y rule and is the right behaviour anyway.
function scrollableFocusable() {
  return (tree: import("hast").Root) => {
    const walk = (node: import("hast").RootContent | import("hast").Root) => {
      if ("tagName" in node && (node.tagName === "pre" || node.tagName === "table")) {
        node.properties = {
          ...node.properties,
          tabIndex: 0,
          role: "region",
          "aria-label": node.tagName === "pre" ? "Kode" : "Tabel",
        };
      }
      if ("children" in node) {
        for (const child of node.children) walk(child as never);
      }
    };
    walk(tree);
  };
}

// Split a body into markdown chunks and directive blocks.
//
// The converter writes directives as fenced lines:
//   :::callout TITLE
//   ...markdown...
//   :::
//   :::cards
//   :::card TITLE
//   ...markdown...
//   :::
//   :::card TITLE
//   ...
//   :::
//   :::
//
// Directives cannot be emitted as raw HTML inside the markdown stream: remark ends an HTML block
// at the first blank line, so the markdown inside would fall out of the wrapper. Splitting the
// stream instead lets each chunk be rendered by the markdown pipeline on its own and the
// directive rendered as a React component.
export function parseBlocks(body: string): Array<
  | { kind: "markdown"; text: string }
  | { kind: "callout"; title: string; text: string }
  | { kind: "cards"; items: Array<{ title: string; text: string }> }
> {
  const lines = body.split("\n");
  const blocks: Array<
    | { kind: "markdown"; text: string }
    | { kind: "callout"; title: string; text: string }
    | { kind: "cards"; items: Array<{ title: string; text: string }> }
  > = [];
  let md: string[] = [];
  let i = 0;

  const flushMd = () => {
    const text = md.join("\n").trim();
    if (text) blocks.push({ kind: "markdown", text });
    md = [];
  };

  while (i < lines.length) {
    const line = lines[i];
    const callout = line.match(/^:::callout(?:\s+(.*))?$/);
    const cards = line.match(/^:::cards\s*$/);
    if (callout) {
      flushMd();
      const title = (callout[1] ?? "").trim();
      i++;
      const inner: string[] = [];
      while (i < lines.length && lines[i].trim() !== ":::") {
        inner.push(lines[i]);
        i++;
      }
      i++; // closing :::
      blocks.push({ kind: "callout", title, text: inner.join("\n").trim() });
      continue;
    }
    if (cards) {
      flushMd();
      i++;
      const items: Array<{ title: string; text: string }> = [];
      while (i < lines.length && lines[i].trim() !== ":::") {
        const card = lines[i].match(/^:::card(?:\s+(.*))?$/);
        if (card) {
          const title = (card[1] ?? "").trim();
          i++;
          const inner: string[] = [];
          while (i < lines.length && lines[i].trim() !== ":::") {
            inner.push(lines[i]);
            i++;
          }
          i++; // closing item :::
          items.push({ title, text: inner.join("\n").trim() });
        } else {
          i++;
        }
      }
      i++; // closing cards :::
      blocks.push({ kind: "cards", items });
      continue;
    }
    md.push(line);
    i++;
  }
  flushMd();
  return blocks;
}

// Render a post body into blocks of HTML + directive data. Call once per post at build time.
export async function renderPost(body: string): Promise<BlogBlock[]> {
  const parsed = parseBlocks(body);
  const out: BlogBlock[] = [];
  for (const b of parsed) {
    if (b.kind === "markdown") {
      out.push({ type: "markdown", html: await mdToHtml(b.text) });
    } else if (b.kind === "callout") {
      out.push({ type: "callout", title: b.title, html: await mdToHtml(b.text) });
    } else {
      const items = await Promise.all(
        b.items.map(async (it) => ({ title: it.title, html: await mdToHtml(it.text) })),
      );
      out.push({ type: "cards", items });
    }
  }
  return out;
}
