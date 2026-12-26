import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { readOpts } from "@imprint/runtime-admin";
import { isInternal, PageView } from "@/components/page-view";
import { store } from "@/lib/content";

/**
 * Every page from the store (Postgres with DATABASE_URL, content/ without),
 * rendered through the engine renderer with this site's widgets. `home` is
 * served on /; `_view/*` templates are no pages; an alias redirects.
 */

/** The order of the films follows the calendar (src/lib/jaarfeesten.ts): render again every hour. */
export const revalidate = 3600;

type Props = { params: Promise<{ slug: string[] }> };

export async function generateStaticParams() {
  const pages = await store.listPages();
  return pages.filter((p) => !isInternal(p.slug) && p.slug !== "home").map((p) => ({ slug: p.slug.split("/") }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await store.getPage((await params).slug.join("/"));
  return page ? { title: page.title, description: page.description } : {};
}

export default async function ContentPage({ params }: Props) {
  const slug = (await params).slug.map(decodeURIComponent).join("/");
  if (slug === "home") permanentRedirect("/");
  const opts = await readOpts();
  // Old addresses from the site config's aliases (`"waarom": ""` → /): a page that moved keeps its link.
  const aliases = (await store.getSiteConfig(opts)).aliases;
  const first = slug.split("/")[0]!;
  if (first in aliases) permanentRedirect(`/${[aliases[first], ...slug.split("/").slice(1)].filter(Boolean).join("/")}`);
  const page = isInternal(slug) ? null : await store.getPage(slug, opts);
  if (!page) notFound();
  return <PageView page={page} />;
}
