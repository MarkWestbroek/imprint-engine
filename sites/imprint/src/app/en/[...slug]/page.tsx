import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { href, pageMetadata, pageReadOptions, SITE } from "@/lib/locale";
import { store } from "@/lib/content";
import { ContentPageView } from "@/views/content-page";

/**
 * An English page from the store: the same slug as the Dutch one, under /en.
 * A page without an English version redirects to the Dutch address. The
 * English pages are prerendered; other addresses are resolved on request
 * (dynamicParams), which is what makes that redirect possible.
 */
const LOCALE = "en";
export const dynamicParams = true;

type Props = { params: Promise<{ slug: string[] }> };

const isViewTemplate = (slug: string) => slug.startsWith("_view/");

export async function generateStaticParams() {
  const pages = await store.listPages({ lang: LOCALE, exactLang: true });
  return pages.filter((p) => !isViewTemplate(p.slug)).map((p) => ({ slug: p.slug.split("/") }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return pageMetadata((await params).slug.join("/"), LOCALE);
}

export default async function EnglishContentPage({ params }: Props) {
  const slug = (await params).slug.join("/");
  if (isViewTemplate(slug)) notFound();
  const page = await store.getPage(slug, await pageReadOptions(LOCALE));
  if (page) return <ContentPageView page={page} locale={LOCALE} />;
  // No English version: the Dutch page at its own address, if there is one.
  if (await store.getPage(slug, { lang: SITE.defaultLocale })) redirect(href(SITE.defaultLocale, slug));
  notFound();
}
