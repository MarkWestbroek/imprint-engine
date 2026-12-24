/**
 * The pure half of "translate this page" (design/meertaligheid.md): which
 * strings of a page are text for a reader, and how the translated strings go
 * back in. Everything else — slugs, tags, enums, images, addresses — stays as
 * it is; internal links are moved to the target language's prefix. No React,
 * no store, no network.
 */

type Json = Record<string, unknown>;
type FieldSchema = { enum?: unknown; format?: unknown; properties?: Record<string, FieldSchema>; items?: FieldSchema; [key: string]: unknown };

/** Field names that hold a reference or a setting, never text for a reader. */
const NOT_TEXT = /^(slug|lang|type|id|tag|tags|group|tone|style|variant|align|icon|image|src|access|annotations|publishedAt|ogImage|page|item)$|(url|href)$/i;
const LINK_FIELD = /(url|href)$/i;
const NOT_PROSE = /^(\/|#|https?:|mailto:|tel:|asset:)/i;

const isText = (key: string, value: unknown, schema?: FieldSchema): value is string =>
  typeof value === "string" &&
  /\p{L}/u.test(value) &&
  !NOT_TEXT.test(key) &&
  !NOT_PROSE.test(value.trim()) &&
  !schema?.enum &&
  !schema?.format &&
  !schema?.["x-imprint"];

export type Locales = { from: string; to: string; defaultLocale: string; locales: readonly string[] };

/** An internal address in the target language: `/events` → `/nl/events`, `/nl/x` → `/x` towards the base language. */
export function localizeHref(href: string, { from, to, defaultLocale, locales }: Locales): string {
  if (!href.startsWith("/") || href.startsWith("//") || /^\/(api|media|admin)(\/|$)/.test(href)) return href;
  const [path = "", rest = ""] = [href.replace(/[?#].*$/, ""), href.slice(href.replace(/[?#].*$/, "").length)];
  const first = path.split("/")[1] ?? "";
  let bare = path;
  if (first === from && from !== defaultLocale) bare = path.slice(from.length + 1) || "/";
  else if (locales.includes(first) && first !== defaultLocale) return href; // already points into a language
  const out = to === defaultLocale ? bare : bare === "/" ? `/${to}` : `/${to}${bare}`;
  return out + rest;
}

/** The targets of Markdown links, moved to the target language. */
export const localizeMarkdownLinks = (markdown: string, l: Locales) =>
  markdown.replace(/\]\((\/[^)\s]*)/g, (_, href: string) => `](${localizeHref(href, l)}`);

/** `path` places a text in the page ("title", "rows.0.cells.0.widgets.1.config.markdown"). */
type Slot = { path: string; get(): string; set(value: string): void };

function walk(node: unknown, schema: FieldSchema | undefined, slots: Slot[], l: Locales, path: string): void {
  if (Array.isArray(node)) {
    node.forEach((child, i) => walk(child, schema?.items, slots, l, `${path}.${i}`));
    return;
  }
  if (!node || typeof node !== "object") return;
  const obj = node as Json;
  for (const [key, value] of Object.entries(obj)) {
    const field = schema?.properties?.[key];
    if (typeof value === "string") {
      if (LINK_FIELD.test(key)) obj[key] = localizeHref(value, l);
      else if (isText(key, value, field)) slots.push({ path: `${path}.${key}`, get: () => obj[key] as string, set: (v) => (obj[key] = localizeMarkdownLinks(v, l)) });
    } else if (Array.isArray(value) && value.every((v) => typeof v === "string")) {
      continue; // a list of tags or references
    } else walk(value, field, slots, l, `${path}.${key}`);
  }
}

/**
 * A copy of a page's data with its reader-facing strings collected: `texts`
 * to translate, and `apply(translated)` returning the page with them put
 * back (same order, same count). `paths` says where each text is, in the
 * same order. Widget configs are read with their schema, so an enum or a
 * library image is never offered for translation.
 */
export function pageSegments(
  data: unknown,
  widgetSchema: (type: string) => FieldSchema | undefined,
  l: Locales
): { texts: string[]; paths: string[]; apply(translated: readonly string[]): Json } {
  const copy = structuredClone(data ?? {}) as Json & { layout?: { rows?: { cells?: { widgets?: { type: string; config?: unknown }[] }[] }[] } };
  const slots: Slot[] = [];
  for (const key of ["title", "description", "body"]) {
    const value = copy[key];
    if (typeof value === "string" && /\p{L}/u.test(value)) slots.push({ path: key, get: () => copy[key] as string, set: (v) => (copy[key] = key === "body" ? localizeMarkdownLinks(v, l) : v) });
  }
  (copy.layout?.rows ?? []).forEach((row, r) =>
    (row.cells ?? []).forEach((cell, c) =>
      (cell.widgets ?? []).forEach((widget, w) => walk(widget.config, widgetSchema(widget.type), slots, l, `rows.${r}.cells.${c}.widgets.${w}.config`))
    )
  );
  copy.lang = l.to;
  return {
    texts: slots.map((s) => s.get()),
    paths: slots.map((s) => s.path),
    apply(translated) {
      if (translated.length !== slots.length) throw new Error(`The translation has ${translated.length} texts, expected ${slots.length}`);
      slots.forEach((s, i) => s.set(translated[i]!));
      return copy;
    },
  };
}
