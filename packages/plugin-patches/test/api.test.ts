import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { ContentTypeRegistry, coreContentTypeDefinitions, guardReads, inProcessPdp, type AuthzenSubject } from "@imprint/content-core";
import { createMemoryDb, MemoryContentStore } from "@imprint/content-core/memory-store";
import type { AdminContext } from "@imprint/runtime-admin";
import { patchesApi, patchesApiItem } from "../src/api";
import { patchesContentTypes } from "../src/content-types";
import { replacementOf, replacementRefused } from "../src/patches";
import { PatchSchema, type Patch } from "../src/schemas";

/**
 * `PATCH /api/patches/<slug>`: the editor updates its own patch on the slug it
 * already has, and a content change sends the patch back to `voorstel` — also
 * from `centraal`, so one approval never covers content that changed later
 * (the decision of 11-10, docs/backlog.md).
 */

const requires = { editorVersion: "0.5.48", firmwareContract: "0.5.94", moduleTypes: ["ladder"] };

const patchItem = (over: Partial<Patch> = {}): Patch =>
  PatchSchema.parse({ slug: "warm-pad", title: "Warm pad", file: "asset:warm-pad", requires, author: "ada", ...over }) as Patch;

let store: MemoryContentStore;
let admin: AdminContext;

/** Two accounts: `ada` owns the patch, `bo` does not. Both are readers with the scope. */
const tokens: Record<string, { user: { name: string; role: string }; scopes: string[] }> = {
  "imp_ada": { user: { name: "ada", role: "reader" }, scopes: ["patch:propose"] },
  "imp_bo": { user: { name: "bo", role: "reader" }, scopes: ["patch:propose"] },
  "imp_ada-no-scope": { user: { name: "ada", role: "reader" }, scopes: ["media:read"] },
  "imp_mod": { user: { name: "mod", role: "admin" }, scopes: ["patch:propose"] },
  "imp_ed": { user: { name: "ed", role: "editor" }, scopes: ["patch:propose"] },
};

beforeEach(async () => {
  store = new MemoryContentStore(createMemoryDb(), { contentTypes: ContentTypeRegistry.of(coreContentTypeDefinitions, patchesContentTypes) });
  admin = {
    imprint: {
      writableStore: store,
      pdp: inProcessPdp,
      storeFor: (subject: AuthzenSubject) => guardReads(store, subject, inProcessPdp),
      media: { maxBytes: {}, cors: [] },
      users: { authenticate: async (token: string) => tokens[token] ?? null },
    },
  } as unknown as AdminContext;
});

const put = (p: Patch) => store.putItem("patch", p.slug, p, { lang: "en", by: "test" });

async function send(body: unknown, token = "imp_ada", slug = "warm-pad") {
  const req = new Request(`https://musicbrain.nl/api/patches/${slug}`, {
    method: "PATCH",
    headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });
  const res = await patchesApiItem(admin, req, slug);
  return { status: res.status, body: (await res.json()) as Record<string, unknown> };
}

const stored = async (slug = "warm-pad") => PatchSchema.parse((await store.getItem("patch", slug, "en"))!.data) as Patch;

describe("updating a patch on its own slug", () => {
  it("a content change in centraal sends it back to voorstel, and it leaves the public set", async () => {
    await put(patchItem({ pool: "centraal", license: "CC0" }));
    const { status, body } = await send({ file: "asset:warm-pad-v2", description: "Nu met meer lucht" });
    assert.equal(status, 200);
    assert.equal(body.pool, "voorstel");
    assert.equal(body.requeued, true);
    assert.deepEqual(body.changed, ["description", "file"]);
    const p = await stored();
    assert.equal(p.file, "asset:warm-pad-v2");
    // Back in the queue means private again: the central page no longer shows it.
    assert.deepEqual([p.pool, p.access, p.license], ["voorstel", "private", "CC0"]);
  });

  it("the same change twice writes nothing the second time: a seed script may run again", async () => {
    await put(patchItem({ pool: "centraal", license: "CC0" }));
    await send({ title: "Warm pad II" });
    const versions = (await store.listVersions("patch", "warm-pad", "en")).length;
    const { status, body } = await send({ title: "Warm pad II" });
    assert.equal(status, 200);
    assert.deepEqual([body.changed, body.requeued, body.pool], [[], false, "voorstel"]);
    assert.equal((await store.listVersions("patch", "warm-pad", "en")).length, versions);
  });

  it("history keeps every version: the patch is one identity, updated in place", async () => {
    await put(patchItem({ pool: "experimenteel" }));
    await send({ title: "Warm pad II" });
    const versions = await store.listVersions("patch", "warm-pad", "en");
    assert.equal(versions.length, 2);
    assert.deepEqual(versions.map((v) => (v.data as Patch).title).sort(), ["Warm pad", "Warm pad II"]);
  });

  it("a field left out stays as it is — an update never empties by omission", async () => {
    await put(patchItem({ pool: "voorstel", tags: ["klank/pad"], takes: ["take-1"], syx: "asset:warm-pad-syx", description: "Oud" }));
    const { body } = await send({ title: "Warm pad II" });
    assert.deepEqual(body.changed, ["title"]);
    const p = await stored();
    assert.deepEqual([p.tags, p.takes, p.syx, p.description, p.license], [["klank/pad"], ["take-1"], "asset:warm-pad-syx", "Oud", "CC-BY-4.0"]);
  });

  it("a private patch and a question keep their pool: neither is waiting for a place in the set", async () => {
    await put(patchItem({ pool: "prive" }));
    await put(patchItem({ slug: "dof", pool: "vraag", question: "Waarom klinkt dit dof?" }));
    assert.equal((await send({ title: "Alleen voor mij" })).body.pool, "prive");
    const q = await send({ question: "Waarom klinkt dit dof bij lage noten?" }, "imp_ada", "dof");
    assert.deepEqual([q.body.pool, q.body.requeued], ["vraag", false]);
  });

  it("only its author: someone else's patch is theirs to change, and a private one does not even exist for them", async () => {
    await put(patchItem({ pool: "centraal", license: "CC0" }));
    assert.equal((await send({ title: "Van mij nu" }, "imp_bo")).status, 403);
    await put(patchItem({ slug: "geheim", pool: "prive" }));
    assert.equal((await send({ title: "Van mij nu" }, "imp_bo", "geheim")).status, 404);
    assert.equal((await stored()).title, "Warm pad");
  });

  it("token and scope first, and nothing at all without a patch", async () => {
    await put(patchItem());
    assert.equal((await send({ title: "x" }, "")).status, 401);
    assert.equal((await send({ title: "x" }, "imp_ada-no-scope")).status, 403);
    assert.equal((await send({ title: "x" }, "imp_ada", "bestaat-niet")).status, 404);
  });

  it("CC0 cannot be withdrawn, and a patch cannot be derived from itself", async () => {
    await put(patchItem({ pool: "centraal", license: "CC0" }));
    assert.equal((await send({ license: "CC-BY-4.0" })).status, 409);
    assert.equal((await send({ derivedFrom: "warm-pad" })).status, 400);
    assert.equal((await stored()).license, "CC0");
  });

  it("the body is checked, and the pool is never in it", async () => {
    await put(patchItem({ pool: "centraal", license: "CC0" }));
    assert.equal((await send({ file: "https://elders/patch.json" })).status, 400);
    // A pool in the body is ignored, not obeyed: it is simply not a field here.
    const { body } = await send({ pool: "centraal", title: "Warm pad II" } as unknown);
    assert.deepEqual([body.changed, body.pool], [["title"], "voorstel"]);
  });

  it("the staff renaming a judged patch leaves it in its pool: title, description and tags are not what was judged", async () => {
    await put(patchItem({ pool: "centraal", license: "CC0", tags: ["klank/pad"] }));
    const { status, body } = await send({ title: "Studiokoor", description: "Warm en breed", tags: ["klank/pad", "sfeer/warm"] }, "imp_mod");
    assert.equal(status, 200);
    assert.deepEqual([body.pool, body.requeued, body.changed], ["centraal", false, ["title", "description", "tags"]]);
    const p = await stored();
    // Same slug, still public, and still the submitter's patch.
    assert.deepEqual([p.slug, p.title, p.pool, p.access, p.author], ["warm-pad", "Studiokoor", "centraal", "public", "ada"]);
    await put(patchItem({ slug: "lab", pool: "experimenteel" }));
    assert.equal((await send({ title: "Labwerk" }, "imp_ed", "lab")).body.pool, "experimenteel");
  });

  it("but a new file goes back to voorstel for the staff too, also next to a new title", async () => {
    await put(patchItem({ pool: "centraal", license: "CC0" }));
    const { body } = await send({ title: "Studiokoor", file: "asset:warm-pad-v2" }, "imp_mod");
    assert.deepEqual([body.pool, body.requeued], ["voorstel", true]);
    await put(patchItem({ slug: "eisen", pool: "centraal", license: "CC0" }));
    const r = await send({ requires: { ...requires, moduleTypes: ["ladder", "sid"] } }, "imp_mod", "eisen");
    assert.deepEqual([r.body.pool, r.body.requeued], ["voorstel", true]);
  });

  it("and the submitter renaming their own judged patch still asks for a new judgement", async () => {
    await put(patchItem({ pool: "centraal", license: "CC0" }));
    const { body } = await send({ title: "Iets heel anders" });
    assert.deepEqual([body.pool, body.requeued], ["voorstel", true]);
  });

  it("filing a judged patch in a folder is the staff's as well: it stays in its pool, and the list filters on it", async () => {
    await put(patchItem({ pool: "centraal", license: "CC0" }));
    await put(patchItem({ slug: "bel", title: "Bel", pool: "centraal", license: "CC0", folder: "FM" }));
    const { body } = await send({ folder: " Klassiekers " }, "imp_mod");
    assert.deepEqual([body.pool, body.requeued, body.changed], ["centraal", false, ["folder"]]);
    assert.equal((await stored()).folder, "Klassiekers");
    const list = async (query: string) => {
      const res = await patchesApi(admin, new Request(`https://musicbrain.nl/api/patches${query}`));
      return ((await res.json()) as { patches: { slug: string; folder: string }[] }).patches;
    };
    assert.deepEqual((await list("?folder=Klassiekers")).map((p) => [p.slug, p.folder]), [["warm-pad", "Klassiekers"]]);
    assert.deepEqual((await list("")).map((p) => p.slug).sort(), ["bel", "warm-pad"]);
    // Back to unfiled with an empty folder; the submitter filing their own judged patch still asks for a judgement.
    assert.equal((await send({ folder: "" }, "imp_mod")).body.pool, "centraal");
    assert.equal((await stored()).folder, "");
    assert.deepEqual((await list("?folder=")).map((p) => p.slug), ["warm-pad"]);
    assert.equal((await send({ folder: "FM" })).body.requeued, true);
  });

  it("promoting and updating in one call is refused: which pool would win?", async () => {
    await put(patchItem({ pool: "prive" }));
    const { status, body } = await send({ kind: "proposal", title: "Warm pad II" });
    assert.equal(status, 400);
    assert.match(String(body.error), /not both in one call \(title\)/);
    // The old promote body still works, question text and all.
    const promoted = await send({ kind: "question", question: "Waarom klinkt dit dof?" });
    assert.deepEqual([promoted.status, promoted.body.pool], [200, "vraag"]);
  });
});

describe("a rejected patch", () => {
  const list = async (token?: string) => {
    const req = new Request("https://musicbrain.nl/api/patches", { headers: token ? { authorization: `Bearer ${token}` } : {} });
    return ((await (await patchesApi(admin, req)).json()) as { patches: { slug: string; pool: string; rejection?: { reason: string } }[] }).patches;
  };

  it("stays, in the pool afgewezen with its reason, for its author only: a script that resubmits sees it", async () => {
    await put(patchItem({ pool: "afgewezen", rejection: { reason: "Lijkt te veel op Warm pad 2", at: "2026-10-12", by: "mark" } }));
    const own = (await list("imp_ada")).find((p) => p.slug === "warm-pad");
    assert.deepEqual([own?.pool, own?.rejection?.reason], ["afgewezen", "Lijkt te veel op Warm pad 2"]);
    assert.equal((await list("imp_bo")).some((p) => p.slug === "warm-pad"), false, "someone else does not see it");
    assert.equal((await list()).some((p) => p.slug === "warm-pad"), false, "nor does a visitor");
  });

  it("an update by its author leaves it rejected: only the moderators send it back", async () => {
    await put(patchItem({ pool: "afgewezen", rejection: { reason: "", at: "2026-10-12", by: "mark" } }));
    const res = await send({ description: "Nu met minder galm." });
    assert.deepEqual([res.status, res.body.pool, res.body.requeued], [200, "afgewezen", false]);
  });
});

describe("a rejected duplicate forwards to the patch that replaced it", () => {
  const list = async (query: string, token = "") => {
    const res = await patchesApi(admin, new Request(`https://musicbrain.nl/api/patches${query}`, { headers: token ? { authorization: `Bearer ${token}` } : {} }));
    return ((await res.json()) as { patches: { slug: string; pool: string; replaces?: string }[] }).patches;
  };

  beforeEach(async () => {
    await put(patchItem({ slug: "koor", title: "Koor", pool: "centraal", license: "CC0" }));
    await put(patchItem({ slug: "koor-2", title: "Koor", pool: "centraal", license: "CC0" }));
  });

  /** What the moderator's "Afwijzen" writes (moderation-actions.ts), without the admin session around it. */
  const rejected = (replacedBy?: string) => ({ pool: "afgewezen" as const, rejection: { reason: "dubbel", at: "2026-12-30", by: "mod", ...(replacedBy ? { replacedBy } : {}) } });

  it("rejected as a duplicate: asking for the old slug gives the one that stays", async () => {
    await put(patchItem({ slug: "koor", title: "Koor", license: "CC0", ...rejected("koor-2") }));
    const old = await stored("koor");
    assert.deepEqual([old.pool, old.access, old.rejection?.replacedBy], ["afgewezen", "private", "koor-2"]);
    assert.equal((await replacementOf(store, "koor"))?.slug, "koor-2");
    // A visitor (the editor opening ?patch=koor) gets the replacement, and is told which slug it stands in for.
    assert.deepEqual((await list("?slug=koor")).map((p) => [p.slug, p.pool, p.replaces]), [["koor-2", "centraal", "koor"]]);
    assert.deepEqual((await list("?slug=koor-2")).map((p) => [p.slug, p.replaces]), [["koor-2", undefined]]);
    // Its author still sees the rejected patch itself, with the reason.
    assert.deepEqual((await list("?slug=koor", "imp_ada")).map((p) => [p.slug, p.pool]), [["koor", "afgewezen"]]);
    assert.deepEqual((await list("")).map((p) => p.slug), ["koor-2"]);
  });

  it("it must lead somewhere a visitor can land: not to itself, to nothing, or to a patch that is not public", async () => {
    await put(patchItem({ slug: "wacht", pool: "voorstel" }));
    assert.match((await replacementRefused(store, "koor", "koor")) ?? "", /zichzelf/);
    assert.match((await replacementRefused(store, "koor", "bestaat-niet")) ?? "", /Onbekende patch/);
    assert.match((await replacementRefused(store, "koor", "wacht")) ?? "", /niet openbaar/);
    assert.equal(await replacementRefused(store, "koor", "koor-2"), null);
  });

  it("a plain rejection forwards nowhere, and a chain is followed without going in circles", async () => {
    await put(patchItem({ slug: "koor", ...rejected() }));
    assert.equal(await replacementOf(store, "koor"), null);
    assert.deepEqual(await list("?slug=koor"), []);
    // koor-0 → koor → koor-2: both forwards written by hand (the form), as a later clean-up would leave them.
    await put(patchItem({ slug: "koor", ...rejected("koor-2") }));
    await put(patchItem({ slug: "koor-0", ...rejected("koor") }));
    assert.equal((await replacementOf(store, "koor-0"))?.slug, "koor-2");
    await put(patchItem({ slug: "koor-2", ...rejected("koor-0") }));
    assert.equal(await replacementOf(store, "koor-0"), null);
    assert.equal(await replacementOf(store, "bestaat-niet"), null);
  });
});
