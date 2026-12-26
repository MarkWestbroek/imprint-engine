import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import type { ComponentProps, ReactElement } from "react";
import { prerenderToNodeStream } from "react-dom/static";

import { FileContentStore } from "@imprint/content-core";
import { PageRenderer, type WidgetContext } from "@imprint/runtime-admin";
import { threadPath } from "../src/components/draad";
import { widgetComponents } from "../src/widgets/components";
import { widgetRegistry } from "../src/widgets/registry";

/** The starting content in content/ is valid, renders, and links only to what exists. */

const ROOT = path.resolve(import.meta.dirname, "..");
const store = new FileContentStore(path.join(ROOT, "content"), { widgets: widgetRegistry });
const ctx: WidgetContext = { store, writableStore: null, readOptions: {} };

async function renderPage(slug: string): Promise<string> {
  const page = await store.getPage(slug);
  assert.ok(page?.layout, `page ${slug}`);
  return render({ ...page, layout: page.layout });
}

async function render(page: ComponentProps<typeof PageRenderer>["page"]): Promise<string> {
  const element: ReactElement = <PageRenderer page={page} viewers={widgetComponents} ctx={ctx} />;
  const { prelude } = await prerenderToNodeStream(element);
  let html = "";
  for await (const chunk of prelude) html += chunk;
  return html;
}

describe("lichtdraad.nl: the starting content", () => {
  it("has a page behind every menu item", async () => {
    const menu = await store.getMenu("main");
    assert.ok(menu && menu.items.length >= 2, "the main menu");
    for (const item of menu.items) assert.ok(await store.getPage(item.page!), `page ${item.page}`);
  });

  it("renders every page, with internal links and pictures that exist", async () => {
    for (const { slug } of await store.listPages()) {
      const html = await renderPage(slug);
      // /media/ holds the films and sounds, which are not in git.
      for (const [, href] of html.matchAll(/<a [^>]*href="(\/(?!media\/)[^"#]*)"/g)) assert.ok(await store.getPage(href!.slice(1) || "home"), `${slug} → ${href}`);
      for (const [, src] of html.matchAll(/(?:src|poster)="(\/beeld\/[^"]+)"/g)) assert.ok(existsSync(path.join(ROOT, "public", src!)), `${slug} → ${src}`);
    }
  });

  it("shows a song without a page as text, with its note", async () => {
    const liedjes = [{ titel: "Donker is de aarde", url: "/films/donker-is-de-aarde" }, { titel: "Een nieuw liedje", noot: "komt nog" }];
    const layout = widgetRegistry.parseLayout({ rows: [{ cells: [{ span: 1, widgets: [{ type: "liedjes", config: { liedjes } }] }] }] });
    const html = await render({ ...(await store.getPage("liedjes"))!, layout });
    assert.match(html, /<a class="ld-lied" href="\/films\/donker-is-de-aarde"/);
    assert.match(html, /<div class="ld-lied"><span>Een nieuw liedje<\/span><small>/);
  });
});

describe("the thread", () => {
  it("enters each film where it left the previous one", () => {
    const start = (d: string) => d.match(/^M([\d.]+) 0 /)![1];
    const end = (d: string) => d.match(/([\d.]+) 100$/)![1];
    for (const count of [2, 3, 5]) for (let i = 1; i < count; i++) assert.equal(start(threadPath(i, count)), end(threadPath(i - 1, count)), `film ${i} of ${count}`);
  });
});
