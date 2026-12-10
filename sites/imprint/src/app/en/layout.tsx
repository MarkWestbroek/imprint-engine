import type { Metadata } from "next";
import { localizedSite } from "@imprint/content-core";
import { store } from "@/lib/content";

/**
 * The English side of the site (/en, design/meertaligheid.md layer 4). One
 * root layout serves both languages, so <html lang> stays the base language;
 * everything visible here sits in an element marked lang="en", which screen
 * readers and search engines follow, and every page carries its hreflang
 * alternates.
 */
const LOCALE = "en";

export async function generateMetadata(): Promise<Metadata> {
  const site = localizedSite(await store.getSiteConfig(), LOCALE);
  return { title: { default: `${site.name} — ${site.tagline}`, template: `%s — ${site.name}` }, description: site.tagline };
}

export default function EnglishLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <div lang={LOCALE}>{children}</div>;
}
