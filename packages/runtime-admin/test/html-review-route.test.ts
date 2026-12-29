import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { AssetRecordSchema, FileAssetStore, userSubject } from "@imprint/content-core";
import { createMemoryDb, MemoryContentStore } from "@imprint/content-core/memory-store";
import type { AdminContext } from "../src/admin-context";
import { ingestFiles, replaceAssetFile, uploadAssets } from "../src/admin-server/media";

/** `POST /admin/upload?review=<slug>`: who may ask, what is kept, and what a replaced file does to it. */

const file = (body: string) => ({ name: "proef.html", bytes: new TextEncoder().encode(`<!doctype html><html lang="nl"><title>Proef</title><body>${body}`) });
const boss = userSubject("mark", "admin");

test("a review is kept with the page, and only with that page", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "imprint-review-"));
  const realFetch = globalThis.fetch;
  const before = process.env.TRANSLATE_ANTHROPIC_API_KEY;
  try {
    let role = "editor";
    const store = new MemoryContentStore(createMemoryDb());
    const session = async () => ({ name: "mark", role });
    const admin = {
      imprint: { writableStore: store, assets: new FileAssetStore(dir, "/api/assets"), media: { maxBytes: {} }, defaultLocale: "nl", pdp: { evaluate: async () => ({ decision: true }) } },
      auth: { getSession: session, editingSession: session },
    } as unknown as AdminContext;
    const [added] = await ingestFiles(admin, boss, [file("een")], {});
    assert.ok(added!.ok);
    const slug = added!.slug!;
    const record = async () => AssetRecordSchema.parse((await store.getItem("asset", slug))!.data);
    const ask = (s = slug) => uploadAssets(admin, new Request(`http://site.test/admin/upload?review=${s}`, { method: "POST" }));

    assert.ok((await record()).html!.findings.length > 0);
    process.env.TRANSLATE_ANTHROPIC_API_KEY = "geheim-proef";
    let during = async () => {};
    let asked = 0;
    globalThis.fetch = async () => {
      asked++;
      await during();
      return Response.json({ id: "m", type: "message", role: "assistant", model: "claude-opus-5-6", stop_reason: "end_turn", content: [{ type: "text", text: `{"summary":"Een proef.","concerns":[]}` }], usage: { input_tokens: 10, output_tokens: 10 } });
    };

    assert.equal((await ask()).status, 403);
    role = "admin";
    assert.equal((await ask("bestaat-niet")).status, 404);
    delete process.env.TRANSLATE_ANTHROPIC_API_KEY;
    assert.equal((await ask()).status, 409);
    assert.equal(asked, 0);

    process.env.TRANSLATE_ANTHROPIC_API_KEY = "geheim-proef";
    assert.equal((await ask()).status, 200);
    const reviewed = (await record()).html!;
    assert.equal(reviewed.review!.summary, "Een proef.");
    assert.equal(reviewed.review!.by, "mark");
    assert.ok(reviewed.findings.length > 0);

    // A replaced file loses the review of the old one.
    assert.ok((await replaceAssetFile(admin, boss, slug, file("twee"))).ok);
    assert.equal((await record()).html!.review, undefined);

    // Replaced while Claude reads: the answer is about the old page and is not kept.
    during = async () => void (await replaceAssetFile(admin, boss, slug, file("drie")));
    assert.equal((await ask()).status, 409);
    assert.equal((await record()).html!.review, undefined);
  } finally {
    globalThis.fetch = realFetch;
    if (before === undefined) delete process.env.TRANSLATE_ANTHROPIC_API_KEY;
    else process.env.TRANSLATE_ANTHROPIC_API_KEY = before;
    await rm(dir, { recursive: true, force: true });
  }
});
