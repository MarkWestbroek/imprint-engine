import { config as loadEnv } from "dotenv";
import { ContentTypeRegistry, coreContentTypeDefinitions } from "@imprint/content-core";
import { openContentDatabase } from "@imprint/content-core/db";
import { widgetRegistry } from "../src/widgets/registry";

loadEnv({ path: ".env.local", quiet: true });
loadEnv({ quiet: true });

/**
 * One-off content change (1 December 2026), through the WritableContentStore
 * so the history stays right: on the front page a card for Agendaas, under
 * the woonwagen card (same cell). Works on what is in the database, so edits
 * made in the admin stay. Idempotent: a card that is already there is left alone.
 *
 *   npm run agendaas-kaart --workspace=markwestbroek            # local (.env.local)
 *   docker compose run --rm -e DATABASE_URL=… tools npm run agendaas-kaart --workspace=markwestbroek
 */
export const AGENDAAS_KAART = {
  type: "callout",
  config: {
    title: "Ook ingeplugd: Agendaas",
    markdown: "Samen een moment kiezen, zonder advertenties en zonder account. Een klein project van mij, gebouwd op Imprint.",
    tone: "muted",
    buttonLabel: "Naar agendaas.nl",
    buttonUrl: "https://agendaas.nl",
    buttonNewTab: true,
    // The tangle of agendaas.nl behind the text, dimmed (public/agendaas-kringels.svg).
    image: "/agendaas-kringels.svg",
    imageOpacity: 30,
  },
};

type Widget = { type: string; config: Record<string, unknown> };
type Layout = { rows: { cells: { span: number; widgets: Widget[] }[] }[] };

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("No database (DATABASE_URL): nothing to change.");
  const opened = openContentDatabase(url, { widgets: widgetRegistry, contentTypes: ContentTypeRegistry.of(coreContentTypeDefinitions) });
  try {
    const page = await opened.store.getItem("page", "home");
    if (!page) throw new Error('No page "home".');
    const doc = page.data as { layout?: Layout };
    const rows = doc.layout?.rows ?? [];
    if (JSON.stringify(rows).includes("agendaas.nl")) {
      console.log("home: the Agendaas card is already there");
      return;
    }
    const cell = rows.flatMap((r) => r.cells).find((c) => c.widgets.some((w) => w.config?.buttonUrl === "/woonwagen"));
    if (!cell) throw new Error("home: no woonwagen card to put it under; add it in the studio instead.");
    cell.widgets.push(AGENDAAS_KAART);
    await opened.store.putItem("page", "home", doc, { lang: page.lang, by: "agendaas-kaart" });
    console.log("home: Agendaas card added under the woonwagen card");
  } finally {
    await opened.close();
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
