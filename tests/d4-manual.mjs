import { chromium } from "@playwright/test";

const browser = await chromium.launch();

const page = await browser.newPage();
await page.goto("http://localhost:3111/en");
const canvas = await page.locator("section#home canvas").count();
console.log("canvas count:", canvas);

const page2 = await browser.newPage();
await page2.emulateMedia({ reducedMotion: "reduce" });
await page2.goto("http://localhost:3111/en");
const canvas2 = await page2.locator("section#home canvas").count();
const static2 = await page2.locator(".StaticHeroFallback").count();
console.log("reduced motion: canvas=", canvas2, "static=", static2);

const page3 = await browser.newPage();
await page3.addInitScript(() => {
  const orig = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function(type) {
    if (type && (type.includes("webgl") || type.includes("webgl2"))) return null;
    return orig.apply(this, arguments);
  };
});
await page3.goto("http://localhost:3111/en");
const canvas3 = await page3.locator("section#home canvas").count();
const static3 = await page3.locator(".StaticHeroFallback").count();
console.log("no webgl: canvas=", canvas3, "static=", static3);

await browser.close();
