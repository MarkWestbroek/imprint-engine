import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { prerenderToNodeStream } from "react-dom/static";
import { FileContentStore, localeHref, localeReadOptions } from "@imprint/content-core";
import { EventSchema, parseCoordinates } from "@imprint/plugin-events";
import { PageRenderer, type WidgetContext } from "@imprint/runtime-admin";
import { textsFor } from "../src/lib/texts";
import { widgetComponents } from "../src/widgets/components";
import { widgetRegistry } from "../src/widgets/registry";

/** The starting content is valid, complete in every language, and its internal links lead somewhere. */

const CONTENT = path.resolve(import.meta.dirname, "../content");
const COUNTRIES = ["belgium", "bulgaria", "germany", "luxembourg", "netherlands"];
const LOCALES = ["en", "nl", "fr", "de", "bg", "es"]; // as imprint.config.ts
const store = new FileContentStore(CONTENT, { widgets: widgetRegistry, defaultLocale: "en", locales: LOCALES });
const inLang = (locale: string) => localeReadOptions(locale, "en");
const events = readdirSync(path.join(CONTENT, "items/event")).map((f) => ({
  file: f,
  event: EventSchema.parse(JSON.parse(readFileSync(path.join(CONTENT, "items/event", f), "utf8"))),
}));

async function renderHtml(element: React.ReactElement): Promise<string> {
  const { prelude } = await prerenderToNodeStream(element);
  let html = "";
  for await (const chunk of prelude) html += chunk;
  return html;
}

describe("vedatour.org: the starting content", () => {
  it("has the same pages and menu in every language", async () => {
    for (const locale of LOCALES) {
      const pages = await store.listPages(inLang(locale));
      // The pages per country are in English first; a translation follows once the English text is settled.
      assert.deepEqual(pages.map((p) => p.slug).sort(), [...(locale === "en" ? COUNTRIES : []), "home", "privacy", "vedaji"].sort(), locale);
      for (const p of pages) assert.equal(p.lang, locale, p.slug);
      const menu = await store.getMenu("main", inLang(locale));
      assert.deepEqual(menu?.items.map((i) => i.page ?? i.url), ["home", "/events", "vedaji"], locale);
      if (locale !== "en") assert.notEqual(textsFor(locale).menu, textsFor("en").menu, locale);
    }
  });

  it("renders every page, with links that stay in the language and exist", async () => {
    for (const locale of LOCALES) {
      const known = new Set(["home", "privacy", "vedaji", "events", ...COUNTRIES].map((s) => localeHref(locale, s === "home" ? "" : s, "en")));
      for (const page of await store.listPages(inLang(locale))) {
        assert.ok(page.layout, page.slug);
        const ctx: WidgetContext = { store, writableStore: null, readOptions: inLang(locale), locale, pathPrefix: locale === "en" ? undefined : `/${locale}` };
        const html = await renderHtml(<PageRenderer page={{ ...page, title: "", layout: page.layout }} viewers={widgetComponents} ctx={ctx} />);
        assert.ok(html.length > 200, `${page.slug} (${locale})`);
        for (const m of html.matchAll(/href="(\/[^"]*)"/g)) {
          // A file of the site itself (the portrait) must be there; every other address must be a page.
          if (m[1]!.startsWith("/media/")) assert.ok(existsSync(path.resolve(import.meta.dirname, "../public" + m[1])), `${page.slug} (${locale}): no file ${m[1]}`);
          else assert.ok(known.has(m[1]!), `${page.slug} (${locale}) links to ${m[1]}`);
        }
      }
    }
  });

  it("has the meetings on the map, without a time that nobody gave", () => {
    assert.equal(events.length, 6);
    for (const { file, event } of events) {
      assert.equal(file, `${event.slug}.json`);
      assert.ok(parseCoordinates(event.coordinates), event.slug);
      assert.ok(event.timeToCome, event.slug);
      assert.equal(event.address, "", `${event.slug}: private addresses are not on the site`);
    }
  });
});
