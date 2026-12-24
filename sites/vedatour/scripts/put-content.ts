import { promises as fs } from "node:fs";
import path from "node:path";
import { config as loadEnv } from "dotenv";
import { ContentTypeRegistry, coreContentTypeDefinitions, PageDocSchema, SiteConfigSchema, TranslationSchema, translationKey } from "@imprint/content-core";
import { openContentDatabase } from "@imprint/content-core/db";
import { eventsContentTypes } from "@imprint/plugin-events/content-types"; // React-free entry: this runs under tsx, not Next
import { widgetRegistry } from "../src/widgets/registry";

loadEnv({ path: ".env.local", quiet: true });
loadEnv({ quiet: true });

/**
 * Put the starting content from `content/` into the database, through the
 * WritableContentStore: each changed item becomes a new version, the history
 * stays. Pages come from `content/pages/`, the events (which the root seed does
 * not know) from `content/items/event/<slug>.json`.
 *
 * Refuses an item whose latest version was made in the admin (not by the seed
 * or by this script), unless `--force`: the file would overwrite that edit.
 * A page whose base language and translation both match the files is recorded
 * as following that base version, so the admin does not call it outdated.
 * Unchanged items are skipped. Site config and menu go through the root seed
 * (`npm run db:seed -- --site=vedatour --only=site,menu --lang=en`).
 *
 *   npm run put:content --workspace=vedatour                  # everything
 *   npm run put:content --workspace=vedatour -- page event    # only these types
 *   # on the VPS (from deploy/vps, after `docker compose build tools`):
 *   docker compose run --rm -e DATABASE_URL=… tools npm run put:content --workspace=vedatour
 */
const BY = "put-content";
const OURS = new Set(["seed", BY]);
const ITEM_TYPES = ["event"];

/** JSON with the keys in a fixed order and without absent values: Postgres (jsonb) returns a document's keys in its own order. */
function stable(value: unknown): string {
  return JSON.stringify(value, (_key, v: unknown) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(
          Object.entries(v)
            .filter(([, x]) => x !== undefined)
            .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        )
      : v
  );
}

async function jsonFiles(dir: string): Promise<string[]> {
  try {
    const entries = await fs.readdir(dir, { withFileTypes: true, recursive: true });
    return entries
      .filter((e) => e.isFile() && e.name.endsWith(".json"))
      .map((e) => path.join(e.parentPath ?? dir, e.name))
      .sort();
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw err;
  }
}

async function main() {
  const args = process.argv.slice(2);
  const force = args.includes("--force");
  const only = args.filter((a) => !a.startsWith("--"));
  const want = (type: string) => only.length === 0 || only.includes(type);
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("No database (DATABASE_URL): nothing to change.");

  const contentTypes = ContentTypeRegistry.of(coreContentTypeDefinitions, eventsContentTypes);
  const content = path.join(process.cwd(), "content");
  // The site's base language (defaultLocale in imprint.config.ts; site.json carries the same value, and this
  // script reads it there so it needs no React imports). A page file without `lang` is in it, as with the
  // seed's --lang; the store reads and writes pages in it. The plugins' types have no language of their own.
  const baseLang = SiteConfigSchema.parse(JSON.parse(await fs.readFile(path.join(content, "site.json"), "utf8"))).defaultLocale;
  const opened = openContentDatabase(url, { widgets: widgetRegistry, contentTypes, defaultLocale: baseLang });

  /** "same" = the database already said what the file says, "written" = it does now, "left" = an admin edit was left alone. */
  async function put(type: string, doc: { slug: string; lang?: string }): Promise<"same" | "written" | "left"> {
    const label = `${type} ${doc.slug}${doc.lang ? ` (${doc.lang})` : ""}`;
    const current = await opened.store.getItem(type, doc.slug, doc.lang);
    if (current && current.lang === (doc.lang ?? current.lang) && stable(current.data) === stable(doc)) {
      console.log(`${label}: unchanged`);
      return "same";
    }
    if (current && current.lang === (doc.lang ?? current.lang) && !OURS.has(current.createdBy ?? "") && !force) {
      console.log(`${label}: SKIPPED, last edited in the admin by ${current.createdBy}; --force overwrites that`);
      return "left";
    }
    await opened.store.putItem(type, doc.slug, doc, { lang: doc.lang, by: BY });
    console.log(`${label}: new version`);
    return "written";
  }

  /**
   * The files of one page are each other's translations. When the database has both the base language and a
   * translation as the files have them, the translation follows that source version: say so, or the admin calls
   * it outdated whenever the source happened to be written later.
   */
  async function follows(slug: string, lang: string) {
    const source = await opened.store.getItem("page", slug, baseLang);
    if (!source || source.lang !== baseLang) return;
    const key = translationKey("page", slug, lang);
    const version = source.txFrom.toISOString();
    const known = TranslationSchema.safeParse((await opened.store.getItem("translation", key))?.data);
    if (known.success && known.data.source.lang === baseLang && known.data.source.version === version) return;
    await opened.store.putItem("translation", key, { type: "page", item: slug, lang, source: { lang: baseLang, version } }, { by: BY });
    console.log(`page ${slug} (${lang}): follows the ${baseLang} version`);
  }

  try {
    if (want("page")) {
      const pages = [];
      for (const file of await jsonFiles(path.join(content, "pages"))) {
        const raw = JSON.parse(await fs.readFile(file, "utf8"));
        const doc = PageDocSchema.parse({ lang: baseLang, ...raw });
        // With the widgets' defaults filled in, as the store keeps it: otherwise every page looks changed.
        pages.push({ ...doc, layout: doc.layout && widgetRegistry.parseLayout(doc.layout) });
      }
      // The base language first, then its translations.
      pages.sort((a, b) => Number(a.lang !== baseLang) - Number(b.lang !== baseLang));
      // A translation follows the source when both are as the files have them. One exception: the source got a
      // new version in this run and the translation's file did not change. Then the translation still has the
      // old text, and the admin must go on showing it as behind.
      const source = new Map<string, "same" | "written">();
      for (const page of pages) {
        const result = await put("page", page);
        if (result === "left") continue;
        if (page.lang === baseLang) source.set(page.slug, result);
        else if (source.has(page.slug) && !(source.get(page.slug) === "written" && result === "same")) await follows(page.slug, page.lang);
      }
    }
    for (const type of ITEM_TYPES.filter(want)) {
      const def = contentTypes.get(type);
      for (const file of await jsonFiles(path.join(content, "items", type))) {
        // Parsed with the type's schema, so the stored document carries the defaults (lang, order, …).
        await put(type, def.schema.parse(JSON.parse(await fs.readFile(file, "utf8"))) as { slug: string; lang?: string });
      }
    }
  } finally {
    await opened.close();
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
