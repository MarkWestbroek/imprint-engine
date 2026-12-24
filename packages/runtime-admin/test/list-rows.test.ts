import assert from "node:assert/strict";
import { test } from "node:test";
import { ALL_VERSIONS, listRows, ownValidity, type ListItem } from "../src/admin/list-rows";

const item = (slug: string, lang: string, extra: Partial<ListItem> = {}): ListItem => ({
  id: `${slug}-${lang}`, slug, lang, title: `${slug} (${lang})`, validFrom: "2026-12-23T00:15:00.000Z", savedAt: "2026-12-23T00:15:00.000Z", createdBy: "seed", outdated: false, ...extra,
});
// The order the store gives them: by slug, then language.
const items = [item("home", "bg"), item("home", "en"), item("home", "nl"), item("vedaji", "en"), item("vedaji", "nl", { outdated: true }), item("nieuw", "nl")];

test("in a language: one row per item, in that language", () => {
  const rows = listRows(items, "nl", "en");
  assert.deepEqual(rows.map((r) => [r.slug, r.shown.lang, r.inLang]), [["home", "nl", true], ["vedaji", "nl", true], ["nieuw", "nl", true]]);
  assert.deepEqual(Object.keys(rows[0]!.versions), ["bg", "en", "nl"]);
  assert.equal(rows[1]!.shown.outdated, true);
});

test("an item without the chosen language shows the base language's title, else the first there is", () => {
  const rows = listRows(items, "bg", "en");
  assert.deepEqual(rows.map((r) => [r.slug, r.shown.lang, r.inLang]), [["home", "bg", true], ["vedaji", "en", false], ["nieuw", "nl", false]]);
});

test("all versions: one row per version, as before", () => {
  const rows = listRows(items, ALL_VERSIONS, "en");
  assert.equal(rows.length, items.length);
  assert.ok(rows.every((r) => r.inLang));
  assert.deepEqual(Object.keys(rows[3]!.versions), ["en", "nl"]);
});

test("a start date of its own shows only when it differs from the save moment", () => {
  assert.equal(ownValidity({ validFrom: "2026-12-24T21:45:40.551Z", savedAt: "2026-12-24T21:45:40.551Z" }), false);
  // The database stamps the two a few milliseconds apart.
  assert.equal(ownValidity({ validFrom: "2026-12-24T21:45:40.551Z", savedAt: "2026-12-24T21:45:40.608Z" }), false);
  assert.equal(ownValidity({ validFrom: "2027-01-01T09:00:00.000Z", savedAt: "2026-12-24T21:45:40.608Z" }), true);
  assert.equal(ownValidity({ validFrom: "2026-12-01T09:00:00.000Z", savedAt: "2026-12-24T21:45:40.608Z" }), true);
});
