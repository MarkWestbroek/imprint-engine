import type { Metadata } from "next";
import { Commissioner, Cormorant_Garamond } from "next/font/google";
import { imprint, store } from "@/lib/content";
import "./globals.css";

/*
 * Fonts through next/font: fetched once at build time and served from this
 * site, so a visitor's browser never calls Google. Both have Cyrillic, for Bulgarian.
 */
const display = Cormorant_Garamond({ subsets: ["latin", "latin-ext", "cyrillic"], weight: ["500", "600"], style: ["normal", "italic"], variable: "--font-display" });
const sans = Commissioner({ subsets: ["latin", "latin-ext", "cyrillic"], weight: ["400", "600", "700"], variable: "--font-sans" });

export async function generateMetadata(): Promise<Metadata> {
  const site = await store.getSiteConfig();
  return {
    metadataBase: new URL(site.baseUrl),
    title: { default: `${site.name} — ${site.tagline}`, template: `%s — ${site.name}` },
    description: site.motto || site.tagline,
    // A first sketch: out of the search engines until the dates and texts are settled.
    robots: { index: false, follow: false },
  };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang={imprint.defaultLocale}>
      <body className={`${sans.variable} ${display.variable}`}>{children}</body>
    </html>
  );
}
