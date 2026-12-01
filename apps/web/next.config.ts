import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-contained server bundle for Azure Container Apps / Docker deployment.
  output: "standalone",
  transpilePackages: ["@tmo/contracts"],
};

export default nextConfig;
