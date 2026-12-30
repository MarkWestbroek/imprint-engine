import { AssetRecordSchema, type AssetRecord, type ContentStore, type WritableContentStore } from "@imprint/content-core";
import { POOL_LABELS, PatchSchema, poolAccess, type Patch, type Pool } from "./schemas";

/**
 * Reading the pool through a store — the guarded one of the visitor at hand,
 * so a proposal shows only to its author and the staff (the PDP's
 * `private` rule), and nothing here decides visibility itself.
 */

type Reader = ContentStore | WritableContentStore;

const listing = (store: Reader) => store as Partial<WritableContentStore>;

export async function listPatches(store: Reader, filter: { pool?: Pool; tag?: string; folder?: string } = {}): Promise<Patch[]> {
  const s = listing(store);
  if (typeof s.listItems !== "function") return [];
  return (await s.listItems("patch"))
    .flatMap((r) => {
      const p = PatchSchema.safeParse(r.data);
      return p.success ? [p.data] : [];
    })
    .filter((p) => (!filter.pool || p.pool === filter.pool) && (!filter.tag || p.tags.includes(filter.tag)) && (filter.folder === undefined || p.folder === filter.folder))
    .sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? "") || a.title.localeCompare(b.title));
}

export async function getPatch(store: Reader, slug: string): Promise<Patch | null> {
  const s = listing(store);
  if (typeof s.getItem !== "function") return null;
  const record = await s.getItem("patch", slug, "en");
  const p = record ? PatchSchema.safeParse(record.data) : null;
  return p?.success ? p.data : null;
}

/**
 * Where a rejected duplicate leads now: follow `rejection.replacedBy` (a
 * duplicate of a duplicate too, a few hops, never in a circle) to a patch
 * that is not rejected itself. Null when there is no such patch — then the
 * old slug is simply a rejected patch. Reads the given store as it is, so
 * hand it the unguarded one and check the result against the reader.
 */
export async function replacementOf(store: Reader, slug: string): Promise<Patch | null> {
  const seen = new Set([slug]);
  let current = await getPatch(store, slug);
  for (let hops = 0; current?.pool === "afgewezen" && current.rejection?.replacedBy && hops < 5; hops++) {
    const next = current.rejection.replacedBy;
    if (seen.has(next)) return null;
    seen.add(next);
    current = await getPatch(store, next);
  }
  return current && current.pool !== "afgewezen" && current.slug !== slug ? current : null;
}

/** Why `other` cannot stand in for the duplicate `slug` (for the moderator, in Dutch), or null when it can. */
export async function replacementRefused(store: Reader, slug: string, other: string): Promise<string | null> {
  if (other === slug) return "Een patch kan niet naar zichzelf doorverwijzen.";
  const target = await getPatch(store, other);
  if (!target) return `Onbekende patch "${other}" om naar door te verwijzen.`;
  if (poolAccess(target.pool) !== "public") {
    return `"${other}" staat in ${POOL_LABELS[target.pool]} en is niet openbaar; verwijs door naar een patch in centraal, het lab of de vragen.`;
  }
  return null;
}

/** The assets of a take group this reader may see: the wav and the mid of a demo. */
export async function takeAssets(store: Reader, group: string): Promise<AssetRecord[]> {
  const s = listing(store);
  if (typeof s.listItems !== "function") return [];
  return (await s.listItems("asset")).flatMap((r) => {
    const a = AssetRecordSchema.safeParse(r.data);
    return a.success && a.data.group === group ? [a.data] : [];
  });
}

/** The patches derived from this one (its children in the family tree). */
export async function derivedPatches(store: Reader, slug: string): Promise<Patch[]> {
  return (await listPatches(store)).filter((p) => p.derivedFrom === slug);
}
