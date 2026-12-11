import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getWikiTree, wikiPageHref } from "@imprint/plugin-wiki";
import { pluginPublicRoute } from "@imprint/runtime-admin";
import { Shell } from "@/components/site-chrome";
import { imprint } from "@/lib/content";

/**
 * The handbook: the wiki plugin's public route (`/handleiding/<map>/<pagina>`,
 * `/handleiding/print` for the whole thing on paper) in this site's chrome.
 * Every page is prerendered at build, right after the import.
 */

type Props = { params: Promise<{ slug: string[] }> };

export async function generateStaticParams() {
  const store = imprint.writableStore;
  if (!store) return [];
  const tree = await getWikiTree(store, "handleiding");
  return [{ slug: ["handleiding"] }, ...tree.pages.map((p) => ({ slug: wikiPageHref(p, tree.folders).slice(1).split("/") }))];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = (await params).slug.map(decodeURIComponent);
  const hit = await pluginPublicRoute({ imprint, slug, members: false, session: null });
  return hit && "render" in hit && hit.metadata ? hit.metadata : {};
}

export default async function HelpPage({ params }: Props) {
  const slug = (await params).slug.map(decodeURIComponent);
  const hit = await pluginPublicRoute({ imprint, slug, members: false, session: null });
  // Everything here is public; there is no member area.
  if (!hit || "redirect" in hit) notFound();
  return (
    <Shell>
      <div className="help-wiki">{hit.render}</div>
    </Shell>
  );
}
