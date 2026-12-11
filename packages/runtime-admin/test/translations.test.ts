import assert from "node:assert/strict";
import { test } from "node:test";

import { translationKey, TranslationSchema, type ContentRecord, type Translation } from "@imprint/content-core";
import { isOutdated, translationStart } from "../src/admin-server/translation-state";

const row = (lang: string, txFrom: string, data: Record<string, unknown> = {}): ContentRecord =>
  ({ id: 1, type: "page", slug: "over", lang, data, validFrom: new Date(txFrom), validTo: null, txFrom: new Date(txFrom), txTo: null, createdBy: null }) as ContentRecord;

test("a translation is outdated when the base language was changed after it", () => {
  const nl = row("nl", "2026-11-20T10:00:00Z");
  assert.equal(isOutdated(row("en", "2026-11-19T10:00:00Z"), nl), true);
  assert.equal(isOutdated(row("en", "2026-11-21T10:00:00Z"), nl), false, "saved after the source: up to date");
  assert.equal(isOutdated(nl, nl), false, "the source is never outdated against itself");
  assert.equal(isOutdated(null, nl), false);
  assert.equal(isOutdated(row("en", "2026-11-19T10:00:00Z"), null), false, "no source to be behind on");
});

test("a new translation starts as a copy in the new language, as a draft where the type has drafts", () => {
  const source = row("nl", "2026-11-20T10:00:00Z", { slug: "over", lang: "nl", title: "Over ons", draft: false });
  assert.deepEqual(translationStart(source, "en"), { slug: "over", lang: "en", title: "Over ons", draft: true });
  assert.equal((source.data as { lang: string }).lang, "nl", "the source is not touched");
  const menu = row("nl", "2026-11-20T10:00:00Z", { name: "main", items: [] });
  assert.deepEqual(translationStart(menu, "en"), { name: "main", items: [] }, "a type without lang or draft is copied as it is");
});

test("with a record, a translation is outdated exactly when the source moved past the version it follows", () => {
  const nl = row("nl", "2026-11-20T10:00:00Z");
  const follows = (version: string): Translation => ({ type: "page", item: "over", lang: "en", source: { lang: "nl", version } });
  // A typo fixed in the translation after the source changed: still outdated, the record says which source it follows.
  assert.equal(isOutdated(row("en", "2026-11-21T10:00:00Z"), nl, follows("2026-11-19T10:00:00Z")), true);
  assert.equal(isOutdated(row("en", "2026-11-19T10:00:00Z"), nl, follows("2026-11-20T10:00:00Z")), false, "checked against the current source");
  assert.equal(isOutdated(row("en", "2026-11-21T10:00:00Z"), nl, null), false, "no record: compare the moments, as before");
  assert.equal(isOutdated(row("en", "2026-11-19T10:00:00Z"), nl, { ...follows("2026-11-20T10:00:00Z"), source: { lang: "pl", version: "2026-11-20T10:00:00Z" } }), true, "a record against another source language does not count");
});

test("a translation record has one key per item and language, and validates", () => {
  assert.equal(translationKey("page", "wiki/over", "en"), "page~en~wiki/over");
  assert.ok(TranslationSchema.safeParse({ type: "page", item: "over", lang: "en", source: { lang: "nl", version: "2026-11-20T10:00:00.000Z" } }).success);
  assert.ok(!TranslationSchema.safeParse({ type: "page", item: "over", lang: "en", source: { lang: "nl", version: "gisteren" } }).success);
});
