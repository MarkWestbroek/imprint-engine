import assert from "node:assert/strict";
import path from "node:path";
import { describe, it } from "node:test";
import type { ReactElement } from "react";
import { prerenderToNodeStream } from "react-dom/static";

import { FileContentStore } from "@imprint/content-core";
import { PageRenderer, type WidgetContext } from "@imprint/runtime-admin";
import { widgetComponents } from "../src/widgets/components";
import { widgetRegistry } from "../src/widgets/registry";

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
    assert.match(html, /<li>wiki<\/li>/, "plugins as tags");
    assert.match(html, /geen: alleen pagina(&#x27;|')s en widgets/, "a site without plugins says so");
    assert.doesNotMatch(html, /href="[^"]*inrichting/, "a site behind a login has no link");
    assert.match(html, /is-besloten/, "and shows its status");
  });
});
