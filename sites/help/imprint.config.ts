import path from "node:path";
import { WidgetTypeRegistry } from "@imprint/content-core";
import { defineImprint } from "@imprint/extension-api";
import { wikiPlugin } from "@imprint/plugin-wiki";

/**
 * help.imprint-engine.nl (docs/design/help-site.md): the handbook for
 * editors as a wiki. The source is docs/handleiding.md in git; the build
 * imports it into the database (scripts/import-handleiding.ts) and the wiki
 * plugin serves it under /handleiding/…. No admin: what is written here is
 * written in the file, so the handbook travels with the code it describes.
 */
export default defineImprint({
  id: "help",
  store: {
    databaseUrl: process.env.DATABASE_URL,
    contentDir: path.join(process.cwd(), "content"),
  },
  // No pages built from widgets here: the handbook is wiki pages, rendered by the plugin.
  widgets: new WidgetTypeRegistry(),
  locales: ["nl"],
  plugins: [wikiPlugin()],
  // The wiki's types come with the plugin; of the core only the site settings.
  contentTypes: ["site"],
});
