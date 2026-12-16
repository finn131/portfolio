import { expect, test } from "@playwright/test";

// Homepage requirements checked as gates: exactly four featured cards, both locales,
// verified content only, and GitHub metadata present without a token.
test("exactly four featured project cards render", async ({ page }) => {
  for (const locale of ["en", "id"]) {
    await page.goto(`/${locale}`);
    const cards = page.locator("#projects li");
    await expect(cards).toHaveCount(4);
  }
});

test("featured card order is curated, not recency", async ({ page }) => {
  await page.goto("/en");
  const names = await page
    .locator("#projects li h3 a")
    .evaluateAll((nodes) => nodes.map((n) => n.textContent?.trim()));
  expect(names).toEqual([
    "Atlas Homeserver",
    "HeavyDesk",
    "LabKeu Pentest",
    "Cybercode",
  ]);
});

test("GitHub metadata renders from the server without a token", async ({ page }) => {
  await page.goto("/en");
  const tags = await page
    .locator("#projects li span:has-text('Python'), #projects li span:has-text('TypeScript'), #projects li span:has-text('HTML')")
    .evaluateAll((nodes) => nodes.map((n) => n.textContent?.trim()));
  expect(tags).toEqual(expect.arrayContaining(["Python", "TypeScript", "HTML"]));
});

test("only HeavyDesk renders a demo link", async ({ page }) => {
  await page.goto("/en");
  const demos = page.locator("#projects a[target='_blank'][href*='heavydesk.vercel.app']");
  await expect(demos).toHaveCount(1);
  // Four GitHub links plus the one demo link; every external link is rel-protected.
  await expect(page.locator("#projects a[target='_blank']")).toHaveCount(5);
  await expect(page.locator("#projects a[rel='noopener noreferrer']")).toHaveCount(5);
});

test("each card links to its case study route", async ({ page }) => {
  await page.goto("/en");
  const hrefs = await page
    .locator("#projects li h3 a")
    .evaluateAll((nodes) => nodes.map((n) => (n as HTMLAnchorElement).getAttribute("href")));
  expect(hrefs).toEqual([
    "/en/projects/atlas-homeserver",
    "/en/projects/heavydesk",
    "/en/projects/labkeu-pentest",
    "/en/projects/cybercode",
  ]);
});

test("verified descriptions appear in both locales", async ({ page }) => {
  for (const locale of ["en", "id"]) {
    await page.goto(`/${locale}`);
    await expect(page.locator("#projects li p").first()).not.toBeEmpty();
  }
});

test("navigation lists exactly the rendered sections", async ({ page }) => {
  await page.goto("/en");
  const navText = await page.locator("header nav > ul").innerText();
  // Homepage sections come from config/sections; Blog is a route appended to the same list.
  expect(navText.replace(/\s+/g, " ").trim().toLowerCase()).toBe("home projects contact blog");

  const footerLinks = await page
    .locator("footer nav a")
    .evaluateAll((nodes) => nodes.map((n) => (n as HTMLAnchorElement).getAttribute("href")));
  expect(footerLinks).toEqual(["/en#home", "/en#projects", "/en#contact", "/en/blog"]);
});

test("unverified sections are absent from the homepage", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator("#about")).toHaveCount(0);
  await expect(page.locator("#skills")).toHaveCount(0);
  await expect(page.locator("#experience")).toHaveCount(0);
});
