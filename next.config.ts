import type { NextConfig } from "next";

// Allows the IAC 2026 iPoster (ipostersessions.com) to embed the app in an
// iframe. localhost is included so the embed can be verified from a local test
// page. Gated to Netlify builds (EMBED_CSP comes from netlify.toml
// [build.environment], NETLIFY=true from their CI image) so the Vercel
// deployment's responses stay exactly as they are today.
const FRAME_ANCESTORS =
  "frame-ancestors 'self' https://iac2026.ipostersessions.com https://*.ipostersessions.com http://localhost:*";

const nextConfig: NextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  // A stray package-lock.json in the user home makes Next infer the home dir as
  // the workspace root, which puts the Netlify runtime in monorepo mode and bakes
  // broken Windows paths into the server handler. Pin the root to this project.
  outputFileTracingRoot: __dirname,
  async headers() {
    if (process.env.NETLIFY !== "true" && process.env.EMBED_CSP !== "true") return [];
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: FRAME_ANCESTORS },
          // The Netlify mirror is not the canonical copy — keep it out of search
          // indexes (canonical points to Vercel; app/robots.ts also disallows).
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
    ];
  },
};

export default nextConfig;
