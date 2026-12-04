import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { pluginPublicRoute, readOpts } from "@imprint/runtime-admin";
import { pluginAction } from "@/app/admin/actions";
import { isInternal, PageView } from "@/components/page-view";
import { imprint, store } from "@/lib/content";
import { PREFIX } from "@/lib/paths";

/**
 * Every page from the store (Postgres with DATABASE_URL, content/ without),
 * rendered through the engine renderer with this site's widgets. `home` is
 * served on /; `_view/*` templates are no pages. A page from the store wins;
 * after that the prikker claims `/a`, `/a/meedoen`, `/a/beheer` and
 * `/a/privacy` (src/lib/paths.ts) — static pages whose islands act through the dispatcher.
 */

type Props = { params: Promise<{ slug: string[] }> };

const PRIKKER_PAGES = [[PREFIX], [PREFIX, "meedoen"], [PREFIX, "beheer"], [PREFIX, "privacy"], [PREFIX, "afspraakpagina"], [PREFIX, "afspraak"], [PREFIX, "afspraakbeheer"]];

export async function generateStaticParams() {
  const pages = await store.listPages();
  return [...pages.filter((p) => !isInternal(p.slug) && p.slug !== "home").map((p) => ({ slug: p.slug.split("/") })), ...PRIKKER_PAGES.map((slug) => ({ slug }))];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = await store.getPage(slug.join("/"));
  if (page) return { title: page.title, description: page.description || undefined };
  const hit = await pluginPublicRoute({ imprint, slug, members: false, session: null });
  return hit && "render" in hit && hit.metadata ? hit.metadata : {};
}

export default async function ContentPage({ params }: Props) {
  const parts = (await params).slug.map(decodeURIComponent);
  const slug = parts.join("/");
  if (slug === "home") permanentRedirect("/");
  const page = isInternal(slug) ? null : await store.getPage(slug, await readOpts());
  if (page) return <PageView page={page} />;
  // `call`: a server action reference is static, so the prikker's islands may act on a prerendered page.
  const hit = await pluginPublicRoute({ imprint, slug: parts, members: false, session: null, call: pluginAction });
  if (!hit || "redirect" in hit) notFound();
  return hit.render;
}
