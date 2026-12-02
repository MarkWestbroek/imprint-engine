import assert from "node:assert/strict";
import path from "node:path";
import { describe, it } from "node:test";
import type { ReactElement } from "react";
import { prerenderToNodeStream } from "react-dom/static";

import { FileContentStore } from "@imprint/content-core";
import { PageRenderer, type WidgetContext } from "@imprint/runtime-admin";
import { widgetComponents } from "../src/widgets/components";
import { widgetRegistry } from "../src/widgets/registry";
import { standardWidgets, standardWidgetsWithoutExample } from "@imprint/widgets-standard/schemas";

/**
 * Exit criterion of Fase 2 (architecture.md §7): this site renders a page from
 * its content store with the same engine renderer as MusicBrain, through its
 * own, smaller widget selection.
 */

const CONTENT = path.resolve(import.meta.dirname, "../content");

async function renderHtml(element: ReactElement): Promise<string> {
  const { prelude } = await prerenderToNodeStream(element);
  let html = "";
  for await (const chunk of prelude) html += chunk;
  return html;
}

describe("Imprint site: pages through the shared renderer", () => {
  it("picks its own standard widgets and knows none of MusicBrain's domain widgets", () => {
    assert.deepEqual(widgetRegistry.names(), [
      "hero", "text", "specs", "table", "accordion", "callout", "image", "album", "divider",
      // the 0.12 batch (design/plank-widgets-en-plugins.md §2), minus audio
      "quote", "code", "mermaid", "v3model", "tabs", "cards", "buttons", "logos", "toc", "breadcrumb",
      "file", "pdf", "timeline", "mediatext", "people", "testimonial", "pricing",
      // the site's own gallery widget (/gemaakt-met)
      "showcase",
      // and its plugin catalogue (/plugins)
      "plugins",
      // and the widget catalogue (/widgets)
      "widgets",
    ]);
    assert.deepEqual(Object.keys(widgetComponents).sort(), [...widgetRegistry.names()].sort());
    assert.throws(() => widgetRegistry.parse({ type: "planning", config: {} }), /Unknown widget type "planning"/);
  });

  it("renders the example page from content/ with the engine renderer", async () => {
    const store = new FileContentStore(CONTENT, { widgets: widgetRegistry });
    const page = await store.getPage("techniek");
    assert.ok(page?.layout, "the example page is a composed page");
    const ctx: WidgetContext = { store, writableStore: null, readOptions: {} };

    const html = await renderHtml(
      <PageRenderer page={{ ...page, layout: page.layout }} viewers={widgetComponents} ctx={ctx} />
    );
    assert.match(html, /<h1[^>]*>Zo rendert Imprint deze pagina<\/h1>/, "page title");
    assert.match(html, /Deze pagina komt uit de <em[^>]*>database<\/em>/, "hero with accent word");
    assert.match(html, /<table/, "table widget");
    assert.match(html, /<details/, "accordion widget");
    assert.match(html, /href="https:\/\/github.com\/MarkWestbroek\/imprint-engine"/, "callout button");
    assert.match(html, /--cols:2fr 1fr/, "a 2|1 row keeps its column spans");
  });

  it("renders the gallery of sites made with Imprint", async () => {
    const store = new FileContentStore(CONTENT, { widgets: widgetRegistry });
    const page = await store.getPage("gemaakt-met");
    assert.ok(page?.layout, "the gallery is a composed page");
    const ctx: WidgetContext = { store, writableStore: null, readOptions: {} };

    const html = await renderHtml(
      <PageRenderer page={{ ...page, layout: page.layout }} viewers={widgetComponents} ctx={ctx} />
    );
    for (const name of ["MusicBrain", "Paratmos", "Agendaas", "Inrichting"]) {
      assert.match(html, new RegExp(`<h3[^>]*>${name}</h3>`), `card for ${name}`);
    }
    assert.match(html, /<a class="showcase-shot" href="https:\/\/musicbrain.nl"/, "the screenshot links to the site");
    assert.match(html, /src="\/showcase\/musicbrain.jpg"/, "screenshot from public/");
    assert.match(html, /<li><a href="\/plugins#wiki">wiki<\/a><\/li>/, "plugins as tags that link to the catalogue");
    assert.match(html, /geen: alleen pagina(&#x27;|')s en widgets/, "a site without plugins says so");
    assert.doesNotMatch(html, /href="[^"]*inrichting/, "a site behind a login has no link");
    assert.match(html, /is-besloten/, "and shows its status");
  });

  it("renders the plugin catalogue, and the gallery only names plugins it has a card for", async () => {
    const store = new FileContentStore(CONTENT, { widgets: widgetRegistry });
    const page = await store.getPage("plugins");
    assert.ok(page?.layout, "the catalogue is a composed page");
    const ctx: WidgetContext = { store, writableStore: null, readOptions: {} };

    const html = await renderHtml(
      <PageRenderer page={{ ...page, layout: page.layout }} viewers={widgetComponents} ctx={ctx} />
    );
    assert.match(html, /<article class="plugcat-card" id="wiki">/, "the card's anchor is the plugin's name");
    assert.match(html, /<h3[^>]*>Wiki(&#x27;|')s<\/h3>/, "with the name a visitor reads");
    assert.match(html, /<a href="https:\/\/paratmos.nl\/kennisbank"[^>]*>Paratmos/, "a site links to where the plugin is at work");
    assert.match(html, /<a href="\/gemaakt-met">Omnium<\/a>/, "and to the gallery when there is no such place");
    assert.match(html, /<a class="plugcat-shot" href="\/plugins\/annotations.jpg"/, "a picture of the plugin at work, full size on click");
    assert.match(html, /nog geen live site/, "a plugin no live site runs says so");
    assert.match(html, /packages\/plugin-prikker"/, "link to the code");

    type Item = { name: string; plugins?: string[]; sites?: { name: string }[] };
    type Layout = { rows: { cells: { widgets: { type: string; config: { items?: Item[] } }[] }[] }[] };
    const items = async (slug: string, type: string) =>
      ((await store.getPage(slug))?.layout as unknown as Layout).rows
        .flatMap((row) => row.cells.flatMap((cell) => cell.widgets))
        .filter((widget) => widget.type === type)
        .flatMap((widget) => widget.config.items ?? []);
    const cards = await items("plugins", "plugins");
    const sites = await items("gemaakt-met", "showcase");
    assert.equal(cards.length, 12, "a card per plugin package");
    const cardNames = new Set(cards.map((card) => card.name));
    for (const site of sites) {
      for (const plugin of site.plugins ?? []) assert.ok(cardNames.has(plugin), `${site.name} names plugin "${plugin}", which has a card`);
    }
    // Both pages tell the same story: a plugin lists exactly the sites that name it.
    for (const card of cards) {
      const users = sites.filter((site) => site.plugins?.includes(card.name)).map((site) => site.name);
      assert.deepEqual((card.sites ?? []).map((site) => site.name).sort(), users.sort(), `sites of plugin "${card.name}"`);
    }
  });

  it("renders the widget catalogue from the standard library itself", async () => {
    const store = new FileContentStore(CONTENT, { widgets: widgetRegistry });
    const page = await store.getPage("widgets");
    assert.ok(page?.layout, "the catalogue is a composed page");
    const ctx: WidgetContext = { store, writableStore: null, readOptions: {} };

    const html = await renderHtml(
      <PageRenderer page={{ ...page, layout: page.layout }} viewers={widgetComponents} ctx={ctx} />
    );
    const names = Object.keys(standardWidgets);
    for (const name of names) assert.ok(html.includes(`<article class="widgetcat-item" id="w-${name}">`), `an entry for "${name}"`);
    const previews = html.split('class="widgetcat-preview"').length - 1;
    const without = html.split('class="widgetcat-none"').length - 1;
    assert.equal(previews + without, names.length, "each widget shows its example or says why not");
    assert.equal(without, Object.keys(standardWidgetsWithoutExample).length, "exactly the listed widgets have no example");
    assert.ok(html.includes("A workshop for"), "the hero example is drawn by the real viewer");
    assert.ok(html.includes("<code>markdown</code>"), "the fields come from the schema");
  });
});
