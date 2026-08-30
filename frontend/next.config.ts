import path from "node:path";

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pin the workspace root to this folder so Next doesn't pick up lockfiles
  // from parent directories.
  turbopack: {
    root: path.resolve(__dirname),
  },
};

export default nextConfig;
