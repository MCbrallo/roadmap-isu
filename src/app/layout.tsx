import type { Metadata } from "next";
import { Space_Grotesk, Instrument_Serif } from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

// Vercel is the canonical public deployment; the *.netlify.app mirror exists
// only to be iframed by the IAC 2026 iPoster and must not compete as an
// indexable copy (see app/robots.ts + the X-Robots-Tag in next.config.ts).
const SITE_URL = "https://roadmap-isu.vercel.app";
const IS_MIRROR = process.env.NETLIFY === "true" || process.env.EMBED_CSP === "true";

// Build commit, surfaced as a <meta> so Vercel/Netlify deploy parity is
// verifiable from the served HTML. VERCEL_GIT_COMMIT_SHA is set automatically
// on Vercel; COMMIT_REF is passed to the Netlify CLI build.
const COMMIT = (process.env.VERCEL_GIT_COMMIT_SHA || process.env.COMMIT_REF || "dev").slice(0, 7);

const TITLE = "ROADMAP — space communication readiness by country";
const DESCRIPTION =
  "ROADMAP scores 208 countries on how reachable each is for space communication — internet access, press freedom, youth share and trust in science — from official, cited sources. Explore the map, open a country dossier, and build a campaign. An exploratory index, not a validated standard.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: "ROADMAP",
  title: { default: TITLE, template: "%s · ROADMAP" },
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "ROADMAP",
    title: TITLE,
    description:
      "Where and how the world is reachable for space communication. 208 countries scored on connectivity, press freedom, youth and trust in science, from official cited sources — with per-country dossiers. An exploratory index, not a validated standard.",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "ROADMAP — why space matters" }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description:
      "Where and how the world is reachable for space communication. 208 countries, from official cited sources. An exploratory index, not a validated standard.",
    images: ["/og.png"],
  },
  robots: IS_MIRROR
    ? { index: false, follow: false }
    : { index: true, follow: true },
  other: { "x-roadmap-commit": COMMIT },
};

import { LanguageProvider } from "@/components/LanguageProvider";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${spaceGrotesk.variable} ${instrumentSerif.variable} antialiased`}
        style={{ fontFamily: "var(--font-display), system-ui, sans-serif" }}
        suppressHydrationWarning
      >
        <LanguageProvider>
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}
