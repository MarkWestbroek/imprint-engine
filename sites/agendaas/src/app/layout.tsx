import type { Metadata } from "next";
import { imprint, store } from "@/lib/content";
import "./globals.css";

/* No web fonts yet: the system font, so a visitor's browser calls no one else. The design brings the letter. */

export async function generateMetadata(): Promise<Metadata> {
  const site = await store.getSiteConfig();
  return {
    metadataBase: new URL(site.baseUrl),
    title: { default: `${site.name} — ${site.tagline}`, template: `%s — ${site.name}` },
    description: site.motto || site.tagline,
    // Not live yet: out of the search engines until launch.
    robots: { index: false, follow: false },
  };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang={imprint.defaultLocale}>
      <body>{children}</body>
    </html>
  );
}
