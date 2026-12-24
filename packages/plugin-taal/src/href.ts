/**
 * The addresses of the language training (pure: client, server and Node
 * scripts). `/<ui>/<pakket>/<les>`: the first segment is the language of the
 * interface (design/meertaligheid.md, layer 4), the second the lesson package,
 * named after the language it teaches, in that language.
 *
 *   /pl/nederlands/dit-en-dat   Polish interface, the Dutch package
 *   /pl/nederlands/grammatica/tegenwoordige-tijd   a topic of its grammar reference
 *   /pl/nederlands/woorden      "check a word": article, plural, verb forms
 */

/** Language taught → the name of its package in the address. */
export const PAKKETTEN: Record<string, string> = { nl: "nederlands", pl: "polski", it: "italiano", de: "deutsch", hi: "hindi", pa: "punjabi" };

export const pakketNaam = (taal: string): string => PAKKETTEN[taal] ?? taal;

/** The language a package name stands for, or null. */
export const pakketTaal = (naam: string): string | null =>
  Object.entries(PAKKETTEN).find(([, n]) => n === naam)?.[0] ?? null;

export const pakketHref = (ui: string, taal: string): string => `/${ui}/${pakketNaam(taal)}`;

/** The name of a lesson in the address: its slug, else its id. */
export const lesSlug = (les: { id: string; slug?: string }): string => les.slug || les.id;

export const lesHref = (ui: string, les: { id: string; slug?: string; taal: string }): string =>
  `${pakketHref(ui, les.taal)}/${lesSlug(les)}`;

/**
 * The grammar reference of a package: `/pl/nederlands/grammatica`, a topic
 * under it. The word is Dutch like the lesson names, and no lesson may be
 * called so (the site's check).
 */
export const GRAMMATICA = "grammatica";

export const grammaticaHref = (ui: string, taal: string, slug?: string): string =>
  `${pakketHref(ui, taal)}/${GRAMMATICA}${slug ? `/${slug}` : ""}`;

/** "Check a word": `/pl/nederlands/woorden`. Reserved like `grammatica`. */
export const WOORDEN = "woorden";

export const woordenHref = (ui: string, taal: string): string => `${pakketHref(ui, taal)}/${WOORDEN}`;

/** A file name (`01-dit-en-dat.md`) → the slug of the lesson (`dit-en-dat`). */
export const slugFromFile = (file: string): string =>
  file
    .replace(/^.*[\\/]/, "")
    .replace(/\.md$/, "")
    .replace(/^\d+-/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
