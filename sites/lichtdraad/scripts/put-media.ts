import { promises as fs } from "node:fs";
import path from "node:path";
import { config as loadEnv } from "dotenv";
import { ContentTypeRegistry, coreContentTypeDefinitions, FileAssetStore, inProcessPdp, userSubject } from "@imprint/content-core";
import { openContentDatabase } from "@imprint/content-core/db";
import type { AdminContext } from "@imprint/runtime-admin";
import { ingestFiles, replaceAssetFile } from "@imprint/runtime-admin/media-ingest";
import { widgetRegistry } from "../src/widgets/registry";

loadEnv({ path: ".env.local", quiet: true });
loadEnv({ quiet: true });

/**
 * Put files in the media library, public, under the slug of their file name:
 * the scores, which are not in git (README, "Partituur bij een film"). Leaves a
 * slug that already exists alone; `--replace` gives it the new file, as a new
 * version. Build the site again after that: this runs outside Next.
 *
 *   npm run put:media --workspace=lichtdraad -- public/media/partituur/*.json
 */
const BY = "put-media";
const FOLDER = "partituren";

async function main() {
  const args = process.argv.slice(2);
  const replace = args.includes("--replace");
  const files = args.filter((a) => a !== "--replace");
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("No database (DATABASE_URL): nothing to change.");
  if (!files.length) throw new Error("Give the files to add.");

  const contentTypes = ContentTypeRegistry.of(coreContentTypeDefinitions);
  const { store, close } = openContentDatabase(url, { widgets: widgetRegistry, contentTypes, defaultLocale: "nl" });
  try {
    // What ingestFiles uses of the admin, as in sites/commonground/scripts/import-pleio-files.ts.
    const assets = new FileAssetStore(process.env.ASSET_ROOT ?? path.join(process.cwd(), ".assets"), process.env.ASSET_BASE_URL ?? "/api/assets");
    const admin = { imprint: { writableStore: store, pdp: inProcessPdp, assets, media: { maxBytes: {} } } } as unknown as AdminContext;
    for (const file of files) {
      const slug = path.basename(file).replace(/\.[^.]*$/, "");
      const exists = Boolean(await store.getItem("asset", slug));
      if (exists && !replace) {
        console.log(`${slug}: already in the library, left alone`);
        continue;
      }
      const subject = userSubject(BY, "admin");
      const upload = { name: path.basename(file), bytes: new Uint8Array(await fs.readFile(file)), slug };
      const result = exists ? await replaceAssetFile(admin, subject, slug, upload, { by: BY }) : (await ingestFiles(admin, subject, [upload], { folder: FOLDER, by: BY }))[0];
      if (!result?.ok) throw new Error(`${slug}: ${result?.error}`);
      console.log(`${result.slug}: ${exists ? "replaced" : "added"}, ${result.url}`);
    }
  } finally {
    await close();
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
