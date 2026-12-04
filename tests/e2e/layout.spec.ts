import { expect, test } from "@playwright/test";

// The header has no fixed-width reservation: nav labels, the language switcher, and the
// menu trigger must not collide or clip at any supported width (PRD 18).
const headerBoxes = async (page: import("@playwright/test").Page) => {
  const boxes = await page.evaluate(() =>
    Array.from(
      document.querySelectorAll(
        "header nav > a, header nav > ul, header nav > div > a, header nav > div > button",
      ),
    )
      .map((el) => {
        const r = el.getBoundingClientRect();
        return {
          tag: el.tagName,
          x: Math.round(r.x),
          right: Math.round(r.right),
          width: Math.round(r.width),
        };
      })
      .filter((box) => box.width > 0)
      .sort((a, b) => a.x - b.x),
  );
  return boxes;
};

for (const width of [1440, 1280, 1024, 768]) {
  test(`header has no overlap or clipping at ${width}px`, async ({ page }) => {
    await page.goto("/en");
    const boxes = await headerBoxes(page);
    expect(boxes.length).toBeGreaterThanOrEqual(3);

    for (let i = 1; i < boxes.length; i++) {
      expect(
        boxes[i].x >= boxes[i - 1].right,
        `overlap between ${boxes[i - 1].tag} and ${boxes[i].tag}`,
      ).toBe(true);
    }

    const viewport = page.viewportSize()!;
    expect(boxes[0].x).toBeGreaterThanOrEqual(12);
    expect(boxes[boxes.length - 1].right).toBeLessThanOrEqual(viewport.width - 12);
  });
}

test("mobile header keeps the switcher and menu trigger, hides inline nav", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/en");
  const boxes = await headerBoxes(page);

  expect(boxes.filter((b) => b.tag === "UL")).toHaveLength(0);
  // One menu trigger, plus the brand link and the language switcher anchor.
  expect(boxes.filter((b) => b.tag === "BUTTON")).toHaveLength(1);
  expect(boxes.filter((b) => b.tag === "A")).toHaveLength(2);
  expect(boxes[boxes.length - 1].right).toBeLessThanOrEqual(378);
});

test("brand link carries the full name for assistive technology", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/id");
  const label = await page
    .locator("header nav > a")
    .getAttribute("aria-label");
  expect(label).toBe("Eduardus Defino Ananda Hutama");
});
