import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Root resolves to the default locale (PRD 4.2). temporary so the target can
  // switch to a cookie-driven redirect later without a cached 308.
  redirects() {
    return [{ source: "/", destination: "/en", permanent: false }];
  },
  turbopack: {
    // Keeps the resolution root at this repository. Without it Next walks up to
    // ~/Documents/workspace and picks up an unrelated pnpm-lock.yaml.
    root: path.join(__dirname),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
