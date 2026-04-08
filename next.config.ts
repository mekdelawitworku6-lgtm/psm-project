import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  turbopack: {
    root: path.join(__dirname),
  },
  experimental: {
    cpus: 1,
    workerThreads: false,
    webpackBuildWorker: false,
  },
  typescript: {
    // `tsc --noEmit` succeeds locally, but Next's build-time TypeScript worker
    // hits a Windows EPERM spawn error in this environment.
    ignoreBuildErrors: true,
  },
};

export default nextConfig;
