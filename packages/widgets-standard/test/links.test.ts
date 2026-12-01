import assert from "node:assert/strict";
import { test } from "node:test";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { WidgetContext } from "@imprint/runtime-admin";

import { ButtonsConfig, CalloutConfig, CardsConfig, HeroConfig } from "../src/schemas";
import { standardViewers } from "../src/viewers";

const ctx = { locale: "nl" } as unknown as WidgetContext;
const html = async (name: keyof typeof standardViewers, config: unknown) =>
  renderToStaticMarkup((await (standardViewers[name] as (p: { config: unknown; ctx: WidgetContext }) => Promise<ReactElement>)({ config, ctx })) as ReactElement);

test("a link opens a new tab only when its config says so, and then says so to a screen reader", async () => {
  const zelfde = await html("callout", CalloutConfig.parse({ markdown: "Tekst", buttonLabel: "Kijk", buttonUrl: "https://example.org" }));
  assert.doesNotMatch(zelfde, /target=/);
  assert.doesNotMatch(zelfde, /nieuw tabblad/);

  const nieuw = await html("callout", CalloutConfig.parse({ markdown: "Tekst", buttonLabel: "Kijk", buttonUrl: "https://example.org", buttonNewTab: true }));
  assert.match(nieuw, /<a href="https:\/\/example\.org" target="_blank" rel="noopener"/);
  assert.match(nieuw, /<span class="sr-only"> \(opent in een nieuw tabblad\)<\/span>/);

  const hero = await html("hero", HeroConfig.parse({ title: "Kop", buttonLabel: "Kijk", buttonUrl: "/x", buttonNewTab: true }));
  assert.match(hero, /target="_blank" rel="noopener"/);
  const knoppen = await html("buttons", ButtonsConfig.parse({ items: [{ label: "A", href: "/a", newTab: true }, { label: "B", href: "/b" }] }));
  assert.equal(knoppen.match(/target="_blank"/g)?.length, 1);
  assert.equal(knoppen.match(/nieuw tabblad/g)?.length, 1);
  const kaarten = await html("cards", CardsConfig.parse({ items: [{ title: "A", href: "/a", newTab: true }, { title: "B", href: "/b" }] }));
  assert.equal(kaarten.match(/target="_blank"/g)?.length, 1);
});

test("a callout without an image is the block it was; with one the image sits dimmed behind the text", async () => {
  const kaal = await html("callout", CalloutConfig.parse({ title: "Kop", markdown: "Tekst" }));
  assert.doesNotMatch(kaal, /<img/);
  assert.match(kaal, /^<section class="rounded-xl border p-5 /);

  const rechts = await html("callout", CalloutConfig.parse({ title: "Kop", markdown: "Tekst", image: "/kringels.svg" }));
  assert.match(rechts, /<img[^>]*src="\/kringels\.svg"/);
  assert.match(rechts, /<img[^>]*alt=""[^>]*aria-hidden="true"/);
  assert.match(rechts, /opacity:0\.25/);
  assert.match(rechts, /right-0[^"]*object-contain/);

  const vol = await html("callout", CalloutConfig.parse({ markdown: "Tekst", image: "/kringels.svg", imagePosition: "cover", imageOpacity: 40 }));
  assert.match(vol, /opacity:0\.4/);
  assert.match(vol, /inset-0[^"]*object-cover/);
});
