import path from "node:path";
import { defineImprint } from "@imprint/extension-api";
import { prikkerPlugin } from "@imprint/plugin-prikker";
import { PREFIX } from "@/lib/paths";
import { widgetRegistry } from "@/widgets/registry";

/**
 * agendaas.nl: samen een moment prikken, zonder advertenties
 * (design/prikker-en-agenda-delen.md, fase 3). Eén plugin aan: de prikker,
 * onder /a (src/lib/paths.ts); de pagina's eromheen (home, uitleg) komen uit de store.
 * Postgres via DATABASE_URL, met de eigen tabellen van de prikker
 * (`npm run db:migrate:plugins -- --site=agendaas`). Zonder database draait de
 * site op content/ en houdt de prikker zijn agendazen in het geheugen
 * (alleen in ontwikkeling).
 */
export default defineImprint({
  id: "agendaas",
  store: {
    databaseUrl: process.env.DATABASE_URL,
    contentDir: path.join(process.cwd(), "content"),
  },
  widgets: widgetRegistry,
  locales: ["nl"],
  defaultLocale: "nl",
  plugins: [prikkerPlugin({ prefix: PREFIX })],
  // Pagina's en hun chrome; de prikker heeft geen contenttypen (eigen tabellen, design/plugin-opslag.md).
  contentTypes: ["page", "menu", "theme", "site", "relations", "asset"],
  // Lokaal leeg (engine-standaard .assets/); de container wijst ze naar een volume.
  assets: {
    root: process.env.ASSET_ROOT,
    baseUrl: process.env.ASSET_BASE_URL,
  },
  // De mails van de prikker (beheerlink, wijziglink). Zonder SMTP_HOST: in ontwikkeling staat de
  // beheerlink op het scherm; in productie kan alleen een ingelogd, bevestigd account een agendaas maken.
  mail: {
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : undefined,
    secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : undefined,
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    from: process.env.MAIL_FROM,
  },
  stats: { reportDir: process.env.STATS_REPORT_DIR },
  secrets: {
    session: process.env.SESSION_SECRET,
    ingestToken: process.env.INGEST_TOKEN,
  },
});
