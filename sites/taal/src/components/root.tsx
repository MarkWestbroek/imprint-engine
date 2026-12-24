import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import { readOpts } from "@imprint/runtime-admin";
import { menus, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { store } from "@/lib/content";
import "../app/globals.css";

/**
 * The document around every page. The site has no single root layout: the
 * language of `<html>` depends on the address (a Polish reader at `/`, a
 * Dutch one at `/hindi`), and only a layout below a dynamic segment knows
 * the address. So each top segment has a root layout of its own that calls
 * `Root` with its language: `(site)/[[...slug]]`, `(site)/[ui]` and `admin`.
 * Going from one to another is a full page load (Next: multiple root layouts).
 */

const sans = Inter({
  // Polish needs latin-ext (ą, ę, ł, ż).
  subsets: ["latin", "latin-ext"],
  variable: "--font-sans",
});

/** A serif with a lively italic, for the title of the front page (globals.css: .hero-title). */
const display = Fraunces({
  subsets: ["latin", "latin-ext"],
  style: ["normal", "italic"],
  variable: "--font-display",
});

/** The metadata every root layout exports. */
export async function rootMetadata(): Promise<Metadata> {
  const site = await store.getSiteConfig();
  return {
    metadataBase: new URL(site.baseUrl),
    title: { default: `${site.name} — ${site.tagline}`, template: `%s — ${site.name}` },
    description: site.tagline,
    // A first version, with Polish texts still to be read by a Polish speaker: out of the search engines until launch.
    robots: { index: false, follow: false },
  };
}

/** `lang` is the reader's language: that of the texts around the page. What is in another language says so itself. */
export function Root({ lang, children }: { lang: string; children: React.ReactNode }) {
  return (
    <html lang={lang}>
      <body className={`${sans.variable} ${display.variable}`}>{children}</body>
    </html>
  );
}

/** The public site: header with the menus of the entrances and the language choice, the page, the footer. */
export async function SiteShell({ lang, children }: { lang: (nav: Awaited<ReturnType<typeof menus>>) => string; children: React.ReactNode }) {
  const opts = await readOpts();
  const [nav, site] = await Promise.all([menus(opts), store.getSiteConfig(opts)]);
  return (
    <Root lang={lang(nav)}>
      <SiteHeader menus={nav} name={site.name} tagline={site.tagline} />
      <main className="tl-main">
        <div className="tl-container tl-page">{children}</div>
      </main>
      <SiteFooter menus={nav} name={site.name} tagline={site.tagline} />
    </Root>
  );
}
