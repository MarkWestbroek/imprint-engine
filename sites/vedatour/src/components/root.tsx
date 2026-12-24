import type { Metadata } from "next";
import { store } from "@/lib/content";
import "../app/globals.css";
import "../app/fonts.css";

/**
 * The document around every page. The site has no single root layout: the
 * language of `<html>` is the language of the address (`pl` at `/pl/…`), and
 * only a layout below the dynamic segment knows the address. So the public
 * site and the admin each have a root layout of their own that calls `Root`
 * with its language. Going from one to the other is a full page load (Next:
 * multiple root layouts). The fonts are the site's own files (app/fonts.css).
 */

/** The metadata every root layout exports. */
export async function rootMetadata(): Promise<Metadata> {
  const site = await store.getSiteConfig();
  return {
    metadataBase: new URL(site.baseUrl),
    title: { default: `${site.name} — ${site.tagline}`, template: `%s — ${site.name}` },
    description: site.motto || site.tagline,
    // A first sketch: out of the search engines until the dates and texts are settled.
    robots: { index: false, follow: false },
  };
}

/** `lang` is the language of the page: that of its texts, its menu and its footer. */
export function Root({ lang, children }: { lang: string; children: React.ReactNode }) {
  return (
    <html lang={lang}>
      <body>{children}</body>
    </html>
  );
}
