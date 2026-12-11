import path from "node:path";
import { defineImprint } from "@imprint/extension-api";
import { widgetRegistry } from "@/widgets/registry";

/**
 * pi-utrecht.nl: Mark's practice for Postural Integration (PI), bodywork in
 * Utrecht. Replaces the WordPress site on pi.markwestbroek.nl. Pages and the
 * menu `main` come from the store; no plugins. Runs on Postgres via
 * DATABASE_URL (`postgres://…`), on `content/` without. The starting texts
 * are in content/ (see README).
 */
export default defineImprint({
  id: "pi",
  store: {
    databaseUrl: process.env.DATABASE_URL,
    contentDir: path.join(process.cwd(), "content"),
  },
  widgets: widgetRegistry,
  // Dutch is the base language (no prefix); English pages live under /en with the same slugs
  // (design/meertaligheid.md layer 4). Every page has both languages.
  locales: ["nl", "en"],
  defaultLocale: "nl",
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
  // Outbound mail for the contact form (widget `contact`), which mails to CONTACT_TO: set on the
  // server, never in a page. Without SMTP_HOST there is no mail and the form says so.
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
