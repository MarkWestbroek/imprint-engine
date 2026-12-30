/**
 * Finding a patch in a list: folders are the arrangement (one per patch),
 * tags are search terms (`axis/word`, e.g. `klank/pad`, or a bare word).
 * Pure functions, shared by the public lists and the moderator's screen; the
 * client component in patch-filter.tsx only holds the state.
 */

export type FilterItem = { key: string; folder: string; tags: string[]; text: string };

/** The axis of a tag (`klank/pad` → `klank`); a bare word has none. */
export const tagAxis = (tag: string): string => (tag.includes("/") ? tag.slice(0, tag.indexOf("/")) : "");
/** What a tag is called on a chip (`klank/pad` → `pad`). */
export const tagLabel = (tag: string): string => (tag.includes("/") ? tag.slice(tag.indexOf("/") + 1) : tag);

/** The tags that occur in the list, per axis; axes and tags in alphabetical order, bare words last. */
export function tagAxes(items: FilterItem[]): { axis: string; tags: string[] }[] {
  const byAxis = new Map<string, Set<string>>();
  for (const item of items) {
    for (const tag of item.tags) {
      const axis = tagAxis(tag);
      if (!byAxis.has(axis)) byAxis.set(axis, new Set());
      byAxis.get(axis)!.add(tag);
    }
  }
  return [...byAxis.entries()]
    .sort(([a], [b]) => (a === "" ? 1 : b === "" ? -1 : a.localeCompare(b)))
    .map(([axis, tags]) => ({ axis, tags: [...tags].sort((a, b) => a.localeCompare(b)) }));
}

/**
 * Does the item pass? Every word of the query occurs in its text, and for
 * every axis with picked tags it carries at least one of them — "or" within
 * an axis (pad or lead), "and" between axes (pad, and from the eighties).
 */
export function matches(item: FilterItem, query: string, picked: string[]): boolean {
  const text = item.text.toLowerCase();
  if (!query.toLowerCase().split(/\s+/).filter(Boolean).every((word) => text.includes(word))) return false;
  const wanted = new Map<string, string[]>();
  for (const tag of picked) wanted.set(tagAxis(tag), [...(wanted.get(tagAxis(tag)) ?? []), tag]);
  return [...wanted.values()].every((tags) => tags.some((tag) => item.tags.includes(tag)));
}

/**
 * What picking each tag would leave: the number of items that pass the query
 * and the picked tags of the *other* axes, and carry this tag. Its own axis
 * is left out because a second tag there widens the result ("or"); so a tag
 * with 0 is a dead end with the current choice, and the list greys it out.
 */
export function tagCounts(items: FilterItem[], query: string, picked: string[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const { axis, tags } of tagAxes(items)) {
    const others = picked.filter((tag) => tagAxis(tag) !== axis);
    const pool = items.filter((item) => matches(item, query, others));
    for (const tag of tags) counts.set(tag, pool.filter((item) => item.tags.includes(tag)).length);
  }
  return counts;
}

/**
 * The items per folder: the folders the site lists first, in that order,
 * then any other folder alphabetically, and the unfiled ones ("") last.
 * Empty folders are left out; the items keep their order.
 */
export function groupByFolder<T extends FilterItem>(items: T[], order: string[] = []): { folder: string; items: T[] }[] {
  const rank = (folder: string) => (folder === "" ? Infinity : order.includes(folder) ? order.indexOf(folder) : order.length);
  const folders = [...new Set(items.map((i) => i.folder))].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
  return folders.map((folder) => ({ folder, items: items.filter((i) => i.folder === folder) }));
}
