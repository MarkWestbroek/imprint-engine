import { ANONYMOUS, contentResource, permit, permitted, userSubject } from "@imprint/content-core";
import type { PublicRouteContext, PublicRouteResult } from "@imprint/runtime-admin";
import { WikiPrintView } from "./print-view";
import { printsParts } from "./schemas";
import { WikiView } from "./view";
import { getWiki, getWikiTree } from "./wiki";

/**
 * The wiki's public route (design/wiki.md: site-in-de-site): the first URL
 * segment is the wiki's slug, the last the page's; the folder chain in
 * between is cosmetic. In the prerendered catch-all a restricted wiki, or a
 * restricted page in a public wiki, is sent to /members; there the PDP
 * decides for the session at hand (design/fase-3 §4.3). `/<wiki>/print` is
 * the whole wiki as one document to print, with the pages the reader may see
 * (unless a page is called "print" itself).
 */

const PRINT = "print";
export async function wikiPublicRoute({ imprint, slug, members, session, subject: given, itemExtra }: PublicRouteContext): Promise<PublicRouteResult | null> {
  const store = imprint.writableStore;
  if (!store || slug.length === 0) return null;
  const wiki = await getWiki(store, slug[0]);
  if (!wiki) return null;
  const joined = slug.join("/");
  const wanted = slug.length > 1 ? slug[slug.length - 1] : null;
  const tree = await getWikiTree(store, wiki.slug);
  // `/<wiki>/print` is the whole wiki, `/<wiki>/print/<folder>` that folder and what is below it.
  // A page or folder that is itself called "print" keeps its address.
  // The wiki's setting decides whether there is a print version at all (`Wiki.print`).
  const printFree = printsParts(wiki.print) && !tree.pages.some((p) => p.slug === PRINT) && !tree.folders.some((f) => f.slug === PRINT);
  const part = printFree && slug.length === 3 && slug[1] === PRINT ? tree.folders.find((f) => f.slug === slug[2]) : undefined;
  const printing = printFree && ((slug.length === 2 && wanted === PRINT) || !!part);
  const base = members ? `/members/${wiki.slug}` : `/${wiki.slug}`;
  const printView = (pages: typeof tree.pages): PublicRouteResult => ({
    render: <WikiPrintView wiki={wiki} folders={tree.folders} pages={pages} backHref={base} printHref={`${base}/${PRINT}`} part={part} extra={wiki.printAnnotations ? itemExtra : undefined} />,
    metadata: { title: `${part ? `${part.title} — ` : ""}${wiki.title} — afdrukversie`, description: wiki.description },
  });

  if (!members) {
    if (wiki.access !== "public") return { redirect: `/members/${joined}` };
    // A restricted page inside a public wiki: off the tree here, on it under /members.
    const pages = tree.pages.filter((p) => p.access === "public");
    if (printing) return printView(pages);
    const page = wanted ? (pages.find((p) => p.slug === wanted) ?? null) : null;
    if (wanted && !page) {
      return tree.pages.some((p) => p.slug === wanted) ? { redirect: `/members/${joined}` } : null;
    }
    return {
      render: <WikiView wiki={wiki} folders={tree.folders} pages={pages} current={page} printHref={`${base}/${PRINT}`} print={wiki.print} />,
      metadata: { title: page ? `${page.title} — ${wiki.title}` : wiki.title, description: wiki.description },
      ...(page ? { item: { type: "wiki-page", slug: page.slug } } : {}),
    };
  }

  const subject = given ?? (session ? userSubject(session.name, session.role) : ANONYMOUS);
  if (!(await permit(imprint.pdp, subject, "read", contentResource("wiki", wiki.slug, wiki)))) return null;
  const pages = await permitted(imprint.pdp, subject, "wiki-page", tree.pages, (p) => p.slug);
  if (printing) return printView(pages);
  const page = wanted ? (pages.find((p) => p.slug === wanted) ?? null) : null;
  if (wanted && !page) return null;
  return {
    render: <WikiView wiki={wiki} folders={tree.folders} pages={pages} current={page} printHref={`${base}/${PRINT}`} print={wiki.print} />,
    metadata: { title: page ? `${page.title} — ${wiki.title}` : wiki.title, description: wiki.description },
    ...(page ? { item: { type: "wiki-page", slug: page.slug } } : {}),
  };
}
