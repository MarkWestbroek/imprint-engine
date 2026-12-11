import assert from "node:assert/strict";
import { test } from "node:test";

import type { ContentRecord, Translation } from "@imprint/content-core";
import { fieldChanges, followedVersion, pageChanges } from "../src/admin-server/compare-state";

const version = (txFrom: string, data: Record<string, unknown> = {}): ContentRecord =>
  ({ id: 1, type: "page", slug: "over", lang: "nl", data, validFrom: new Date(txFrom), validTo: null, txFrom: new Date(txFrom), txTo: null, createdBy: null }) as ContentRecord;
const follows = (at: string): Translation => ({ type: "page", item: "over", lang: "en", source: { lang: "nl", version: at } });
const text = (markdown: string) => ({ cells: [{ span: 1, widgets: [{ type: "text", config: { markdown } }] }] });

test("the followed version is the one saved at that moment, else the last before it", () => {
  const versions = [version("2026-12-03T10:00:00Z"), version("2026-12-02T10:00:00Z"), version("2026-12-01T10:00:00Z")];
  assert.equal(followedVersion(versions, follows("2026-12-02T10:00:00.000Z"))?.txFrom.toISOString(), "2026-12-02T10:00:00.000Z");
  assert.equal(followedVersion(versions, follows("2026-12-02T12:00:00.000Z"))?.txFrom.toISOString(), "2026-12-02T10:00:00.000Z");
  assert.equal(followedVersion(versions, follows("2026-11-01T10:00:00.000Z")), null, "older than every version");
  assert.equal(followedVersion(versions, null), null);
});

test("a page's changes since then: title, body and each row of the current source", () => {
  const then = { title: "Over", body: "Intro", layout: { rows: [text("een"), text("twee")] } };
  const now = { title: "Over ons", body: "Intro", layout: { rows: [text("een"), text("twee, bijgewerkt"), text("drie")] } };
  assert.deepEqual(pageChanges(then, now), { title: true, body: false, rows: [false, true, true] });
  assert.equal(pageChanges(null, now), null, "nothing to compare with");
});

test("another item's changes: the fields that differ", () => {
  assert.deepEqual([...fieldChanges({ name: "X", tagline: "a", specs: [1] }, { name: "X", tagline: "b", specs: [1], extra: 1 })!], ["tagline", "extra"]);
});
