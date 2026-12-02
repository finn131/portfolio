// Manual visual check helper: `node tests/screenshots.mts` against a running server.
import { chromium } from "@playwright/test";

const base = "http://localhost:3111";
const out = "/tmp/opencode";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

await page.goto(`${base}/en`);
await page.screenshot({ path: `${out}/d2-home.png`, fullPage: true });

await page.setViewportSize({ width: 390, height: 844 });
await page.goto(`${base}/id`);
await page.getByRole("button", { name: /buka menu/i }).click();
await page.screenshot({ path: `${out}/d2-mobile-menu.png` });

await browser.close();
console.log("screenshots written");
