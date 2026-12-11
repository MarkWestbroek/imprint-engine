import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { readOpts } from "@imprint/runtime-admin";
import { isInternal, PageView } from "@/components/page-view";
import { store } from "@/lib/content";
import { pageMetadata, pageReadOptions, SITE } from "@/lib/locale";

/**
 * Every page from the store (Postgres with DATABASE_URL, content/ without),
 * rendered through the engine renderer with this site's widgets. `home` is
 * served on /; `_view/*` templates are no pages; an alias redirects. This is
 * the Dutch side; English is under app/(en).
 */

type Props = { params: Promise<{ slug: string[] }> };

export async function generateStaticParams() {
  const pages = await store.listPages({ lang: SITE.defaultLocale });
  return pages.filter((p) => !isInternal(p.slug) && p.slug !== "home").map((p) => ({ slug: p.slug.split("/") }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return pageMetadata((await params).slug.map(decodeURIComponent).join("/"), SITE.defaultLocale);
}

export default async function ContentPage({ params }: Props) {
  const slug = (await params).slug.map(decodeURIComponent).join("/");
  if (slug === "home") permanentRedirect("/");
  const opts = await readOpts();
  // Old addresses from the site config's aliases (`"waarom": ""` → /): a page that moved keeps its link.
  const aliases = (await store.getSiteConfig(opts)).aliases;
  const first = slug.split("/")[0]!;
  if (first in aliases) permanentRedirect(`/${[aliases[first], ...slug.split("/").slice(1)].filter(Boolean).join("/")}`);
  const page = isInternal(slug) ? null : await store.getPage(slug, await pageReadOptions(SITE.defaultLocale));
  if (!page) notFound();
  return <PageView page={page} locale={SITE.defaultLocale} />;
}
