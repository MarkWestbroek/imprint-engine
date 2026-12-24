import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { planChanges, samePage, whereOf } from "../src/translate/changes";

const l = { from: "en", to: "nl", defaultLocale: "en", locales: ["en", "nl", "fr"] };
const none = () => undefined;
const widget = (type: string, config: object) => ({ cells: [{ span: 1, widgets: [{ type, config }] }] });
const page = (lang: string, title: string, rows: object[], more: object = {}) => ({ slug: "home", lang, title, description: "", body: "", layout: { rows }, ...more });

const en1 = page("en", "Welcome", [
  widget("callout", { tone: "muted", title: "The dates may still change", markdown: "This is the first version. See [the agenda](/events)." }),
  widget("text", { title: "What to expect", markdown: "**Kirtan** is singing together." }),
]);
const nl1 = page(
  "nl",
  "Welkom",
  [
    widget("callout", { tone: "muted", title: "De data kunnen nog wijzigen", markdown: "Dit is de eerste versie. Zie [de agenda](/nl/events)." }),
    widget("text", { title: "Wat je kunt verwachten", markdown: "**Kirtan** is samen zingen, zoals wij dat zeggen." }),
  ],
  { draft: false, publishedAt: "2026-12-20" }
);

describe("planChanges", () => {
  it("asks for the one sentence that changed and keeps the rest of the translation", () => {
    const en2 = structuredClone(en1);
    (en2.layout.rows[0] as ReturnType<typeof widget>).cells[0]!.widgets[0]!.config = { tone: "info", title: "Stay tuned", markdown: "This is the first version. See [the agenda](/events)." };
    const plan = planChanges(en1, en2, nl1, none, l);
    assert.deepEqual(plan.changes, [
      { path: "rows.0.cells.0.widgets.0.config.title", where: "Row 1 · callout · title", sourceBefore: "The dates may still change", sourceNow: "Stay tuned", before: "De data kunnen nog wijzigen" },
    ]);
    const { data, changes } = plan.apply(["Blijf op de hoogte"]);
    assert.equal(changes[0]!.after, "Blijf op de hoogte");
    const rows = (data.layout as typeof nl1.layout).rows as ReturnType<typeof widget>[];
    assert.deepEqual(rows[0]!.cells[0]!.widgets[0]!.config, { tone: "info", title: "Blijf op de hoogte", markdown: "Dit is de eerste versie. Zie [de agenda](/nl/events)." }, "the setting follows the source, the link stays in its language");
    assert.equal((rows[1]!.cells[0]!.widgets[0]!.config as { markdown: string }).markdown, "**Kirtan** is samen zingen, zoals wij dat zeggen.", "a translator's own wording stays");
    assert.deepEqual([data.lang, data.title, data.draft, data.publishedAt], ["nl", "Welkom", false, "2026-12-20"]);
  });

  it("keeps the translation of a block that moved and translates a block that is new", () => {
    const en2 = page("en", "Welcome", [widget("text", { title: "New here?", markdown: "Come as you are. More on [the tour](/)." }), en1.layout.rows[1]!, en1.layout.rows[0]!]);
    const plan = planChanges(en1, en2, nl1, none, l);
    assert.deepEqual(plan.changes.map((c) => [c.where, c.sourceBefore, c.before]), [
      ["Row 1 · text · title", null, null],
      ["Row 1 · text · markdown", null, null],
    ]);
    const { data } = plan.apply(["Nieuw hier?", "Kom zoals je bent. Meer over [de tour](/)."]);
    const texts = ((data.layout as typeof nl1.layout).rows as ReturnType<typeof widget>[]).map((r) => r.cells[0]!.widgets[0]!.config as { title: string; markdown: string });
    assert.deepEqual(texts.map((t) => t.title), ["Nieuw hier?", "Wat je kunt verwachten", "De data kunnen nog wijzigen"]);
    assert.equal(texts[0]!.markdown, "Kom zoals je bent. Meer over [de tour](/nl).", "links in a new translation go to the target language");
  });

  it("a block removed from the source leaves the translation too, without anything to translate", () => {
    const en2 = structuredClone(en1);
    en2.layout.rows.shift();
    const plan = planChanges(en1, en2, nl1, none, l);
    assert.deepEqual(plan.changes, []);
    const rows = (plan.apply([]).data as typeof nl1).layout.rows as ReturnType<typeof widget>[];
    assert.equal(rows.length, 1);
    // The block that stays keeps the translation it had, although it moved up a row.
    assert.deepEqual(rows[0]!.cells[0]!.widgets[0]!.config, { title: "Wat je kunt verwachten", markdown: "**Kirtan** is samen zingen, zoals wij dat zeggen." });
    assert.equal(samePage(plan.apply([]).data, nl1), false);
  });

  it("without a followed version everything is translated; without changes nothing is", () => {
    assert.equal(planChanges(null, en1, nl1, none, l).changes.length, 5);
    const plan = planChanges(en1, en1, nl1, none, l);
    assert.equal(plan.changes.length, 0);
    assert.ok(samePage(plan.apply([]).data, nl1));
    assert.throws(() => plan.apply(["x"]), /expected 0/);
  });

  it("names where a text is", () => {
    assert.equal(whereOf("title", en1), "Page title");
    assert.equal(whereOf("rows.1.cells.0.widgets.0.config.items.0.label", en1), "Row 2 · text · items 1 label");
    assert.equal(whereOf("rows.9.cells.0.widgets.0.config.x", en1), "Row 10 · widget · x");
  });
});

describe("samePage", () => {
  it("ignores the order of keys, not of rows", () => {
    assert.ok(samePage({ a: 1, b: [{ x: 1, y: 2 }] }, { b: [{ y: 2, x: 1 }], a: 1 }));
    assert.ok(!samePage({ b: [1, 2] }, { b: [2, 1] }));
  });
});
