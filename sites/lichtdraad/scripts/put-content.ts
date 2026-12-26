import { promises as fs } from "node:fs";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";
import { config as loadEnv } from "dotenv";
import { ContentTypeRegistry, coreContentTypeDefinitions, PageDocSchema, SiteConfigSchema } from "@imprint/content-core";
import { openContentDatabase } from "@imprint/content-core/db";
import { widgetRegistry } from "../src/widgets/registry";

loadEnv({ path: ".env.local", quiet: true });
loadEnv({ quiet: true });

/**
 * Put the pages from `content/pages/` into the database through the
 * WritableContentStore: a changed page becomes a new version, the history stays.
 * Leaves a page alone when its latest version was made in the admin, unless `--force`.
 *
 *   npm run put:content --workspace=lichtdraad                                 # every page
 *   npm run put:content --workspace=lichtdraad -- films/donker-is-de-aarde     # only these
 */
const BY = "put-content";
const OURS = new Set(["seed", BY]);

/** Without absent values, as the database returns it. */
const plain = (value: unknown): unknown => JSON.parse(JSON.stringify(value));

async function main() {
  const args = process.argv.slice(2);
  const force = args.includes("--force");
  const only = args.filter((a) => !a.startsWith("--"));
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("No database (DATABASE_URL): nothing to change.");

  const content = path.join(process.cwd(), "content");
  const { defaultLocale } = SiteConfigSchema.parse(JSON.parse(await fs.readFile(path.join(content, "site.json"), "utf8")));
  const contentTypes = ContentTypeRegistry.of(coreContentTypeDefinitions);
  const { store, close } = openContentDatabase(url, { widgets: widgetRegistry, contentTypes, defaultLocale });
  try {
    const files = (await fs.readdir(path.join(content, "pages"), { recursive: true })).filter((f) => f.endsWith(".json")).sort();
    const pages = await Promise.all(
      files.map(async (file) => {
        const doc = PageDocSchema.parse({ lang: defaultLocale, ...JSON.parse(await fs.readFile(path.join(content, "pages", file), "utf8")) });
        return { ...doc, layout: doc.layout && widgetRegistry.parseLayout(doc.layout) };
      })
    );
    const unknown = only.filter((slug) => !pages.some((p) => p.slug === slug));
    if (unknown.length) throw new Error(`No such page in content/pages: ${unknown.join(", ")}`);
    for (const page of pages.filter((p) => only.length === 0 || only.includes(p.slug))) {
      const current = await store.getItem("page", page.slug, page.lang);
      if (current && isDeepStrictEqual(plain(current.data), plain(page))) {
        console.log(`${page.slug}: unchanged`);
      } else if (current && !OURS.has(current.createdBy ?? "") && !force) {
        console.log(`${page.slug}: SKIPPED, last edited in the admin by ${current.createdBy}; --force overwrites that`);
      } else {
        await store.putItem("page", page.slug, page, { lang: page.lang, by: BY });
        console.log(`${page.slug}: new version`);
      }
    }
  } finally {
    await close();
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
