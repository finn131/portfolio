import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";

const axeSource = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");

type AxeResult = { violations: Array<{ id: string; nodes: unknown[] }> };

async function runAxe(page: import("@playwright/test").Page): Promise<AxeResult> {
  await page.addScriptTag({ content: axeSource });
  return page.evaluate(async () => {
    const axe = (
      window as Window & {
        axe?: { run: (root: Document, options: unknown) => Promise<AxeResult> };
      }
    ).axe;
    if (!axe) throw new Error("axe was not injected");
    return axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag22aa"] },
    });
  });
}

const SLUG = "sql-injection-auth-bypass-dump-tabel";

test("blog index renders in both locales", async ({ page }) => {
  for (const locale of ["en", "id"]) {
    await page.goto(`/${locale}/blog`);
    await expect(page.locator("h1")).toHaveText("Blog");
    await expect(page.locator("article h2").first()).toBeVisible();
  }
});

test("blog post renders with prose, callout, code and table", async ({ page }) => {
  await page.goto(`/id/blog/${SLUG}`);
  await expect(page.locator("h1")).toContainText("SQL Injection");
  await expect(page.locator(".blog-callout").first()).toBeVisible();
  await expect(page.locator(".prose-blog pre").first()).toBeVisible();
  await expect(page.locator(".prose-blog table").first()).toBeVisible();
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(1);
});

test("english route falls back to the indonesian article with a language marker", async ({
  page,
}) => {
  await page.goto(`/en/blog/${SLUG}`);
  await expect(page.locator("h1")).toContainText("SQL Injection");
  await expect(page.locator("text=ID").first()).toBeVisible();
});

test("unknown blog slug is a 404", async ({ request }) => {
  const res = await request.get("/id/blog/does-not-exist");
  expect(res.status()).toBe(404);
});

test("blog pages have no accessibility violations", async ({ page }) => {
  for (const url of ["/id/blog", `/id/blog/${SLUG}`, "/en/blog"]) {
    await page.goto(url);
    const results = await runAxe(page);
    const violations = results.violations.map((v) => `${v.id} (${v.nodes.length})`);
    expect(violations, `axe on ${url}`).toEqual([]);
  }
});

test("sitemap lists blog index and posts", async ({ request }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("https://eduardus-defino.vercel.app/en/blog<");
  expect(sitemap).toContain("https://eduardus-defino.vercel.app/id/blog<");
  expect(sitemap).toContain(`https://eduardus-defino.vercel.app/id/blog/${SLUG}<`);
});
