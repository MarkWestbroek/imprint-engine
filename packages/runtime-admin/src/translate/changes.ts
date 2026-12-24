import { pageSegments, type Locales } from "./segments";

/**
 * The pure half of "translate my changes" (design/meertaligheid.md): given
 * the source as the translation knows it (`then`), the source as it is now
 * and the translation, which texts of the translation can stay and which
 * must be translated again. No React, no store, no network.
 *
 * The translation takes over the build of the source as it is now (rows,
 * widgets, images, settings), as a fresh translation does. A text stays when
 * the source did not change it: the same text at the same place, or, when a
 * block moved, the same source text anywhere on the page. Everything else —
 * a changed sentence, a new block — is a change to translate.
 */

type Json = Record<string, unknown>;
type Schemas = Parameters<typeof pageSegments>[1];

/** One text to translate again. `sourceBefore` and `before` are null for a text that is new on the page. */
export type TextChange = { path: string; where: string; sourceBefore: string | null; sourceNow: string; before: string | null };
export type DoneChange = TextChange & { after: string };

export type ChangePlan = {
  changes: TextChange[];
  /** The page in the target language with `translated` (one per change, in order) put in. */
  apply(translated: readonly string[]): { data: Json; changes: DoneChange[] };
};

/** "rows.1.cells.0.widgets.0.config.title" → "Row 2 · callout · title". */
export function whereOf(path: string, data: unknown): string {
  if (path === "title") return "Page title";
  if (path === "description") return "Page description";
  if (path === "body") return "Body";
  const m = /^rows\.(\d+)\.cells\.(\d+)\.widgets\.(\d+)\.config\.(.+)$/.exec(path);
  if (!m) return path;
  const rows = (data as { layout?: { rows?: { cells?: { widgets?: { type?: string }[] }[] }[] } } | null)?.layout?.rows;
  const type = rows?.[Number(m[1])]?.cells?.[Number(m[2])]?.widgets?.[Number(m[3])]?.type ?? "widget";
  // "items.0.label" → "items 1 label"
  const field = m[4]!.replace(/\.(\d+)(?=\.|$)/g, (_, n: string) => ` ${Number(n) + 1}`).replace(/\./g, " ");
  return `Row ${Number(m[1]) + 1} · ${type} · ${field}`;
}

export function planChanges(then: unknown, now: unknown, target: unknown, widgetSchema: Schemas, l: Locales): ChangePlan {
  const same: Locales = { ...l, from: l.to };
  const next = pageSegments(now, widgetSchema, l);
  const before = then ? pageSegments(then, widgetSchema, l) : { texts: [], paths: [] };
  const mine = pageSegments(target, widgetSchema, same);
  const sourceAt = new Map(before.paths.map((p, i) => [p, before.texts[i]!]));
  const mineAt = new Map(mine.paths.map((p, i) => [p, mine.texts[i]!]));
  // What each source text was translated as, for a block that moved.
  const memory = new Map<string, string>();
  for (const [path, text] of sourceAt) {
    const translation = mineAt.get(path);
    if (translation !== undefined && !memory.has(text)) memory.set(text, translation);
  }

  // A text that only moved was not replaced by what now stands in its old place.
  const stillSaid = new Set(next.texts);

  const kept: (string | null)[] = [];
  const changes: TextChange[] = [];
  next.paths.forEach((path, i) => {
    const text = next.texts[i]!;
    const was = sourceAt.get(path);
    const here = was === text ? mineAt.get(path) : undefined;
    const stays = here ?? memory.get(text);
    if (stays !== undefined) return kept.push(stays);
    kept.push(null);
    const replaced = was !== undefined && !stillSaid.has(was) ? was : null;
    changes.push({ path, where: whereOf(path, now), sourceBefore: replaced, sourceNow: text, before: replaced !== null ? (mineAt.get(path) ?? null) : null });
  });

  return {
    changes,
    apply(translated) {
      if (translated.length !== changes.length) throw new Error(`The translation has ${translated.length} texts, expected ${changes.length}`);
      let n = 0;
      const all = kept.map((text) => text ?? translated[n++]!);
      const data = next.apply(all);
      // Whether the page is a draft, and since when it is published, stay what they are in this language.
      const own = (target ?? {}) as Json;
      for (const keep of ["draft", "publishedAt"]) if (keep in own) data[keep] = own[keep];
      return { data, changes: changes.map((c, i) => ({ ...c, after: translated[i]! })) };
    },
  };
}

/** Whether two versions of a page say and are built the same (key order aside). */
export function samePage(a: unknown, b: unknown): boolean {
  const sorted = (v: unknown): unknown =>
    Array.isArray(v) ? v.map(sorted) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v as Json).sort(([x], [y]) => x.localeCompare(y)).map(([k, x]) => [k, sorted(x)])) : v;
  return JSON.stringify(sorted(a ?? null)) === JSON.stringify(sorted(b ?? null));
}
