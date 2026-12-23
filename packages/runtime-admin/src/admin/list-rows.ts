/** The pure half of the admin's item list (item-list.tsx): which rows it shows. No React. */

/** One current version of an item, as the list needs it. */
export type ListItem = {
  id: string;
  slug: string;
  lang: string;
  title: string;
  /** ISO moment. */
  validFrom: string;
  createdBy: string | null;
  /** A translation whose source changed after the version it follows. */
  outdated: boolean;
};

export type ListRow = {
  slug: string;
  /** The version the row shows: the chosen language's, else the base language's, else the first there is. */
  shown: ListItem;
  /** False when the item has no version in the chosen language (`shown` then only lends its title). */
  inLang: boolean;
  /** Every version of the item, by language. */
  versions: Record<string, ListItem>;
};

/** The pseudo-language of the flat list: one row per version, as before the list had a language choice. */
export const ALL_VERSIONS = "all";

/**
 * In a language: one row per item (slug), in the order the items first appear.
 * With `ALL_VERSIONS`: one row per version.
 */
export function listRows(items: ListItem[], lang: string, defaultLocale: string): ListRow[] {
  const bySlug = new Map<string, Record<string, ListItem>>();
  for (const item of items) {
    const versions = bySlug.get(item.slug) ?? {};
    versions[item.lang] = item;
    bySlug.set(item.slug, versions);
  }
  if (lang === ALL_VERSIONS) return items.map((item) => ({ slug: item.slug, shown: item, inLang: true, versions: bySlug.get(item.slug)! }));
  return [...bySlug].map(([slug, versions]) => {
    const own = versions[lang];
    return { slug, shown: own ?? versions[defaultLocale] ?? Object.values(versions)[0]!, inLang: Boolean(own), versions };
  });
}
