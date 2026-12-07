// Lighthouse gate helper for P0. Not a test file: run manually with
//   node tests/perf-check.mjs [url...]
// after `npm run build && npm run start -- -p 3111`.
//
// Why a script and not a Playwright test: Lighthouse needs its own Chrome launch and a
// cold server, so it is a gate run, not a per-commit suite member. Thresholds come from
// roadmap 6.1.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const BASE = process.env.LH_BASE ?? "http://127.0.0.1:3111";
const CHROME =
  process.env.CHROME_PATH ??
  "/home/nyxx/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";

const paths = process.argv.slice(2).length
  ? process.argv.slice(2)
  : ["/en", "/id", "/en/projects/heavydesk", "/id/projects/cybercode"];

const floors = {
  performance: { mobile: 80, desktop: 85 },
  accessibility: { mobile: 100, desktop: 100 },
  seo: { mobile: 100, desktop: 100 },
};

let failures = 0;

for (const path of paths) {
  for (const preset of ["default", "desktop"]) {
    const out = `/tmp/opencode/lh/p0_${path.replace(/[^a-z0-9]+/gi, "_")}_${preset}.json`;
    const args = [
      `${BASE}${path}`,
      "--output=json",
      `--output-path=${out}`,
      `--chrome-flags=${"--headless=new --no-sandbox --disable-dev-shm-usage"}`,
      "--only-categories=performance,accessibility,seo",
      "--quiet",
    ];
    if (preset === "desktop") args.push("--preset=desktop");

    try {
      execFileSync("npx", ["lighthouse", ...args], {
        env: { ...process.env, CHROME_PATH: CHROME },
        stdio: "ignore",
        timeout: 180000,
      });
    } catch {
      console.log(`FAIL  ${preset.padEnd(7)} ${path}  (lighthouse errored)`);
      failures += 1;
      continue;
    }

    const report = JSON.parse(readFileSync(out, "utf8"));
    const audits = report.audits;
    const scores = {
      performance: Math.round(report.categories.performance.score * 100),
      accessibility: Math.round(report.categories.accessibility.score * 100),
      seo: Math.round(report.categories.seo.score * 100),
    };
    const lcp = Math.round(audits["largest-contentful-paint"].numericValue);
    const cls = audits["cumulative-layout-shift"].numericValue;
    const tbt = Math.round(audits["total-blocking-time"].numericValue);

    const problems = Object.entries(scores).filter(
      ([key, value]) => value < floors[key][preset === "desktop" ? "desktop" : "mobile"],
    );
    if (lcp > 1000) problems.push(["LCP", lcp]);
    if (cls > 0) problems.push(["CLS", cls]);

    const ok = problems.length === 0;
    if (!ok) failures += 1;
    console.log(
      `${ok ? "PASS " : "FAIL "} ${preset.padEnd(7)} ${path.padEnd(28)} ` +
        `perf ${scores.performance} a11y ${scores.accessibility} seo ${scores.seo} ` +
        `LCP ${lcp}ms CLS ${cls} TBT ${tbt}ms` +
        (ok ? "" : `  < ${problems.map(([k, v]) => `${k}=${v}`).join(", ")}`),
    );
  }
}

console.log(failures === 0 ? "\nAll Lighthouse gates pass." : `\n${failures} gate(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
