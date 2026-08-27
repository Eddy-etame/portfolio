import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // A drei/R3F root manages its own reconciler; StrictMode's dev double-mount
  // re-invokes createRoot on the same canvas container. Off in dev to keep clean.
  reactStrictMode: false,
  // pin the workspace root — a stray lockfile up-tree confuses the bundler
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
