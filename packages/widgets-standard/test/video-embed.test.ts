import assert from "node:assert/strict";
import { test } from "node:test";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { WidgetContext } from "@imprint/runtime-admin";

import { isOwnAddress } from "../src/embed";
import { EmbedConfig, VideoConfig } from "../src/schemas";
import { standardViewers } from "../src/viewers";

const file = (kind: string, original: string) => ({
  slug: "x", title: "x", file: { filename: "x", kind, mime: "x/x", size: 1, original, variants: [], exif: "none" },
});
const assets: Record<string, unknown> = { lus: file("video", "/api/assets/library/lus/original.mp4"), puls: file("html", "/api/assets/library/puls/original.html") };
const ctx = {
  locale: "nl",
  store: { getSiteConfig: async () => ({ baseUrl: "https://voorbeeld.nl" }) },
  writableStore: { getItem: async (_: string, slug: string) => (assets[slug] ? { data: assets[slug] } : null) },
} as unknown as WidgetContext;
const html = async (name: "video" | "embed", config: unknown) => {
  const el = await (standardViewers[name] as (p: { config: unknown; ctx: WidgetContext }) => Promise<ReactElement | null>)({ config, ctx });
  return el ? renderToStaticMarkup(el) : "";
};

test("a video from the library plays with controls, or as a silent loop that can be stopped", async () => {
  const gewoon = await html("video", VideoConfig.parse({ url: "asset:lus" }));
  assert.match(gewoon, /<video src="\/api\/assets\/library\/lus\/original\.mp4"[^>]*controls/);

  const lus = await html("video", VideoConfig.parse({ url: "asset:lus", poster: "/poster.jpg", playback: "loop" }));
  assert.match(lus, /<video[^>]*poster="\/poster\.jpg"[^>]*loop/);
  assert.doesNotMatch(lus, /controls|autoplay/i);
  assert.match(lus, /<button[^>]*aria-label="Video afspelen"/);
  assert.equal(await html("video", VideoConfig.parse({ url: "asset:weg" })), "");
});

test("a loop needs one file", () => {
  const lus = (v: object) => VideoConfig.safeParse({ playback: "loop", ...v }).success;
  assert.equal(lus({ url: "/film.mp4" }), true);
  assert.equal(lus({ url: "https://youtu.be/abcdefgh" }), false);
  assert.equal(lus({ url: "/a.mp4", alternatives: [{ label: "b", url: "/b.mp4" }] }), false);
});

test("a page of the site itself never gets the site's origin in its frame", async () => {
  for (const url of ["asset:puls", "/puls.html", "https://voorbeeld.nl/puls.html", "https://www.voorbeeld.nl/x"]) {
    const eigen = await html("embed", EmbedConfig.parse({ url }));
    assert.match(eigen, /sandbox="allow-scripts /, url);
    assert.doesNotMatch(eigen, /allow-same-origin/, url);
  }
  assert.match(await html("embed", EmbedConfig.parse({ url: "https://example.org/x" })), /allow-scripts allow-same-origin/);
  assert.equal(isOwnAddress("https://example.org", "geen adres"), true);
});

test("what an embed takes, and its link to the whole page", async () => {
  for (const url of ["javascript:alert(1)", "data:text/html,x", "//example.org/x", "/\\example.org", "asset:", "puls.html"]) {
    assert.equal(EmbedConfig.safeParse({ url }).success, false, url);
  }
  const met = await html("embed", EmbedConfig.parse({ url: "asset:puls", fullPageLink: true }));
  assert.match(met, /<a href="\/api\/assets\/library\/puls\/original\.html" target="_blank"[^>]*>Open als volledige pagina/);
  assert.doesNotMatch(await html("embed", EmbedConfig.parse({ url: "asset:puls" })), /<a /);
});
