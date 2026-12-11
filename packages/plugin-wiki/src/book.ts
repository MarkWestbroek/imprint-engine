import type { WikiFolder, WikiPage, WikiPrint } from "./schemas";

/**
 * The wiki as one book, for the print version (`/<wiki>/print`): every folder
 * and page in the order of the tree, depth first. The same rules as the tree
 * in view.tsx: pages and folders interleave by `order`, and a page with its
 * folder's title is that folder's introduction (it comes with the folder,
 * not again as a page). Pages in no existing folder come last. With `from`
 * (a folder's slug) the book is that folder's part of the wiki only: what is
 * in it and below it, with depth 0 for its own entries; the folder itself and
 * its introduction are the title of that document, not an entry. Pure, so it
 * is tested without a store.
 */
export type BookEntry =
  | { kind: "folder"; folder: WikiFolder; intro: WikiPage | null; depth: number }
  | { kind: "page"; page: WikiPage; depth: number };

const sameTitle = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export function introOf(folder: WikiFolder, pages: WikiPage[]): WikiPage | null {
  return pages.find((p) => p.folder === folder.slug && sameTitle(p.title, folder.title)) ?? null;
}

/** The folders from `slug` up to the top of the wiki, top first: the path to a page's folder. */
export function folderPath(slug: string, folders: WikiFolder[]): WikiFolder[] {
  const bySlug = new Map(folders.map((f) => [f.slug, f]));
  const path: WikiFolder[] = [];
  let cursor = bySlug.get(slug);
  while (cursor && !path.includes(cursor)) {
    path.unshift(cursor);
    cursor = cursor.parent ? bySlug.get(cursor.parent) : undefined;
  }
  return path;
}

/**
 * The print links above a page, in reading order from small to large: this
 * page, then the folders it is in from the nearest up (all of them, or only
 * its own with "short"), then the whole wiki. What a wiki offers is its
 * setting (`Wiki.print`).
 */
export function printLinks(
  mode: WikiPrint,
  current: WikiPage | null,
  folders: WikiFolder[],
  hasPages: boolean
): { page: boolean; parts: WikiFolder[]; whole: boolean } {
  const parts = mode === "all" || mode === "short";
  const path = current && parts ? folderPath(current.folder, folders).reverse() : [];
  return {
    page: !!current && mode !== "off",
    parts: mode === "short" ? path.slice(0, 1) : path,
    whole: parts && hasPages,
  };
}

export function bookOrder(folders: WikiFolder[], pages: WikiPage[], from = ""): BookEntry[] {
  const out: BookEntry[] = [];
  const seen = new Set<string>(from ? [from] : []);
  const walk = (parent: string, depth: number) => {
    const parentFolder = folders.find((f) => f.slug === parent);
    const parentIntro = parentFolder ? introOf(parentFolder, pages) : null;
    const entries = [
      ...pages.filter((p) => p.folder === parent && p.slug !== parentIntro?.slug).map((p) => ({ order: p.order, page: p, folder: null })),
      ...folders.filter((f) => (f.parent || "") === parent).map((f) => ({ order: f.order, page: null, folder: f })),
    ].sort((a, b) => a.order - b.order);
    for (const { page, folder } of entries) {
      if (page) {
        out.push({ kind: "page", page, depth });
        continue;
      }
      const f = folder!;
      if (seen.has(f.slug)) continue; // a folder cycle would loop forever
      seen.add(f.slug);
      const intro = introOf(f, pages);
      const hasContent = intro || folders.some((c) => c.parent === f.slug) || pages.some((p) => p.folder === f.slug);
      if (!hasContent) continue;
      out.push({ kind: "folder", folder: f, intro, depth });
      walk(f.slug, depth + 1);
    }
  };
  walk(from, 0);
  if (!from) for (const p of pages) if (!folders.some((f) => f.slug === p.folder)) out.push({ kind: "page", page: p, depth: 0 });
  return out;
}
