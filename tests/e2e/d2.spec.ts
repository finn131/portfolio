import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";

const axeSource = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");

type AxeResult = {
  violations: Array<{ id: string; nodes: unknown[] }>;
};

async function runAxe(page: import("@playwright/test").Page): Promise<AxeResult> {
  await page.addScriptTag({ content: axeSource });
  // axe.min.js is injected into the page, so it is reached through the window object.
  return page.evaluate(async () => {
    const axe = (window as Window & { axe?: { run: (root: Document, options: unknown) => Promise<AxeResult> } }).axe;
    if (!axe) throw new Error("axe was not injected");
    return axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag22aa"] },
    });
  });
}

test("language switch preserves the current page", async ({ page }) => {
  await page.goto("/en");
  await page.getByRole("button", { name: /switch language/i }).click();
  await expect(page).toHaveURL(/\/id$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "id");
});

test("language preference persists across a reload", async ({ page }) => {
  await page.goto("/en");
  await page.getByRole("button", { name: /switch language/i }).click();
  await expect(page).toHaveURL(/\/id$/);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "id");
});

test("language switch preserves a query string", async ({ page }) => {
  await page.goto("/en?ref=roadmap");
  await page.getByRole("button", { name: /switch language/i }).click();
  await expect(page).toHaveURL("/id?ref=roadmap");
});

test("skip link is the first focus target", async ({ page }) => {
  await page.goto("/en");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: /skip to content/i });
  await expect(skip).toBeVisible();
  await skip.click();
  await expect(page).toHaveURL(/#main$/);
});

test("header controls are keyboard reachable with visible focus", async ({ page }) => {
  await page.goto("/en");
  const controls = page.locator("header a, header button");
  const count = await controls.count();
  expect(count).toBeGreaterThan(2);

  for (let i = 0; i < count; i++) {
    await page.keyboard.press("Tab");
    const focused = page.locator(":focus");
    await expect(focused).toBeVisible();
    const outline = await focused.evaluate((el) =>
      getComputedStyle(el).outlineColor,
    );
    expect(outline).not.toBe("rgb(0, 0, 0)");
  }
});

test("heading order is sequential", async ({ page }) => {
  await page.goto("/en");
  const levels = await page
    .locator("h1, h2, h3, h4, h5, h6")
    .evaluateAll((nodes) => nodes.map((n) => Number(n.tagName.slice(1))));
  expect(levels[0]).toBe(1);
  expect(levels.length).toBeGreaterThan(1);
  levels.slice(1).forEach((level, i) => {
    expect(level - levels[i]).toBeLessThanOrEqual(1);
  });
});

test("unverified contact destinations are absent", async ({ page }) => {
  await page.goto("/en");
  // Verified links appear in both the contact section and the footer (PRD 2.2).
  await expect(page.locator("#contact").getByRole("link", { name: /github/i })).toBeVisible();
  await expect(page.locator("#contact").getByRole("link", { name: /buktikarya/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /linkedin/i })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /^email$/i })).toHaveCount(0);
});

test("overlay menu works on desktop and moves focus into it", async ({ page }) => {
  await page.goto("/en");
  const trigger = page.getByRole("button", { name: /open menu/i });
  await expect(trigger).toBeVisible();
  await trigger.click();

  const menu = page.locator("#site-menu");
  await expect(menu).toHaveAttribute("aria-hidden", "false");
  await expect(page.locator("#site-menu a:focus")).toHaveText(/Home/i);

  await page.keyboard.press("Tab");
  await expect(page.locator("#site-menu a:focus")).toHaveText(/Projects/i);
});

test("no accessibility violations on either locale", async ({ page }) => {
  for (const locale of ["en", "id"]) {
    await page.goto(`/${locale}`);
    const results = await runAxe(page);
    const violations = results.violations.map((v) => `${v.id} (${v.nodes.length})`);
    expect(violations, `axe violations on /${locale}`).toEqual([]);
  }
});

test.describe("mobile", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("menu opens, navigates, and closes without hover", async ({ page }) => {
    await page.goto("/en");
    const trigger = page.getByRole("button", { name: /open menu/i });
    await expect(trigger).toBeVisible();
    await trigger.click();

    const menu = page.locator("#site-menu");
    await expect(menu).toHaveAttribute("aria-hidden", "false");
    const link = menu.getByRole("link", { name: /contact/i });
    await expect(link).toBeVisible();
    await link.click();
    await expect(menu).toHaveAttribute("aria-hidden", "true");
  });

  test("Escape closes the menu and returns focus control", async ({ page }) => {
    await page.goto("/en");
    const trigger = page.getByRole("button", { name: /open menu/i });
    await trigger.click();
    await expect(page.locator("#site-menu")).toHaveAttribute("aria-hidden", "false");
    await page.keyboard.press("Escape");
    await expect(page.locator("#site-menu")).toHaveAttribute("aria-hidden", "true");
    // Closed menu links are not reachable by keyboard.
    await expect(
      page.locator("#site-menu a[tabindex='-1']"),
    ).toHaveCount(await page.locator("#site-menu a").count());
  });

  test("no accessibility violations at 390px", async ({ page }) => {
    await page.goto("/id");
    const results = await runAxe(page);
    expect(results.violations.map((v) => v.id)).toEqual([]);
  });
});
