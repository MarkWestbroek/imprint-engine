import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { readOpts } from "@imprint/runtime-admin";
import { isInternal, PageView } from "@/components/page-view";
import { store } from "@/lib/content";
import { pageMetadata, pageReadOptions, SITE } from "@/lib/locale";

// Once a day a fresh render: ages from {{leeftijd:…}} move on without a rebuild (lib/leeftijd.ts).
export const revalidate = 86400;

/**
 * Every page from the store (Postgres with DATABASE_URL, content/ without),
 * rendered through the engine renderer with this site's widgets. `home` is
 * served on /; `_view/*` templates are no pages; an alias from the site config
 * redirects (the old WordPress addresses, `over-postural-integration/…`).
 */

type Props = { params: Promise<{ slug: string[] }> };

export async function generateStaticParams() {
  const pages = await store.listPages({ lang: SITE.defaultLocale });
  return pages.filter((p) => !isInternal(p.slug) && p.slug !== "home").map((p) => ({ slug: p.slug.split("/") }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return pageMetadata(slug.map(decodeURIComponent).join("/"), SITE.defaultLocale);
}

export default async function ContentPage({ params }: Props) {
  const parts = (await params).slug.map(decodeURIComponent);
  const slug = parts.join("/");
  if (slug === "home") permanentRedirect("/");
  const opts = await readOpts();
  const aliases = (await store.getSiteConfig(opts)).aliases;
  if (aliases[slug] !== undefined) permanentRedirect(`/${aliases[slug]}`);
  if (parts[0]! in aliases) permanentRedirect(`/${[aliases[parts[0]!], ...parts.slice(1)].filter(Boolean).join("/")}`);
  const page = isInternal(slug) ? null : await store.getPage(slug, await pageReadOptions(SITE.defaultLocale));
  if (!page) notFound();
  return <PageView page={page} locale={SITE.defaultLocale} />;
}
