import path from "node:path";
import { defineImprint } from "@imprint/extension-api";
import { createElement } from "react";
import { patchesPlugin } from "@imprint/plugin-patches";
import { planningPlugin } from "@imprint/plugin-planning";
import { wikiPlugin } from "@imprint/plugin-wiki";
import { widgetRegistry } from "@/widgets/registry";

/**
 * MusicBrain — the instance description (architecture.md §0: the composition
 * root). Everything site-specific that the engine needs to know is declared
 * here, once; `src/lib/content.ts` turns it into the live instance.
 *
 * Secrets live in the environment (.env.local) and are read here, nowhere
 * else: the rest of the site gets them from the instance. DATABASE_URL picks
 * the backend by its scheme; without it the site builds from `content/`.
 */
export default defineImprint({
  id: "musicbrain",
  store: {
    databaseUrl: process.env.DATABASE_URL,
    contentDir: path.join(process.cwd(), "content"),
  },
  widgets: widgetRegistry,
  // Site-wide capabilities (design/fase-5): content types, admin screens and menu items come with them.
  plugins: [
    planningPlugin(),
    wikiPlugin(),
    // The patch pool (doc/plans/patch-pool.md in the MusicBrain repo): the editor opens a patch by slug;
    // the demo is the site's take widget, loaded lazily so Node scripts importing this config stay React-free.
    patchesPlugin({
      editorUrl: "https://editor.musicbrain.nl/",
      // The firmware's modules are components "sw-<type>" (publish_software.py): without
      // the "tp_mmb_" prefix, "_" as "-" (tp_mmb_tape_echo → sw-tape-echo).
      moduleComponent: (type) => `sw-${type.replace(/^tp_mmb_/, "").replace(/_/g, "-")}`,
      demo: async (audio) => createElement((await import("./src/components/take-demo")).TakeDemo, { audio }),
      // The folders of the editor's library (its field `folder` on a patch), in the editor's order.
      // The standard-set script keeps its own ids as tags (basisset, mmb-<name>, mmb-v-<hash>): not for visitors.
      hideTag: (tag) => tag === "basisset" || tag.startsWith("mmb-"),
      folders: ["Klassiekers", "VCO", "Wavetable", "FM", "Physical modelling", "Sampling", "SID", "Stemmen", "Drums", "Generatief", "Effect", "Onderzoek", "Test"],
    }),
  ],
  // Keep the cookie name this site has always used, so nobody is logged out.
  session: { cookie: "imprint_session", hours: 12 },
  assets: {
    root: process.env.ASSET_ROOT,
    baseUrl: process.env.ASSET_BASE_URL,
    // A bucket of its own (design/beeldbibliotheek.md §8) when ASSET_S3_* is set; else on disk.
    s3: {
      endpoint: process.env.ASSET_S3_ENDPOINT,
      bucket: process.env.ASSET_S3_BUCKET,
      accessKey: process.env.ASSET_S3_ACCESS_KEY,
      secretKey: process.env.ASSET_S3_SECRET_KEY,
      region: process.env.ASSET_S3_REGION,
    },
  },
  // The patch editor puts recordings in the library through /api/media (design/beeldbibliotheek.md §12.4).
  // MEDIA_CORS_ORIGINS adds origins, comma-separated (e.g. the editor's dev server).
  media: {
    cors: ["https://editor.musicbrain.nl", ...(process.env.MEDIA_CORS_ORIGINS ?? "").split(",")],
  },
  // Visits report (GoAccess from the web server's log, deploy/vps/stats.sh); unset locally.
  stats: { reportDir: process.env.STATS_REPORT_DIR },
  secrets: {
    session: process.env.SESSION_SECRET,
    ingestToken: process.env.INGEST_TOKEN,
    githubWebhook: process.env.GITHUB_WEBHOOK_SECRET,
    publish: { url: process.env.PUBLISH_URL, token: process.env.PUBLISH_TOKEN },
  },
});
