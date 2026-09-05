import path from "node:path";

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-contained server bundle for the Docker image (frontend/server.js).
  output: "standalone",
  outputFileTracingRoot: path.resolve(__dirname),
  // Pin the workspace root to this folder so Next doesn't pick up lockfiles
  // from parent directories.
  turbopack: {
    root: path.resolve(__dirname),
  },
};

export default nextConfig;
