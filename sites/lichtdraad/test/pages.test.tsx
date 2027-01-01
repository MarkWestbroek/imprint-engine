import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import type { ComponentProps, ReactElement } from "react";
import { prerenderToNodeStream } from "react-dom/static";

import { FileContentStore } from "@imprint/content-core";
import { PageRenderer, type WidgetContext } from "@imprint/runtime-admin";
import { dagenTot, eersteDagVanPasen, JAARFEESTEN, opKalender } from "../src/lib/jaarfeesten";
import { threadPath } from "../src/components/draad";
import { widgetComponents } from "../src/widgets/components";
import { widgetRegistry } from "../src/widgets/registry";

/** The starting content in content/ is valid, renders, and links only to what exists. */

const ROOT = path.resolve(import.meta.dirname, "..");
const store = new FileContentStore(path.join(ROOT, "content"), { widgets: widgetRegistry });
const ctx: WidgetContext = { store, writableStore: null, readOptions: {} };

async function renderPage(slug: string, asOf?: Date): Promise<string> {
  const page = await store.getPage(slug);
  assert.ok(page?.layout, `page ${slug}`);
  return render({ ...page, layout: page.layout }, asOf);
}

async function render(page: ComponentProps<typeof PageRenderer>["page"], asOf?: Date): Promise<string> {
  const element: ReactElement = <PageRenderer page={page} viewers={widgetComponents} ctx={{ ...ctx, readOptions: { asOf } }} />;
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

  it("keeps the experiments apart: only behind the link on Over, with the warning before the film", async () => {
    for (const slug of ["home", "films", "liedjes"]) assert.doesNotMatch(await renderPage(slug), /proeven/, slug);
    assert.ok(!(await store.getMenu("main"))!.items.some((i) => i.page?.startsWith("proeven")));
    assert.match(await renderPage("over"), /href="\/proeven"/);
    assert.match(await renderPage("proeven"), /flitsend licht/);
    const film = await renderPage("proeven/de-synthrobots");
    assert.ok(film.indexOf("flitsend licht") >= 0 && film.indexOf("flitsend licht") < film.indexOf("<video"), "warning before the film");
    assert.doesNotMatch(film, /<video[^>]*autoplay/i);
  });

  it("shows a song without a page as text, with its note", async () => {
    const liedjes = [{ titel: "Donker is de aarde", url: "/films/donker-is-de-aarde" }, { titel: "Een nieuw liedje", noot: "komt nog" }];
    const layout = widgetRegistry.parseLayout({ rows: [{ cells: [{ span: 1, widgets: [{ type: "liedjes", config: { liedjes } }] }] }] });
    const html = await render({ ...(await store.getPage("liedjes"))!, layout });
    assert.match(html, /<a class="ld-lied" href="\/films\/donker-is-de-aarde"/);
    assert.match(html, /<div class="ld-lied"><span>Een nieuw liedje<\/span><small>/);
  });
});

describe("the order of the year", () => {
  /** Titles on the home page: the opening, the thread, the songs. */
  const titels = async (dag: string) => [...(await renderPage("home", new Date(`${dag}T12:00:00Z`))).matchAll(/<h[12][^>]*>([^<]+)<\/h[12]>|class="ld-lied"[^>]*><span>([^<]+)/g)].map((m) => m[1] ?? m[2]).filter((t) => t !== "lichtdraad");
  const [koningen, sneeuw, winter, zon, lantaren, herfst, boot, donker, maria, huis, zwanen, palm, pinkster, emmertjes, kortjakje, kevertje, maneschijn, macdonald, wielen, beren, hoedje] = ["Daar waren eens drie Koningen", "Sneeuwvlokje, witrokje", "Die winter is vergangen", "Als de zon is heengegaan", "Ik loop hier met mijn lantaren", "Hoor de herfstwind gaan", "Zie ginds komt de stoomboot", "Donker is de aarde", "Maria die zoude naar Bethlehem gaan", "Het Onmogelijke Huis", "Witte zwanen, zwarte zwanen", "Pallem, pallem, Pasen", "Hier is onze fiere Pinksterblom", "Twee emmertjes water halen", "Altijd is Kortjakje ziek", "Hansje Pansje Kevertje", "In de maneschijn", "Old MacDonald", "De wielen van de bus", "Ik zag twee beren", "Hoedje van papier"];

  it("puts the song of the season first, then follows the calendar; a film without a feast last", async () => {
    assert.deepEqual(await titels("2026-12-26"), [maria, koningen, sneeuw, palm, winter, pinkster, zon, lantaren, herfst, boot, donker, kortjakje, wielen, kevertje, huis, hoedje, beren, maneschijn, macdonald, emmertjes, zwanen, "Zelf zingen", maria, koningen, sneeuw, palm, winter, pinkster, zon, lantaren, herfst, boot, donker, kortjakje, wielen, kevertje, hoedje, beren, maneschijn, macdonald, emmertjes, zwanen]);
    assert.deepEqual(await titels("2027-01-07"), [sneeuw, palm, winter, pinkster, zon, lantaren, herfst, boot, donker, maria, koningen, kortjakje, wielen, kevertje, huis, hoedje, beren, maneschijn, macdonald, emmertjes, zwanen, "Zelf zingen", sneeuw, palm, winter, pinkster, zon, lantaren, herfst, boot, donker, maria, koningen, kortjakje, wielen, kevertje, hoedje, beren, maneschijn, macdonald, emmertjes, zwanen]);
    assert.equal((await titels("2027-03-21"))[0], palm);
    assert.equal((await titels("2027-03-28"))[0], winter);
    assert.equal((await titels("2027-05-17"))[0], pinkster);
    assert.equal((await titels("2027-05-18"))[0], zon);
    assert.deepEqual(await titels("2027-06-25"), [lantaren, herfst, boot, donker, maria, koningen, sneeuw, palm, winter, pinkster, zon, kortjakje, wielen, kevertje, huis, hoedje, beren, maneschijn, macdonald, emmertjes, zwanen, "Zelf zingen", lantaren, herfst, boot, donker, maria, koningen, sneeuw, palm, winter, pinkster, zon, kortjakje, wielen, kevertje, hoedje, beren, maneschijn, macdonald, emmertjes, zwanen]);
  });

  it("keeps Christmas up to the day before Epiphany", async () => {
    for (const [dag, eerste] of [["2026-12-25", maria], ["2026-12-28", maria], ["2027-01-05", maria], ["2027-01-06", koningen]] as const) assert.equal((await titels(dag))[0], eerste, dag);
  });

  it("knows Easter, and the feasts that move with it", () => {
    for (const [jaar, datum] of [[2024, "2024-03-31"], [2026, "2026-04-05"], [2027, "2027-03-28"], [2038, "2038-04-25"]] as const) assert.equal(new Date(eersteDagVanPasen(jaar)).toISOString().slice(0, 10), datum);
    assert.deepEqual(JAARFEESTEN.pinksteren.laatste(2027), { maand: 5, dag: 17 });
    // The first of May comes after Easter in 2027; a feast that is over waits for next year.
    const nu = new Date("2027-04-01T12:00:00Z");
    assert.deepEqual(opKalender([{ jaarfeest: "pasen" }, { jaarfeest: "sint-jan" }, { jaarfeest: "meifeest" }], nu).map((f) => f.jaarfeest), ["meifeest", "sint-jan", "pasen"]);
  });

  it("counts in Dutch days", () => {
    assert.equal(dagenTot("driekoningen", new Date("2027-01-06T22:30:00Z")), 0);
    assert.equal(dagenTot("driekoningen", new Date("2027-01-06T23:30:00Z")), 364);
  });
});

describe("the thread", () => {
  it("enters each film where it left the previous one", () => {
    const start = (d: string) => d.match(/^M([\d.]+) 0 /)![1];
    const end = (d: string) => d.match(/([\d.]+) 100$/)![1];
    for (const count of [2, 3, 5]) for (let i = 1; i < count; i++) assert.equal(start(threadPath(i, count)), end(threadPath(i - 1, count)), `film ${i} of ${count}`);
  });
});
