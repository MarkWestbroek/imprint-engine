import assert from "node:assert/strict";
import { readFile, mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { AssetRecordSchema, FileAssetStore, userSubject } from "@imprint/content-core";
import sharp from "sharp";

import type { AdminContext } from "../src/admin-context";
import { ingestFiles, replaceAssetFile, serveAsset } from "../src/admin-server/media";
import { checkUpload, processUpload, UploadError } from "../src/media/process";

const fixture = (name: string) => readFile(path.join(import.meta.dirname, "fixtures", name));
const refused = (status: number, message: RegExp) => (e: unknown) => e instanceof UploadError && e.status === status && message.test(e.message);
const page = (body = "<p>Hoi</p>") => new TextEncoder().encode(`<!DOCTYPE html>\n<html lang="nl"><body>${body}<script>1</script></body></html>`);

let dir: string;
before(async () => { dir = await mkdtemp(path.join(os.tmpdir(), "imprint-video-")); });
after(() => rm(dir, { recursive: true, force: true }));

function library() {
  const records = new Map<string, { slug: string; lang: string; data: unknown }>();
  const store = {
    listItems: async () => [...records.values()],
    getItem: async (_: string, slug: string) => records.get(slug) ?? null,
    putItem: async (_: string, slug: string, data: unknown) => void records.set(slug, { slug, lang: "en", data }),
  };
  const admin = {
    imprint: {
      id: "t", writableStore: store, assets: new FileAssetStore(dir, "/api/assets"), media: { maxBytes: {} },
      pdp: { evaluate: async () => ({ decision: true }) },
    },
    auth: { getSession: async () => null },
  } as unknown as AdminContext;
  return { admin, records };
}

test("an MP4 and a WebM are read: size, duration, codec, sound", async () => {
  const mp4 = await processUpload(await fixture("silent.mp4"), "none");
  assert.deepEqual([mp4.kind, mp4.mime, mp4.ext, mp4.width, mp4.height], ["video", "video/mp4", "mp4", 64, 48]);
  assert.deepEqual(mp4.video, { audio: false, duration: 1, codec: "avc1" });

  const webm = await processUpload(await fixture("sound.webm"), "none");
  assert.deepEqual([webm.kind, webm.mime, webm.ext, webm.width, webm.height], ["video", "video/webm", "webm", 64, 48]);
  assert.equal(webm.video?.audio, true);
  assert.equal(webm.video?.codec, "VP9");
  assert.ok(Math.abs(webm.video!.duration! - 1) < 0.1, String(webm.video?.duration));
});

test("a video no browser is sure to play, one without a picture and one cut off are refused", async () => {
  const hevc = Buffer.from((await fixture("silent.mp4")).toString("latin1").replace("avc1\0\0\0\0\0\0\0\x01", "hvc1\0\0\0\0\0\0\0\x01"), "latin1");
  await assert.rejects(processUpload(hevc, "none"), refused(415, /hvc1.*H\.264/));
  assert.throws(() => checkUpload(hevc), refused(415, /hvc1/));
  await assert.rejects(async () => processUpload(await fixture("sound-only.mp4"), "none"), refused(415, /no video in it/));
  await assert.rejects(async () => processUpload((await fixture("silent.mp4")).subarray(0, 60), "none"), refused(400, /complete video/));
  await assert.rejects(async () => processUpload((await fixture("sound.webm")).subarray(0, 60), "none"), refused(400, /complete video/));
});

test("an AVIF, which shares MP4's container, is still an image", async () => {
  const avif = await sharp({ create: { width: 20, height: 10, channels: 3, background: "#333" } }).avif().toBuffer();
  assert.equal(checkUpload(avif), "image");
});

test("an HTML page: recognised by its start, added and replaced by an administrator only", async () => {
  assert.equal(checkUpload(page()), "html");
  assert.equal(checkUpload(new TextEncoder().encode("\uFEFF <!-- x -->\n<html><p>")), "html");
  assert.throws(() => checkUpload(new TextEncoder().encode("<p>los stuk</p>")), refused(415, /Unsupported/));
  assert.equal(checkUpload(new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'/>")), "svg");

  const { admin, records } = library();
  const files = [{ name: "puls.html", bytes: page() }];
  const [no] = await ingestFiles(admin, userSubject("ed", "editor"), files);
  assert.deepEqual([no!.ok, no!.status, records.size], [false, 403, 0]);
  const [yes] = await ingestFiles(admin, userSubject("ad", "admin"), files);
  assert.deepEqual([yes!.ok, yes!.kind, yes!.slug], [true, "html", "puls"]);
  const next = { name: "puls.html", bytes: page("<p>Nieuw</p>") };
  assert.equal((await replaceAssetFile(admin, userSubject("ed", "editor"), "puls", next)).status, 403);
  assert.equal((await replaceAssetFile(admin, userSubject("ad", "admin"), "puls", next)).ok, true);
});

test("an HTML page is served in a sandbox without the site's origin; a video in ranges", async () => {
  const { admin, records } = library();
  await ingestFiles(admin, userSubject("ad", "admin"), [{ name: "p.html", bytes: page() }, { name: "lus.mp4", bytes: await fixture("silent.mp4") }]);
  const get = (slug: string, range: string | null = null) => {
    const { file } = AssetRecordSchema.parse(records.get(slug)!.data);
    return serveAsset(admin, file.original.replace("/api/assets/", "").split("/"), range);
  };
  const html = await get("p");
  assert.equal(html.headers.get("content-type"), "text/html; charset=utf-8");
  const csp = html.headers.get("content-security-policy")!;
  assert.match(csp, /^sandbox allow-scripts[^;]*;/);
  assert.doesNotMatch(csp, /allow-same-origin/);
  assert.match(csp, /default-src 'none'/);

  const part = await get("lus", "bytes=0-9");
  assert.deepEqual([part.status, part.headers.get("content-type"), part.headers.get("content-length")], [206, "video/mp4", "10"]);
  await part.body?.cancel();
  await html.body?.cancel();
});
