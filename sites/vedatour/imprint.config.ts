import path from "node:path";
import { defineImprint } from "@imprint/extension-api";
import { betalingenPlugin } from "@imprint/plugin-betalingen";
import { locatiesPlugin } from "@imprint/plugin-locaties";
import { eventsPlugin } from "@imprint/plugin-events";
import { widgetRegistry } from "@/widgets/registry";

/**
 * vedatour.org: the tour of Vedaji through Europe. Pages and the menu `main`
 * come from the store; the meetings are events of the agenda plugin
 * (`/events`, with the map). Runs on Postgres via DATABASE_URL
 * (`postgres://…`), on `content/` without; events live in the database only.
 */
export default defineImprint({
  id: "vedatour",
  store: {
    databaseUrl: process.env.DATABASE_URL,
    contentDir: path.join(process.cwd(), "content"),
  },
  widgets: widgetRegistry,
  // English is the base language (the meetings are in English), without a prefix; the others live
  // under /nl, /fr, /de, /bg, /es and /pl with the same slugs (design/meertaligheid.md layer 4). Another
  // language: add it here, its texts in src/lib/texts.ts, and its pages and menu in the admin.
  locales: ["en", "nl", "fr", "de", "bg", "es", "pl"],
  defaultLocale: "en",
  // Tickets on the page of a meeting, paid at Mollie (docs/design/betalingen.md). Without a key nothing is for sale.
  plugins: [eventsPlugin(), betalingenPlugin({ mollieApiKey: process.env.MOLLIE_API_KEY, baseUrl: process.env.PAYMENTS_BASE_URL }), locatiesPlugin()],
  contentTypes: ["page", "menu", "theme", "site", "relations", "asset", "taglist"],
  // Unset locally (engine default: .assets/); the container points these at a volume.
  assets: {
    root: process.env.ASSET_ROOT,
    baseUrl: process.env.ASSET_BASE_URL,
    s3: {
      endpoint: process.env.ASSET_S3_ENDPOINT,
      bucket: process.env.ASSET_S3_BUCKET,
      accessKey: process.env.ASSET_S3_ACCESS_KEY,
      secretKey: process.env.ASSET_S3_SECRET_KEY,
      region: process.env.ASSET_S3_REGION,
    },
  },
  // The mail with the tickets. Without SMTP_HOST only a Mollie test key sells: real tickets must reach the buyer.
  mail: {
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : undefined,
    secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : undefined,
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    from: process.env.MAIL_FROM,
  },
  // Visits report (GoAccess from the web server's log, deploy/vps/stats.sh); unset locally.
  stats: { reportDir: process.env.STATS_REPORT_DIR },
  secrets: {
    session: process.env.SESSION_SECRET,
    ingestToken: process.env.INGEST_TOKEN,
  },
});
