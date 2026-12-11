import type { Metadata } from "next";
import { Lora, Nunito_Sans } from "next/font/google";
import { imprint, store } from "@/lib/content";
import "./globals.css";

/*
 * Fonts through next/font: fetched once at build time and served from this
 * site, so a visitor's browser never calls Google.
 */

/** Headings: a warm serif with a calligraphic touch. */
const display = Lora({ subsets: ["latin"], weight: ["500", "600"], style: ["normal", "italic"], variable: "--font-display" });
/** Body text: a soft, open sans. */
const sans = Nunito_Sans({ subsets: ["latin"], weight: ["400", "600", "700"], variable: "--font-sans" });

export async function generateMetadata(): Promise<Metadata> {
  const site = await store.getSiteConfig();
  return {
    metadataBase: new URL(site.baseUrl),
    title: { default: `${site.name} — ${site.tagline}`, template: `%s — ${site.name}` },
    description: site.motto || site.tagline,
    // Until pi-utrecht.nl points here and the texts are checked: out of the search engines.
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
