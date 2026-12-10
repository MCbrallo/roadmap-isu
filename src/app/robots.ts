import type { MetadataRoute } from "next";

// Vercel is canonical and indexable; the Netlify iPoster mirror disallows all
// crawlers so it never competes with the canonical domain in search.
const IS_MIRROR = process.env.NETLIFY === "true" || process.env.EMBED_CSP === "true";

export default function robots(): MetadataRoute.Robots {
  if (IS_MIRROR) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: { userAgent: "*", allow: "/" },
    host: "https://roadmap-isu.vercel.app",
  };
}
