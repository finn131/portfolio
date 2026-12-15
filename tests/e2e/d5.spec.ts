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

const slugs = [
  "atlas-homeserver",
  "heavydesk",
  "labkeu-pentest",
  "cybercode",
] as const;

const names: Record<(typeof slugs)[number], string> = {
  "atlas-homeserver": "Atlas Homeserver",
  heavydesk: "HeavyDesk",
  "labkeu-pentest": "LabKeu Pentest",
  cybercode: "Cybercode",
};

const locales = ["en", "id"] as const;

// Exit gate: four project pages exist in both locales, direct URL and refresh work.
test("all four case studies resolve in both locales", async ({ page }) => {
  for (const locale of locales) {
    for (const slug of slugs) {
      const response = await page.goto(`/${locale}/projects/${slug}`);
      expect(response?.status(), `${slug} in ${locale}`).toBe(200);
      await expect(page.locator("h1")).toHaveText(names[slug]);
      await page.reload();
      await expect(page.locator("h1")).toHaveText(names[slug]);
    }
  }
});

// PRD 12 / roadmap 2.4: an unverified section is omitted, never labelled as pending.
// The narrative slots are now filled from the repositories, so this checks the two rules that
// still hold: no placeholder copy anywhere, and a section without repository evidence stays
// omitted rather than padded (atlas-homeserver has no results chapter).
test("no placeholder copy, and sections without evidence stay omitted", async ({
  page,
  request,
}) => {
  for (const locale of locales) {
    for (const slug of slugs) {
      const body = await (await request.get(`/${locale}/projects/${slug}`)).text();
      expect(body, `${slug} placeholder`).not.toMatch(
        /pending|placeholder|TBA|lorem ipsum|menunggu verifikasi|coming soon/i,
      );
      await page.goto(`/${locale}/projects/${slug}`);
      for (const id of ["problem", "architecture", "development", "challenges", "results"]) {
        const expected = slug === "atlas-homeserver" && id === "results" ? 0 : 1;
        await expect(page.locator(`#${id}`), `${slug}/${locale} #${id}`).toHaveCount(expected);
      }
    }
  }
});

test("verified sections render: overview, tech stack, links, next project", async ({
  page,
}) => {
  await page.goto("/en/projects/heavydesk");
  for (const id of ["overview", "techstack", "links", "next-project"]) {
    await expect(page.locator(`#${id}`)).toHaveCount(1);
  }
  await expect(page.locator("#overview p")).not.toBeEmpty();
  // Next project wraps the curated cycle: HeavyDesk -> LabKeu Pentest.
  // The whole closing plate is one link, so the anchor is the plate and the h3 sits inside it.
  await expect(page.locator("#next-project a")).toContainText("LabKeu Pentest");
  await expect(page.locator("#next-project a")).toHaveAttribute("href", "/en/projects/labkeu-pentest");
});

test("Cybercode is presented as a fork with upstream attribution", async ({ page }) => {
  await page.goto("/en/projects/cybercode");
  const card = page.locator("#techstack .rounded-xl").filter({ hasText: /fork/i });
  await expect(card).toContainText("anomalyco/opencode");
  await expect(card).toContainText("MIT");
  // Only finn131-authored commits are itemised (roadmap 2.4 evidence rule).
  expect(await card.locator("code").count()).toBeGreaterThanOrEqual(10);
  const upstream = card.locator('a[href="https://github.com/anomalyco/opencode"]');
  await expect(upstream).toHaveCount(1);
  await expect(upstream).toHaveAttribute("rel", "noopener noreferrer");
});

test("project-to-project navigation works with browser back and forward", async ({
  page,
}) => {
  await page.goto("/id/projects/atlas-homeserver");
  await page.locator("#next-project a").first().click();
  await expect(page).toHaveURL("/id/projects/heavydesk");
  await page.goBack();
  await expect(page).toHaveURL("/id/projects/atlas-homeserver");
  await expect(page.locator("html")).toHaveAttribute("lang", "id");
  await page.goForward();
  await expect(page).toHaveURL("/id/projects/heavydesk");
});

test("the language switch keeps the case study slug", async ({ page }) => {
  await page.goto("/en/projects/labkeu-pentest");
  await page.getByRole("link", { name: /switch language/i }).click();
  await expect(page).toHaveURL("/id/projects/labkeu-pentest");
  await expect(page.locator("html")).toHaveAttribute("lang", "id");
});

test("canonical, hreflang, and localized Open Graph are emitted", async ({ request }) => {
  for (const slug of slugs) {
    for (const locale of locales) {
      const html = await (await request.get(`/${locale}/projects/${slug}`)).text();
      const canonical = `https://eduardus-defino.vercel.app/${locale}/projects/${slug}`;
      expect(html, `${slug} canonical`).toContain(
        `rel="canonical" href="${canonical}"`,
      );
      for (const alt of locales) {
        expect(html).toContain(
          `hrefLang="${alt}" href="https://eduardus-defino.vercel.app/${alt}/projects/${slug}"`,
        );
      }
      expect(html).toContain('hrefLang="x-default"');
      expect(html).toContain(
        `property="og:url" content="${canonical}"`,
      );
      expect(html).toContain(`property="og:locale" content="${locale}"`);
    }
  }
});

test("sitemap lists every page and robots points at it", async ({ request }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("<urlset");
  for (const locale of locales) {
    expect(sitemap).toContain(`https://eduardus-defino.vercel.app/${locale}<`);
    for (const slug of slugs) {
      expect(sitemap, `${locale}/${slug}`).toContain(
        `https://eduardus-defino.vercel.app/${locale}/projects/${slug}<`,
      );
    }
  }
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Allow: /");
  expect(robots).toContain("Sitemap: https://eduardus-defino.vercel.app/sitemap.xml");
});

test("security headers are present on production-mode responses", async ({ request }) => {
  const response = await request.get("/en");
  const headers = response.headers();
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["permissions-policy"]).toContain("geolocation=()");
  expect(headers["strict-transport-security"]).toContain("max-age=63072000");
  const csp = headers["content-security-policy"] ?? "";
  for (const directive of [
    "default-src 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ]) {
    expect(csp, `missing ${directive}`).toContain(directive);
  }
  expect(csp, "'unsafe-eval' is not needed").not.toContain("unsafe-eval");
});

test("unknown slug and unknown locale render the branded 404", async ({ page }) => {
  for (const path of ["/en/projects/does-not-exist", "/de", "/en/projects/"]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/not found/i);
  }
});

test("structured data is emitted and parseable", async ({ request }) => {
  const home = await (await request.get("/en")).text();
  const project = await (await request.get("/en/projects/heavydesk")).text();

  const homeBlock = home.match(
    /<script type="application\/ld\+json">([\s\S]*?)<\/script>/,
  );
  expect(homeBlock, "homepage JSON-LD").not.toBeNull();
  const person = JSON.parse(homeBlock![1]);
  const types = person["@graph"].map((n: { "@type": string }) => n["@type"]);
  expect(types).toEqual(expect.arrayContaining(["Person", "WebSite"]));
  expect(person["@graph"][0].sameAs).toContain("https://github.com/finn131");
  // Job title, location, education: unverified, so they must not appear.
  expect(homeBlock![1]).not.toMatch(/jobTitle|alumniOf|knowsAbout|totalItems/);

  const projectBlock = project.match(
    /<script type="application\/ld\+json">([\s\S]*?)<\/script>/,
  );
  expect(projectBlock, "case study JSON-LD").not.toBeNull();
  const code = JSON.parse(projectBlock![1]);
  expect(code["@type"]).toBe("SoftwareSourceCode");
  expect(code.codeRepository).toBe("https://github.com/finn131/heavydesk");
});

test("no accessibility violations on a case study in both locales", async ({ page }) => {
  for (const locale of locales) {
    await page.goto(`/${locale}/projects/cybercode`);
    const results = await runAxe(page);
    const violations = results.violations.map((v) => `${v.id} (${v.nodes.length})`);
    expect(violations, `axe on /${locale}/projects/cybercode`).toEqual([]);
  }
});

test("heading order is sequential on a case study", async ({ page }) => {
  await page.goto("/en/projects/cybercode");
  const levels = await page
    .locator("h1, h2, h3, h4")
    .evaluateAll((nodes) => nodes.map((n) => Number(n.tagName.slice(1))));
  expect(levels[0]).toBe(1);
  for (let i = 1; i < levels.length; i++) {
    expect(levels[i] - levels[i - 1], `jump from h${levels[i - 1]} to h${levels[i]}`).toBeLessThanOrEqual(
      1,
    );
  }
});

test("reduced motion and no-WebGL render no canvas on the homepage", async ({
  browser,
}) => {
  const cases = [
    { label: "reduced motion", reducedMotion: "reduce" as const, blockWebGL: false },
    { label: "no WebGL", reducedMotion: "no-preference" as const, blockWebGL: true },
  ];
  for (const testCase of cases) {
    const context = await browser.newContext({ reducedMotion: testCase.reducedMotion });
    if (testCase.blockWebGL) {
      await context.addInitScript(() => {
        const fail = () => null;
        Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
          value: fail,
          writable: true,
        });
      });
    }
    const page = await context.newPage();
    await page.goto("/en");
    await page.waitForTimeout(400);
    expect(await page.locator("canvas").count(), testCase.label).toBe(0);
    await expect(page.locator("#home h1")).toBeVisible();
    await context.close();
  }
});

test("WebGL desktop renders the hero object", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator("#home canvas")).toHaveCount(1, { timeout: 15000 });
});

// PRD 14.1 tier: phone viewports and touch pointers never load three.js.
test("phone viewport renders no canvas and loads no three.js chunk", async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const chunkUrls: string[] = [];
  context.on("response", (response) => chunkUrls.push(response.url()));
  const page = await context.newPage();
  await page.goto("/en");
  await page.waitForTimeout(600);
  expect(await page.locator("canvas").count()).toBe(0);
  expect(await page.locator("#home h1").isVisible()).toBe(true);
  const threeChunk = chunkUrls.find((url) => /hero-object|three/.test(url));
  expect(threeChunk, `three.js was requested: ${threeChunk}`).toBeUndefined();
  await context.close();
});
