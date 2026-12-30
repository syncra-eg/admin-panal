import type { NextConfig } from "next";

// Server dates ("today", "this month") follow Cairo time, like the browser formatting in lib/format.ts.
process.env.TZ ??= "Africa/Cairo";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
