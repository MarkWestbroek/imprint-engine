import { promises as fs } from "node:fs";
import path from "node:path";
import { config as loadEnv } from "dotenv";
import { ContentTypeRegistry, coreContentTypeDefinitions, FileAssetStore, inProcessPdp, userSubject } from "@imprint/content-core";
import { openContentDatabase } from "@imprint/content-core/db";
import type { AdminContext } from "@imprint/runtime-admin";
import { ingestFiles } from "@imprint/runtime-admin/media-ingest";
import { widgetRegistry } from "../src/widgets/registry";

loadEnv({ path: ".env.local", quiet: true });
loadEnv({ quiet: true });

/**
 * Put files in the media library, public, under the slug of their file name:
 * the scores, which are not in git (README, "Partituur bij een film"). Leaves a
 * slug that already exists alone; replace that file in the admin.
 *
 *   npm run put:media --workspace=lichtdraad -- public/media/partituur/*.json
 */
const BY = "put-media";
const FOLDER = "partituren";

async function main() {
  const files = process.argv.slice(2);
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
      if (await store.getItem("asset", slug)) {
        console.log(`${slug}: already in the library, left alone`);
        continue;
      }
      const [result] = await ingestFiles(admin, userSubject(BY, "admin"), [{ name: path.basename(file), bytes: new Uint8Array(await fs.readFile(file)), slug }], { folder: FOLDER, by: BY });
      if (!result?.ok) throw new Error(`${slug}: ${result?.error}`);
      console.log(`${result.slug}: added, ${result.url}`);
    }
  } finally {
    await close();
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
