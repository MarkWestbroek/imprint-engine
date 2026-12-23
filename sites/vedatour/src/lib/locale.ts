import type { Metadata } from "next";
import {
  hreflangAlternates,
  languageLinks,
  localeHref,
  localeReadOptions,
  localizedSite,
  pageTranslations,
  splitLocalePath,
  type ReadOptions,
} from "@imprint/content-core";
import { readOpts } from "@imprint/runtime-admin";
import { EVENTS_PREFIX } from "@imprint/plugin-events";
import { imprint, store } from "@/lib/content";

/**
 * The languages of vedatour.org (design/meertaligheid.md, layer 4). One route
 * serves them all (`app/(site)/[[...slug]]`): the first segment of the
 * address is the language, or there is none and it is the base language.
 */
export const SITE = { locales: imprint.locales, defaultLocale: imprint.defaultLocale };

/** The language and the page slug ("home" for a start page) of an address. */
export function addressOf(slug: string[] | undefined): { locale: string; segments: string[]; page: string } {
  const { locale, segments } = splitLocalePath((slug ?? []).map(decodeURIComponent), SITE);
  return { locale, segments, page: segments.join("/") || "home" };
}

/** "/nl" for Dutch, nothing for the base language (WidgetContext.pathPrefix). */
export const pathPrefix = (locale: string) => (locale === SITE.defaultLocale ? undefined : `/${locale}`);

/** The address of a page slug in a language: "home" is the start page of that language. */
export const pageHref = (locale: string, slug: string) => localeHref(locale, slug === "home" ? "" : slug, SITE.defaultLocale);

/** Read options for a page in `locale`, with the admin's preview: another language reads only what is translated. */
export async function pageReadOptions(locale: string): Promise<ReadOptions> {
  return localeReadOptions(locale, SITE.defaultLocale, await readOpts());
}

/** Where this page is in the other languages. The agenda exists in all of them: its fixed texts are translated. */
async function translationsOf(page: string): Promise<{ locale: string; href: string }[]> {
  if (page.split("/")[0] === EVENTS_PREFIX) return SITE.locales.map((locale) => ({ locale, href: pageHref(locale, page) }));
  return pageTranslations(store, page, SITE);
}

/** The language choice for the header: the same page where it is translated, else that language's start page. */
export const languagesOf = async (page: string) => languageLinks(await translationsOf(page), SITE);

/** `alternates` for a page: canonical and hreflang. */
export async function alternatesOf(page: string, locale: string): Promise<Metadata["alternates"]> {
  return hreflangAlternates(await translationsOf(page), locale, SITE, (await store.getSiteConfig()).baseUrl);
}

/** Name and description of the site in `locale`. */
export const siteIn = async (locale: string) => localizedSite(await store.getSiteConfig(), locale);
