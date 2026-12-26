import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { AssetRecordSchema, FileAssetStore } from "@imprint/content-core";

import { readMediaText } from "../src/media/read";
import type { WidgetContext } from "../src/page-renderer";

let dir: string;
let publicDir: string;
before(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), "imprint-read-"));
  publicDir = path.join(dir, "public");
  await mkdir(publicDir);
  await writeFile(path.join(publicDir, "a.json"), "[1]");
  await writeFile(path.join(dir, "secret.txt"), "secret");
});
after(() => rm(dir, { recursive: true, force: true }));

async function libraryCtx(access: "public" | "restricted") {
  const assets = new FileAssetStore(path.join(dir, "assets"), "/api/assets");
  const original = await assets.put("library/x/original.json", new TextEncoder().encode('{"a":1}'));
  const data = AssetRecordSchema.parse({
    slug: "x", title: "x", access,
    file: { filename: "x.json", kind: "data", mime: "application/json", size: 7, original, variants: [], exif: "no-location" },
  });
  return { assets, writableStore: { getItem: async (_: string, slug: string) => (slug === "x" ? { data } : null) } } as unknown as WidgetContext;
}

test("a public library file is read; a restricted or missing one is not", async () => {
  assert.equal(await readMediaText(await libraryCtx("public"), "asset:x"), '{"a":1}');
  await assert.rejects(async () => readMediaText(await libraryCtx("restricted"), "asset:x"), /not public/);
  await assert.rejects(async () => readMediaText(await libraryCtx("public"), "asset:y"), /no file "y"/);
  await assert.rejects(async () => readMediaText({ ...(await libraryCtx("public")), assets: undefined }, "asset:x"), /WidgetContext\.assets/);
  await assert.rejects(async () => readMediaText(await libraryCtx("public"), "asset:x", { maxBytes: 3 }), /larger than/);
});

test("a path stays inside public/", async () => {
  const ctx = { writableStore: null } as unknown as WidgetContext;
  assert.equal(await readMediaText(ctx, "/a.json?v=2", { publicDir }), "[1]");
  for (const p of ["/../secret.txt", "/%2e%2e/secret.txt", "/..%5csecret.txt", "/%2e%2e%2fsecret.txt", "/%zz"]) {
    await assert.rejects(readMediaText(ctx, p, { publicDir }), p);
  }
});

test("data: is read, an address on the web never fetched", async () => {
  const ctx = { writableStore: null } as unknown as WidgetContext;
  assert.equal(await readMediaText(ctx, "data:application/json,%7B%7D"), "{}");
  assert.equal(await readMediaText(ctx, "data:application/json;base64,e30="), "{}");
  for (const url of ["https://example.org/x.json", "//example.org/x.json", "file:///etc/passwd"]) await assert.rejects(readMediaText(ctx, url), /media library/);
});
