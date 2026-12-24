import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { localizeHref, pageSegments } from "../src/translate/segments";

const l = { from: "en", to: "nl", defaultLocale: "en", locales: ["en", "nl", "fr"] };

describe("localizeHref", () => {
  it("moves an internal address to the target language", () => {
    assert.equal(localizeHref("/events", l), "/nl/events");
    assert.equal(localizeHref("/", l), "/nl");
    assert.equal(localizeHref("/events?x=1#top", l), "/nl/events?x=1#top");
  });
  it("goes back to the base language and between two translations", () => {
    assert.equal(localizeHref("/nl/events", { ...l, from: "nl", to: "en" }), "/events");
    assert.equal(localizeHref("/nl", { ...l, from: "nl", to: "en" }), "/");
    assert.equal(localizeHref("/nl/events", { ...l, from: "nl", to: "fr" }), "/fr/events");
  });
  it("leaves everything else alone", () => {
    for (const href of ["https://example.org/x", "mailto:a@example.org", "/api/assets/x.webp", "/media/x.jpg", "/fr/events", "#top"]) assert.equal(localizeHref(href, l), href);
  });
});

describe("pageSegments", () => {
  const page = {
    slug: "home",
    lang: "en",
    title: "Welcome",
    description: "About the tour",
    publishedAt: "2026-12-23",
    body: "",
    layout: {
      rows: [
        {
          cells: [
            {
              span: 1,
              widgets: [
                { type: "opening", config: { heading: "Welcome", text: "", buttonLabel: "All dates", buttonUrl: "/events", image: "asset:portrait", imageAlt: "Vedaji" } },
                { type: "callout", config: { title: "Note", markdown: "See [Germany](/germany) or [mail](mailto:a@example.org).", tone: "muted" } },
                { type: "events", config: { title: "When", tag: "germany", limit: 10, emptyText: "Nothing yet." } },
                { type: "buttons", config: { items: [{ label: "The whole tour", href: "/", style: "secondary" }] } },
              ],
            },
          ],
        },
      ],
    },
  };
  const schema = (type: string) => (type === "callout" ? { properties: { tone: { enum: ["muted", "info"] } } } : undefined);

  it("offers the reader's texts, and nothing else", () => {
    const { texts } = pageSegments(page, schema, l);
    assert.deepEqual(texts, ["Welcome", "About the tour", "Welcome", "All dates", "Vedaji", "Note", "See [Germany](/germany) or [mail](mailto:a@example.org).", "When", "Nothing yet.", "The whole tour"]);
  });

  it("puts the translations back, moves the links and keeps the rest", () => {
    const { texts, apply } = pageSegments(page, schema, l);
    const out = apply(texts.map((t) => t.replace("See [Germany]", "Zie [Duitsland]").replace("Welcome", "Welkom"))) as typeof page;
    const [opening, callout, events, buttons] = out.layout.rows[0]!.cells[0]!.widgets;
    assert.equal(out.lang, "nl");
    assert.equal(out.slug, "home");
    assert.equal(out.title, "Welkom");
    assert.deepEqual(opening!.config, { heading: "Welkom", text: "", buttonLabel: "All dates", buttonUrl: "/nl/events", image: "asset:portrait", imageAlt: "Vedaji" });
    assert.equal((callout!.config as { markdown: string }).markdown, "Zie [Duitsland](/nl/germany) or [mail](mailto:a@example.org).");
    assert.equal((callout!.config as { tone: string }).tone, "muted");
    assert.equal((events!.config as { tag: string }).tag, "germany");
    assert.deepEqual((buttons!.config as { items: unknown[] }).items, [{ label: "The whole tour", href: "/nl", style: "secondary" }]);
    assert.equal(page.lang, "en", "the source is not touched");
    assert.equal(page.layout.rows[0]!.cells[0]!.widgets[0]!.config.buttonUrl, "/events");
  });

  it("refuses a translation with another number of texts", () => {
    assert.throws(() => pageSegments(page, schema, l).apply(["one"]), /expected 10/);
  });
});
