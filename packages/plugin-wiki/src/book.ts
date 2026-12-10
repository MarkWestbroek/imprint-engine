import type { WikiFolder, WikiPage } from "./schemas";

/**
 * The wiki as one book, for the print version (`/<wiki>/print`): every folder
 * and page in the order of the tree, depth first. The same rules as the tree
 * in view.tsx: pages and folders interleave by `order`, and a page with its
 * folder's title is that folder's introduction (it comes with the folder,
 * not again as a page). Pages in no existing folder come last. Pure, so it
 * is tested without a store.
 */
export type BookEntry =
  | { kind: "folder"; folder: WikiFolder; intro: WikiPage | null; depth: number }
  | { kind: "page"; page: WikiPage; depth: number };

const sameTitle = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export function introOf(folder: WikiFolder, pages: WikiPage[]): WikiPage | null {
  return pages.find((p) => p.folder === folder.slug && sameTitle(p.title, folder.title)) ?? null;
}

export function bookOrder(folders: WikiFolder[], pages: WikiPage[]): BookEntry[] {
  const out: BookEntry[] = [];
  const seen = new Set<string>();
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
  walk("", 0);
  for (const p of pages) if (!folders.some((f) => f.slug === p.folder)) out.push({ kind: "page", page: p, depth: 0 });
  return out;
}
