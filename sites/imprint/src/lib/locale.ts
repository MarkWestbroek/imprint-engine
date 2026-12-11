import type { Metadata } from "next";
import { hreflangAlternates, localeHref, localeReadOptions, pageTranslations, type ReadOptions } from "@imprint/content-core";
import { readOpts } from "@imprint/runtime-admin";
import { imprint, store } from "@/lib/content";

/**
 * The languages of imprint-engine.nl (design/meertaligheid.md, layer 4): Dutch
 * is the base language without a prefix, English lives under /en with the
 * same slugs. The fixed routes are code in both languages (src/views,
 * src/texts); the pages from the store are translated items.
 */
export const SITE = { locales: imprint.locales, defaultLocale: imprint.defaultLocale };

export type Locale = "nl" | "en";

/** "/en" for English, nothing for the base language (WidgetContext.pathPrefix). */
export const pathPrefix = (locale: string) => (locale === SITE.defaultLocale ? undefined : `/${locale}`);

/** The address of a path of this site in a language: `href("en", "/over")` is "/en/over". */
export const href = (locale: string, path: string) => localeHref(locale, path.replace(/^\/+/, ""), SITE.defaultLocale);

/** The fixed routes: code, so they exist in every language of the site. "home" is the start page. */
export const FIXED_ROUTES = ["home", "mogelijkheden", "over", "voor-opdrachtgevers"] as const;

export type LanguageLink = { locale: string; href: string; translated: boolean };

/** The language choice for a fixed route: the same route in every language. */
export const fixedLanguageLinks = (slug: (typeof FIXED_ROUTES)[number]): LanguageLink[] =>
  SITE.locales.map((locale) => ({ locale, href: href(locale, slug === "home" ? "" : slug), translated: true }));

/** `alternates` (canonical + hreflang) for a fixed route. */
export async function fixedAlternates(slug: (typeof FIXED_ROUTES)[number], locale: string): Promise<Metadata["alternates"]> {
  const site = await store.getSiteConfig();
  return hreflangAlternates(fixedLanguageLinks(slug), locale, SITE, site.baseUrl);
}

/** Read options for a page in `locale`, with the admin's preview: another language reads only what is translated. */
export async function pageReadOptions(locale: string): Promise<ReadOptions> {
  return localeReadOptions(locale, SITE.defaultLocale, await readOpts());
}

/** The language choice for a page from the store: a language without a translation points at its start page. */
export async function pageLanguageLinks(slug: string): Promise<LanguageLink[]> {
  const found = await pageTranslations(store, slug, SITE);
  return SITE.locales.map((locale) => {
    const t = found.find((f) => f.locale === locale);
    return { locale, href: t?.href ?? href(locale, ""), translated: !!t };
  });
}

/** Title, description and the hreflang alternates of a page from the store in `locale`. */
export async function pageMetadata(slug: string, locale: string): Promise<Metadata> {
  const page = await store.getPage(slug, localeReadOptions(locale, SITE.defaultLocale));
  if (!page) return {};
  const site = await store.getSiteConfig();
  return {
    title: page.title,
    description: page.description,
    alternates: hreflangAlternates(await pageTranslations(store, slug, SITE), locale, SITE, site.baseUrl),
  };
}
