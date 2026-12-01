import "dotenv/config";
import { promises as fs } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { migratePluginStorage, openContentDatabase, type PluginStorageSpec } from "@imprint/content-core/db";

/**
 * `npm run db:migrate:plugins -- --site=<name>` — the own tables of the
 * site's plugins (design/plugin-opslag.md), after `db:migrate[:pg]` and
 * before the build; deploy.sh runs it in the same step.
 *
 * Which plugins: the site's `@imprint/plugin-*` dependencies whose package
 * exports `./storage` (a React-free entry with `pluginStorage`). Read from
 * package.json rather than from imprint.config.ts, because the config pulls
 * in the plugins' React halves. A plugin the site depends on but has not
 * switched on gets its (empty) tables too; that is harmless.
 */
const site: string | undefined = process.argv.find((a) => a.startsWith("--site="))?.slice(7);
if (!site) {
  console.error("gebruik: npm run db:migrate:plugins -- --site=<naam>");
  process.exit(2);
}
const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL ontbreekt");
  process.exit(2);
}

async function main(): Promise<void> {
  const root = process.cwd();
  const readJson = async (file: string) => JSON.parse(await fs.readFile(file, "utf8")) as Record<string, unknown>;
  const sitePkg = await readJson(path.join(root, "sites", site, "package.json"));
  const deps = Object.keys({ ...(sitePkg.dependencies as object), ...(sitePkg.devDependencies as object) }).filter((d) => d.startsWith("@imprint/plugin-"));

  const opened = openContentDatabase(url);
  try {
    let done = 0;
    for (const dep of deps) {
      const dir = path.join(root, "node_modules", dep);
      const pkg = await readJson(path.join(dir, "package.json"));
      const entry = (pkg.exports as Record<string, string> | undefined)?.["./storage"];
      if (!entry) continue;
      const mod = (await import(pathToFileURL(path.join(dir, entry)).href)) as { pluginStorage?: { name: string; storage: PluginStorageSpec } };
      if (!mod.pluginStorage) throw new Error(`${dep}/storage exports no pluginStorage`);
      const { name, storage } = mod.pluginStorage;
      const folder = storage.migrations[opened.dialect];
      if (!folder) {
        console.warn(`plugin ${name}: geen migraties voor ${opened.dialect}; de plugin werkt op deze site zonder eigen tabellen niet`);
        continue;
      }
      await migratePluginStorage(opened.handle, name, path.join(dir, folder));
      console.log(`plugin ${name}: tabellen bijgewerkt`);
      done++;
    }
    if (done === 0) console.log(`${site}: geen plugins met eigen tabellen`);
  } finally {
    await opened.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
