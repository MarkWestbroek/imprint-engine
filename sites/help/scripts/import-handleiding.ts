import { readFileSync } from "node:fs";
import path from "node:path";
import { ContentTypeRegistry, coreContentTypeDefinitions } from "@imprint/content-core";
import { openContentDatabase } from "@imprint/content-core/db";
import { wikiContentTypes } from "@imprint/plugin-wiki/content-types";
import { parseHandleiding, WIKI } from "./handleiding";

/**
 * docs/handleiding.md → the wiki of help.imprint-engine.nl (docs/design/help-site.md).
 * Runs as the first step of the site's build (`npm run build`), so every
 * deploy publishes the handbook as it is in git; without DATABASE_URL (CI, a
 * local build without a database) it does nothing.
 *
 * Writes through the store only (never SQL). A version is made only where
 * something changed, so the history of a page is the history of its chapter;
 * a chapter that left the file is deleted (its history stays).
 *
 *   npm run import --workspace=help        (DATABASE_URL from .env.local / .env)
 */

for (const file of [".env.local", ".env"]) {
  try {
    for (const line of readFileSync(path.join(process.cwd(), file), "utf8").split(/\r?\n/)) {
      const m = /^([A-Z_]+)=(.*)$/.exec(line);
      if (m && process.env[m[1]!] === undefined) process.env[m[1]!] = m[2]!.replace(/^"|"$/g, "");
    }
  } catch {
    // no such file
  }
}

const SOURCE = path.resolve(process.cwd(), "../../docs/handleiding.md");
const LANG = "nl";
const BY = "handleiding.md";

/** Same keys in the same order, so stored data and new data compare as text. */
function canonical(value: unknown): string {
  return JSON.stringify(value, (_k, v) =>
    v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b))) : v
  );
}

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.log("handleiding: geen DATABASE_URL, niets geïmporteerd");
    return;
  }
  const registry = ContentTypeRegistry.of(coreContentTypeDefinitions, wikiContentTypes);
  const db = openContentDatabase(url, { contentTypes: registry });
  const { store } = db;
  const h = parseHandleiding(readFileSync(SOURCE, "utf8"));
  const counts = { nieuw: 0, gewijzigd: 0, weg: 0, gelijk: 0 };

  const put = async (type: string, slug: string, data: Record<string, unknown>) => {
    const next = registry.validate(type, { slug, lang: LANG, ...data });
    const current = await store.getItem(type, slug, LANG);
    if (current && canonical(current.data) === canonical(next)) return void counts.gelijk++;
    await store.putItem(type, slug, next, { lang: LANG, by: BY });
    counts[current ? "gewijzigd" : "nieuw"]++;
  };

  // The site settings come from content/site.json as well: this site has no admin.
  await put("site", "site", JSON.parse(readFileSync(path.join(process.cwd(), "content/site.json"), "utf8")));
  await put("wiki", WIKI, {
    title: "Handleiding",
    description: "Wat je als redacteur met Imprint doet: pagina's bouwen, inhoud beheren, de plugins voor leden en de sites die erop draaien.",
    access: "public",
  });
  for (const f of h.folders) await put("wiki-folder", f.slug, { wiki: WIKI, parent: f.parent ?? "", title: f.title, order: f.order });
  for (const p of h.pages) await put("wiki-page", p.slug, { wiki: WIKI, folder: p.folder, title: p.title, body: p.body, order: p.order, access: "public" });

  // What left the file leaves the wiki (deleting keeps the history).
  const keep = { "wiki-folder": new Set(h.folders.map((f) => f.slug)), "wiki-page": new Set(h.pages.map((p) => p.slug)) };
  for (const type of ["wiki-page", "wiki-folder"] as const) {
    for (const item of await store.listItems(type)) {
      if ((item.data as { wiki?: string }).wiki !== WIKI || keep[type].has(item.slug)) continue;
      await store.deleteItem(type, item.slug, item.lang);
      counts.weg++;
    }
  }

  console.log(
    `handleiding: ${h.pages.length} pagina's in ${h.folders.length} mappen — ` +
      `${counts.nieuw} nieuw, ${counts.gewijzigd} gewijzigd, ${counts.weg} weg, ${counts.gelijk} gelijk`
  );
  await db.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
