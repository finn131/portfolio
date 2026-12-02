import assert from "node:assert/strict";
import test from "node:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

// PRD 16.3 and roadmap 2.5: LabKeu internal hosts must never reach the published site.
// The rule is a pattern, not a denylist of specific addresses, so a new host cannot slip in.
const IPV4 = /\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/;

function filesIn(dir: string, acc: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) filesIn(path, acc);
    else if (/\.(ts|tsx|json|md)$/.test(entry.name)) acc.push(path);
  }
  return acc;
}

test("no IPv4 address appears anywhere under src/content", () => {
  const offenders: string[] = [];

  for (const file of filesIn(join(import.meta.dirname, "../../src/content"))) {
    const lines = readFileSync(file, "utf8").split("\n");
    lines.forEach((line, i) => {
      if (IPV4.test(line)) offenders.push(`${file}:${i + 1}`);
    });
  }

  assert.deepEqual(offenders, []);
});
