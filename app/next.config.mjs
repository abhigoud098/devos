import { fileURLToPath } from "node:url";
import nextConstants from "next/constants.js";

const pageGroups = {
  Auth: ["forgot-password", "login", "reset-password", "signup"],
  Private: [
    "ai", "analytics", "dsa", "learning", "notes", "notifications", "planner",
    "profile", "projects", "resources", "revision", "settings", "timer",
  ],
};

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  // The browser API client is colocated with the API route as an ordinary .ts file.
  pageExtensions: ["tsx", "api.ts"],
  async rewrites() {
    return Object.entries(pageGroups).flatMap(([group, pages]) =>
      pages.map((page) => ({ source: `/${page}`, destination: `/${group}/${page}` })),
    );
  },
  experimental: {
    externalDir: true,
    outputFileTracingRoot: fileURLToPath(new URL("..", import.meta.url)),
  },

  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
        ],
      },
    ];
  },
};

export default function config(phase) {
  return {
    ...nextConfig,
    distDir: phase === nextConstants.PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
  };
}
