import assert from "node:assert/strict";
import test from "node:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

// PRD 16.3 and roadmap 2.5: LabKeu internal hosts must never reach the published site.
// The rule is a pattern, not a denylist of specific addresses, so a new host cannot slip in.
//
// Scope: project and home content. Blog articles are technical writing and legitimately quote
// public, standard addresses as material - cloud metadata (169.254.169.254), loopback
// (127.0.0.1), RFC1918 CIDR blocks in a blocklist example, and version strings that happen to
// look like IPv4 (Erlang OTP 27.3.4.13). Those are not the owner's infrastructure. What must
// still never appear in blog text is a private host, so the blog gets the narrower rule below.
const IPV4 = /\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/;

// Private ranges only (RFC1918). A blog article may cite a CIDR range like 192.168.0.0/16 as
// documentation, but a specific private host is the LabKeu internal detail PRD 16.3 forbids.
const PRIVATE_HOST =
  /\b(?:10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3})\b/;
// The documentation/CIDR base address of a private range ends in .0.0 / .0 - that is a range
// description, not a host.
const PRIVATE_CIDR_BASE = /^192\.168\.0\.0$|^10\.0\.0\.0$|^172\.16\.0\.0$/;

function filesIn(dir: string, acc: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) filesIn(path, acc);
    else if (/\.(ts|tsx|json|md)$/.test(entry.name)) acc.push(path);
  }
  return acc;
}

test("no IPv4 address appears anywhere under src/content outside blog", () => {
  const offenders: string[] = [];

  for (const file of filesIn(join(import.meta.dirname, "../../src/content"))) {
    if (file.includes("/blog/")) continue;
    const lines = readFileSync(file, "utf8").split("\n");
    lines.forEach((line, i) => {
      if (IPV4.test(line)) offenders.push(`${file}:${i + 1}`);
    });
  }

  assert.deepEqual(offenders, []);
});

test("blog articles never name a private host (PRD 16.3)", () => {
  const offenders: string[] = [];
  const blogDir = join(import.meta.dirname, "../../src/content/blog");

  for (const file of filesIn(blogDir)) {
    const lines = readFileSync(file, "utf8").split("\n");
    lines.forEach((line, i) => {
      const matches = line.match(new RegExp(PRIVATE_HOST.source, "g")) ?? [];
      for (const m of matches) {
        if (PRIVATE_CIDR_BASE.test(m)) continue;
        // A CIDR range description like 192.168.0.0/16 is documentation, not a host. It is
        // still written with the base address; anything else in a private range is a host.
        offenders.push(`${file}:${i + 1} ${m}`);
      }
    });
  }

  assert.deepEqual(offenders, []);
});
