import assert from "node:assert/strict";
import path from "node:path";
import { existsSync } from "node:fs";
import { describe, it } from "node:test";
import type { ReactElement } from "react";
import { prerenderToNodeStream } from "react-dom/static";

import { FileContentStore, type MenuItem } from "@imprint/content-core";
import { PageRenderer, type WidgetContext } from "@imprint/runtime-admin";
import { widgetComponents } from "../src/widgets/components";
import { widgetRegistry } from "../src/widgets/registry";

/** The starting content in content/ is valid, renders through the shared renderer, and its internal links lead somewhere. */

const CONTENT = path.resolve(import.meta.dirname, "../content");
const PUBLIC = path.resolve(import.meta.dirname, "../public");
// As imprint.config.ts: Dutch is the base language, English the second.
const LOCALES = ["nl", "en"];
const store = new FileContentStore(CONTENT, { widgets: widgetRegistry, defaultLocale: "nl", locales: LOCALES });
const inLang = (lang: string) => (lang === "nl" ? { lang } : { lang, exactLang: true });
const href = (lang: string, slug: string) => (lang === "nl" ? `/${slug === "home" ? "" : slug}` : `/${lang}${slug === "home" ? "" : `/${slug}`}`);
const ctx: WidgetContext = { store, writableStore: null, readOptions: {} };

async function renderHtml(element: ReactElement): Promise<string> {
  const { prelude } = await prerenderToNodeStream(element);
  let html = "";
  for await (const chunk of prelude) html += chunk;
  return html;
}

describe("pi-utrecht.nl: the starting content", () => {
  it("has, per language, a page in that language behind every menu item", async () => {
    const all = (list: MenuItem[]): MenuItem[] => list.flatMap((i) => [i, ...all(i.children ?? [])]);
    for (const lang of LOCALES) {
      const menu = await store.getMenu("main", inLang(lang));
      assert.ok(menu && menu.items.length >= 5, `the main menu (${lang})`);
      for (const item of all(menu.items)) if (item.page) assert.ok(await store.getPage(item.page, inLang(lang)), `page ${item.page} (${lang})`);
    }
  });

  it("has an English version of every page, with the same slug", async () => {
    const nl = (await store.listPages(inLang("nl"))).map((p) => p.slug).sort();
    const en = (await store.listPages(inLang("en"))).map((p) => p.slug).sort();
    assert.deepEqual(en, nl);
    assert.equal(nl.length, 7);
    for (const p of await store.listPages(inLang("en"))) assert.equal(p.lang, "en", p.slug);
  });

  it("renders every page in both languages", async () => {
    for (const lang of LOCALES) {
      for (const page of await store.listPages(inLang(lang))) {
        assert.ok(page.layout, page.slug);
        const c: WidgetContext = { ...ctx, locale: lang, readOptions: inLang(lang), ...(lang === "nl" ? {} : { pathPrefix: `/${lang}` }) };
        const html = await renderHtml(<PageRenderer page={{ ...page, layout: page.layout }} viewers={widgetComponents} ctx={c} />);
        assert.ok(html.length > 200, `${page.slug} (${lang})`);
        // Tokens such as {{leeftijd:1969}} become a number, never visible text.
        assert.doesNotMatch(html, /\{\{|leeftijd:/, `${page.slug} (${lang})`);
      }
    }
  });

  it("opens the home page with the photo and the heading as its title", async () => {
    const page = await store.getPage("home", inLang("nl"));
    assert.ok(page?.layout);
    const html = await renderHtml(<PageRenderer page={{ ...page, title: "", layout: page.layout }} viewers={widgetComponents} ctx={ctx} />);
    assert.match(html, /<h1 class="op-kop">Postural Integration<\/h1>/);
    assert.match(html, /src="\/beeld\/handen\.jpg"/);
    assert.ok(existsSync(path.join(PUBLIC, "beeld", "handen.jpg")));
  });

  it("publishes no phone number", async () => {
    for (const lang of LOCALES) {
      for (const page of await store.listPages(inLang(lang))) assert.doesNotMatch(JSON.stringify(page), /\d{2,3}[ -]?\d{3}[ -]?\d{2}[ -]?\d{2}/, `${page.slug} (${lang})`);
    }
  });

  it("links only to addresses that exist", async () => {
    const known = new Set<string>(["/", "/en", "/search"]);
    for (const lang of LOCALES) for (const p of await store.listPages(inLang(lang))) known.add(href(lang, p.slug));
    const sources: [string, string][] = [];
    for (const lang of LOCALES) for (const p of await store.listPages(inLang(lang))) sources.push([`page ${p.slug} (${lang})`, JSON.stringify(p.layout)]);
    for (const [where, text] of sources) {
      // Markdown links `](/…)` and widget fields that start with a slash (photos under /beeld are files).
      for (const m of text.matchAll(/(?:\]\(|"(?:href|buttonUrl|knopUrl|url)":")(\/[^)"#\s]*)/g)) assert.ok(known.has(m[1]!), `${where} links to ${m[1]}`);
    }
  });
});
