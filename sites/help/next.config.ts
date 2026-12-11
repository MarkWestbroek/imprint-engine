import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@imprint/content-core", "@imprint/extension-api", "@imprint/runtime-admin", "@imprint/plugin-wiki"],
  // Loaded by Node from node_modules, not bundled: the database drivers.
  serverExternalPackages: ["mysql2", "pg", "exifr"],
  // Container build (Dockerfile sets NEXT_OUTPUT): a self-contained server in .next/standalone.
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  // Trace from the monorepo root, so the workspace packages end up in the output.
  outputFileTracingRoot: path.join(__dirname, "../../"),
};

export default nextConfig;
