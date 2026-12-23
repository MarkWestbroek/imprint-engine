import "dotenv/config";
import { promises as fs, readFileSync } from "node:fs";
import path from "node:path";
import matter from "gray-matter";

import {
  MenuSchema,
  PageMetaSchema,
  PageDocSchema,
  ProductSchema,
  ReleaseSchema,
  SiteConfigSchema,
  ThemeSchema,
} from "@imprint/content-core";
import { openContentDatabase } from "@imprint/content-core/db";
import { ContentTypeRegistry, coreContentTypeDefinitions } from "@imprint/content-core";
import { planningContentTypes } from "@imprint/plugin-planning/content-types"; // React-free entries: this runs under tsx, not Next
import { wikiContentTypes } from "@imprint/plugin-wiki/content-types";

/**
 * One-time (idempotent) import: the v0 content files → database, plus the
 * first admin user. Existing slugs are superseded, not duplicated — running
 * this twice just adds a version to the history.
 *
 * `--only=<types>` seeds a subset (comma-separated: site, product, release,
 * page, menu, theme, relations, planning, user) — e.g. `--only=themes` to add
 * the themes to an existing database without touching edited content, or
 * `--only=relations` to (re)load the default relation rules.
 *
 * `--lang=nl`: the site's base language (its `defaultLocale`). A product or
 * page file that names no `lang` is seeded in it; without the flag that is the
 * `defaultLocale` of the site's site.json, else "en". A translation is a file
 * of its own that names its `lang` (pages/<slug>.en.json).
 *
 * `--new` leaves the pages and menus that already exist alone: for adding a
 * new page or menu from the files to a live site whose pages are edited in
 * the admin (`--only=page,menu --new`).
 *
 * `--slug=<slugs>` (comma-separated) seeds only the pages and menus with those
 * slugs: one menu from its file again, the others left as edited
 * (`--only=menu --slug=main-hi`).
 */

const siteArg = process.argv.find((a) => a.startsWith("--site="))?.slice(7) ?? "musicbrain";
const CONTENT_DIR = path.join(process.cwd(), "sites", siteArg, "content");

/** The site's own base language, from its site.json (`defaultLocale`); undefined when it names none. */
function siteBaseLang(): string | undefined {
  try {
    const site = JSON.parse(readFileSync(path.join(CONTENT_DIR, "site.json"), "utf8")) as { defaultLocale?: unknown };
    return typeof site.defaultLocale === "string" ? site.defaultLocale : undefined;
  } catch {
    return undefined;
  }
}

const baseLang = process.argv.find((a) => a.startsWith("--lang="))?.slice(7) ?? siteBaseLang() ?? "en";
/** A file without `lang` is in the site's base language. */
const inBaseLang = (data: unknown): unknown =>
  data && typeof data === "object" && !("lang" in data) ? { ...data, lang: baseLang } : data;

const onlyArg = process.argv.find((a) => a.startsWith("--only="))?.slice(7);
const only = onlyArg
  ? new Set(onlyArg.split(",").map((s) => s.trim().replace(/s$/, "")))
  : null;
/** Should this section run? (no --only = everything). Singularise both sides
 * so `--only=relations` (plural) matches the `want("relations")` call. */
const want = (type: string) => !only || only.has(type.replace(/s$/, ""));

const onlyNew = process.argv.includes("--new");
const slugArg = process.argv.find((a) => a.startsWith("--slug="))?.slice(7);
const slugs = slugArg ? new Set(slugArg.split(",").map((s) => s.trim())) : null;

async function json(file: string): Promise<unknown> {
  return JSON.parse(await fs.readFile(file, "utf8"));
}

async function listFiles(dir: string, ext: string): Promise<string[]> {
  try {
    const entries = await fs.readdir(dir, { withFileTypes: true, recursive: true });
    return entries
      .filter((e) => e.isFile() && e.name.endsWith(ext))
      .map((e) => path.join(e.parentPath ?? dir, e.name));
  } catch {
    return [];
  }
}

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set (create .env from .env.example)");
  // Backend by URL scheme (mysql:// or postgres://) — architecture.md §0.
  // MusicBrain's plugins: the demo content has a planning board, and the default
  // relation rules must include the plugins' (they are seeded as the relations document).
  const contentTypes = ContentTypeRegistry.of(coreContentTypeDefinitions, planningContentTypes, wikiContentTypes);
  // The base language as well: `--new` looks an existing page up in it.
  const opened = openContentDatabase(url, { contentTypes, defaultLocale: baseLang });
  const store = opened.store;
  const by = "seed";
  /** With `--new`: whether this page or menu is not in the store yet (an existing one is skipped, and said so). */
  const mag = async (type: "page" | "menu", slug: string, lang?: string): Promise<boolean> => {
    if (slugs && !slugs.has(slug)) return false;
    if (!onlyNew || !(await store.getItem(type, slug, lang))) return true;
    console.log(`${type.padEnd(9)} = ${slug} already exists, skipped`);
    return false;
  };

  // site config
  if (want("site")) {
    const site = SiteConfigSchema.parse(await json(path.join(CONTENT_DIR, "site.json")));
    await store.putItem("site", "site", site, { by });
    console.log("site      ✓ site.json");
  }

  // products
  if (want("product")) {
    for (const file of await listFiles(path.join(CONTENT_DIR, "products"), ".json")) {
      const product = ProductSchema.parse(inBaseLang(await json(file)));
      await store.putItem("product", product.slug, product, { lang: product.lang, by });
      console.log(`product   ✓ ${product.slug} (${product.lang})`);
    }
  }

  // releases — slug = project-version
  if (want("release")) {
    for (const file of await listFiles(path.join(CONTENT_DIR, "releases"), ".json")) {
      const release = ReleaseSchema.parse(await json(file));
      const slug = `${release.project}-${release.version}`;
      await store.putItem("release", slug, release, { by });
      console.log(`release   ✓ ${slug}`);
    }
  }

  if (want("page")) {
    // markdown pages: publishedAt doubles as valid_from (S6)
    for (const file of await listFiles(path.join(CONTENT_DIR, "pages"), ".md")) {
      const { data, content } = matter(await fs.readFile(file, "utf8"));
      const meta = PageMetaSchema.parse(inBaseLang(data));
      if (!(await mag("page", meta.slug, meta.lang))) continue;
      await store.putItem(
        "page",
        meta.slug,
        { ...meta, body: content.trim() },
        {
          lang: meta.lang,
          validFrom: meta.publishedAt ? new Date(meta.publishedAt) : undefined,
          by,
        }
      );
      console.log(`page      ✓ ${meta.slug} (${meta.lang})`);
    }

    // composed pages (widget layouts)
    // The base language first: a translation written before its source would look outdated in the admin.
    const docs = [];
    for (const file of await listFiles(path.join(CONTENT_DIR, "pages"), ".json")) docs.push(PageDocSchema.parse(inBaseLang(await json(file))));
    docs.sort((x, y) => Number(x.lang !== baseLang) - Number(y.lang !== baseLang));
    for (const doc of docs) {
      if (!(await mag("page", doc.slug, doc.lang))) continue;
      await store.putItem("page", doc.slug, doc, { lang: doc.lang, by });
      console.log(`page      ✓ ${doc.slug} (${doc.lang}, layout)`);
    }
  }

  // menus
  if (want("menu")) {
    for (const file of await listFiles(path.join(CONTENT_DIR, "menus"), ".json")) {
      const menu = MenuSchema.parse(await json(file));
      // `main.en.json` is the menu in English; `main.json` the one in the base language.
      const lang = /\.([a-z]{2})\.json$/.exec(file)?.[1] ?? baseLang;
      if (!(await mag("menu", menu.name, lang))) continue;
      await store.putItem("menu", menu.name, menu, { lang, by });
      console.log(`menu      ✓ ${menu.name} (${lang})`);
    }
  }

  // themes
  if (want("theme")) {
    for (const file of await listFiles(path.join(CONTENT_DIR, "themes"), ".json")) {
      const theme = ThemeSchema.parse(await json(file));
      await store.putItem("theme", theme.name, theme, { by });
      console.log(`theme     ✓ ${theme.name}`);
    }
  }

  // relation rules (referential integrity between content types)
  if (want("relations")) {
    const rules = contentTypes.relations();
    await store.putItem("relations", "relations", { rules }, { by });
    console.log(`relations ✓ ${rules.length} default rules`);
  }

  // demo planning board (dynamic content; a starting example of the feature)
  if (want("planning")) {
    const owner = process.env.SEED_ADMIN_USER ?? "admin";
    await store.putItem(
      "planning",
      "roadmap",
      {
        slug: "roadmap",
        name: "Planning",
        product: "cortex",
        description: "Van idee tot geproduceerd bord.",
        phases: [
          { key: "backlog", label: "Backlog", order: 0 },
          { key: "onderhanden", label: "Onderhanden", order: 1 },
          { key: "beta", label: "Bestelbaar / beta", order: 2 },
          { key: "live", label: "Geproduceerd / live", order: 3 },
        ],
      },
      { by }
    );

    // Only link components that actually exist, so a fresh (file-only) seed
    // doesn't trip referential integrity.
    const haveComponents = new Set((await store.listItems("component")).map((c) => c.slug));
    const link = (slug: string, version?: string) =>
      haveComponents.has(slug) ? { component: slug, ...(version && { componentVersion: version }) } : {};

    const cards: { slug: string; title: string; status: string; body?: string; comp?: [string, string?] }[] = [
      { slug: "roadmap-vcf8", title: "VCF8 module", status: "backlog", body: "8-kanaals filter — ontwerpfase." },
      { slug: "roadmap-vca8", title: "VCA8 module", status: "onderhanden", body: "Layout bijna rond." },
      { slug: "roadmap-busboard", title: "Busboard", status: "beta", comp: ["busboard-v2", "v2.0"] },
      { slug: "roadmap-adc8", title: "ADC8", status: "beta", comp: ["adc8", "v1.2"] },
      { slug: "roadmap-dac8", title: "DAC8", status: "beta", comp: ["dac8"] },
      { slug: "roadmap-website", title: "MusicBrain website", status: "live", body: "De site die je nu bekijkt." },
    ];
    let order = 0;
    let prevStatus = "";
    for (const c of cards) {
      if (c.status !== prevStatus) { order = 0; prevStatus = c.status; }
      await store.putItem(
        "planning-item",
        c.slug,
        {
          slug: c.slug,
          title: c.title,
          planning: "roadmap",
          status: c.status,
          owner,
          body: c.body ?? "",
          order: order++,
          ...(c.comp ? link(c.comp[0], c.comp[1]) : {}),
        },
        { by }
      );
    }
    console.log(`planning  ✓ roadmap (${cards.length} cards)`);
  }

  // first admin user — later ones go through /admin/users or `npm run user`
  if (want("user")) {
    const name = process.env.SEED_ADMIN_USER ?? "admin";
    const password = process.env.SEED_ADMIN_PASSWORD;
    const userStore = opened.users;
    if (!password) {
      console.log("user      ! SEED_ADMIN_PASSWORD empty — no admin user created");
    } else if (await userStore.get(name)) {
      console.log(`user      = ${name} already exists, skipped`);
    } else {
      await userStore.create(name, password, "admin");
      console.log(`user      ✓ ${name} (admin)`);
    }
  }

  await opened.close();
  console.log("Done.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
