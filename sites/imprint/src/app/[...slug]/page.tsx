import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pageMetadata, pageReadOptions } from "@/lib/locale";
import { store } from "@/lib/content";
import { ContentPageView } from "@/views/content-page";

/**
 * Pages from the content store — Postgres with DATABASE_URL, content/ without —
 * rendered by the same engine renderer as MusicBrain, through this site's own
 * widget selection (exit criterion of Fase 2). The hand-built routes
 * (/, /mogelijkheden, /over, /voor-opdrachtgevers) take precedence over this
 * catch-all. The English versions live under /en (app/en).
 */
const LOCALE = "nl";

type Props = { params: Promise<{ slug: string[] }> };

// "_view/*" pages are per-type default-view templates, not public pages.
const isViewTemplate = (slug: string) => slug.startsWith("_view/");

export async function generateStaticParams() {
  const pages = await store.listPages({ lang: LOCALE });
  return pages.filter((p) => !isViewTemplate(p.slug)).map((p) => ({ slug: p.slug.split("/") }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return pageMetadata((await params).slug.join("/"), LOCALE);
}

export default async function ContentPage({ params }: Props) {
  const slug = (await params).slug.join("/");
  const page = isViewTemplate(slug) ? null : await store.getPage(slug, await pageReadOptions(LOCALE));
  if (!page) notFound();
  return <ContentPageView page={page} locale={LOCALE} />;
}
